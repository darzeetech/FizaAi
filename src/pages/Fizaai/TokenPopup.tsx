'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../utils/apiRequest';
import { FIZA_CACHE_TTL, getIpRegion, requestWithCache } from '../../features/fiza-data';
import { loadRazorpayScript } from './loadRazorpay';

interface TokenPopupProps {
  onClose: () => void;
  onPurchaseComplete?: () => void | Promise<void>;
}

interface CoinPlan {
  id: number;
  currency: string;
  price: number;
  subject: string;
  coins: number;
  sortIndex: number;
  discount: string | null;
}

const TokenPopup: React.FC<TokenPopupProps> = ({ onClose, onPurchaseComplete }) => {
  const [plans, setPlans] = useState<CoinPlan[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState<string>('USD');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    const fetchRegionAndPlans = async () => {
      try {
        // Region lookup is lazy and shared. Existing localStorage data is reused;
        // opening the popup should not create a new IP request every time.
        const ipData = await getIpRegion();
        const regionCurrency = String(ipData?.currency || 'USD');

        if (!cancelled) setRegion(regionCurrency);

        const response = await requestWithCache(
          `coin-plans:${regionCurrency}`,
          () => api.getRequest('coin_price_unit', { Region: regionCurrency }),
          { ttlMs: FIZA_CACHE_TTL.coinPlans }
        );

        if (!response?.status) {
          throw new Error(response?.message || 'Could not load coin packages.');
        }

        const rawPlans = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.content)
            ? response.data.content
            : Array.isArray(response.data?.data)
              ? response.data.data
              : [];

        const sorted = [...rawPlans].sort(
          (a: CoinPlan, b: CoinPlan) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0)
        );

        if (cancelled) return;

        setPlans(sorted);
        setSelectedId(sorted.length > 0 ? sorted[0].id : null);

        if (sorted.length === 0) {
          setErrorMessage('No coin packages are available for this region right now.');
        }
      } catch (err: any) {
        if (cancelled) return;
        // eslint-disable-next-line no-console
        console.error('Failed to fetch region or plans:', err);
        setErrorMessage(err?.message || 'Could not load coin packages.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchRegionAndPlans();

    return () => {
      cancelled = true;
    };
  }, []);

  const initiatePayment = async () => {
    if (selectedId === null) {
      return;
    }

    const selectedPlan = plans.find((plan) => plan.id === selectedId);

    if (!selectedPlan) {
      return;
    }

    const razorpayLoaded = await loadRazorpayScript();

    if (!razorpayLoaded) {
      alert('Razorpay SDK failed to load. Are you online?');

      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage('');

      const res = await api.postRequest(
        'order/coins',
        { coinId: selectedPlan.id },
        false,
        {
          Region: region,
          Accept: '*/*',
        }
      );

      if (!res?.status) {
        throw new Error(res?.message || 'Could not create the payment order.');
      }

      const order = res.data?.data || res.data;

      if (!order?.key || !order?.amount || !order?.currency || !(order?.orderId || order?.order_id)) {
        throw new Error('The payment order response is incomplete.');
      }
      let contact = '';
      const demoEmail = 'fizzaaidemo@gmail.com';
      const storedData = localStorage.getItem('fizaaiuser');

      if (storedData) {
        try {
          const userData = JSON.parse(storedData);
          contact = userData?.user?.phoneNumber || '';
          // eslint-disable-next-line no-console
          console.log(contact);
        } catch (e) {
          // eslint-disable-next-line no-console
          console.error('Failed to parse user from localStorage', e);
        }
      }

      const options = {
        key: order.key,
        amount: order.amount,
        currency: order.currency,
        name: 'Fiza AI by Darzee',
        description: `${selectedPlan.coins} Coins Purchase`,
        order_id: order.orderId || order.order_id,

        handler: async function (response: any) {
          try {
            const txnId = response.razorpay_payment_id;
            const verifyRes = await api.putRequest(
              `order/success?txnId=${txnId}`,
              {},
              false,
              { Accept: '*/*' }
            );

            if (!verifyRes?.status) {
              throw new Error(verifyRes?.message || 'Payment verification failed.');
            }

            alert('Payment verified and coins added!');

            try {
              await Promise.resolve(onPurchaseComplete?.());
            } catch {
              // Balance refresh is best-effort; payment verification already succeeded.
            }
          } catch (err) {
            // eslint-disable-next-line no-console
            console.error('Verification failed:', err);
            alert('Payment successful, but verification failed.');
          }

          onClose();
        },

        prefill: {
          contact: contact,
          email: demoEmail,
        },

        theme: {
          color: '#4f2945',
        },
        image:
          'https://s3.us-east-1.amazonaws.com/darzee.backend.stage/1754302132247-XeiCxUFpfiza_ai_insta.png',
      };

      if (!(window as any).Razorpay) {
        throw new Error('Razorpay checkout did not initialize. Please try again.');
      }

      const rzp = new (window as any).Razorpay(options);
      rzp.on?.('payment.failed', (response: any) => {
        setErrorMessage(
          response?.error?.description || 'Payment was not completed. Please try again.'
        );
        setIsProcessing(false);
      });
      rzp.open();
      setIsProcessing(false);
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error('Payment initiation failed', error);
      setErrorMessage(error?.message || 'Payment initiation failed. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[500] bg-black bg-opacity-50 flex justify-center items-center px-2 sm:px-4">
      <div className="bg-white rounded-xl w-full max-w-[95%] sm:max-w-md p-4 sm:p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 text-lg text-gray-500 hover:text-black"
        >
          &times;
        </button>

        <h2 className="text-base sm:text-lg font-semibold mb-5 sm:mb-6 text-center">
          Select Fiza AI coins package
        </h2>

        {loading ? (
          <div className="space-y-3 mb-5">
            <div className="h-20 rounded-xl bg-[#F4F0F5] animate-pulse" />
            <div className="h-10 rounded-xl bg-[#F4F0F5] animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-5 sm:mb-6">
            {plans.map((plan) => {
              const isSelected = selectedId === plan.id;

              return (
                <div key={plan.id} className="flex flex-col items-center">
                  <div
                    onClick={() => setSelectedId(plan.id)}
                    className={`w-full border rounded-lg p-2 sm:p-3 cursor-pointer transition-all text-center
                      ${isSelected ? 'border-[#4f2945] bg-[#f9f0fc]' : 'border-gray-300'}
                    `}
                  >
                    <p className="font-semibold text-xs sm:text-sm">{plan.coins} Coins</p>
                    <p className="text-xs sm:text-sm text-gray-600">
                      {region} {plan.price}
                    </p>
                  </div>

                  {(plan.subject || plan.discount) && (
                    <div className="flex items-center justify-center gap-1 sm:gap-2 mt-1 sm:mt-2 text-[9px] sm:text-[10px]">
                      {plan.subject && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full font-medium
                            ${
                              plan.subject === 'Best Seller'
                                ? 'bg-green-100 text-green-800'
                                : plan.subject === 'Ultimate Fashionists'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-yellow-100 text-yellow-800'
                            }
                          `}
                        >
                          {plan.subject}
                        </span>
                      )}
                      {plan.discount && <span className="text-green-600">{plan.discount}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {errorMessage && (
          <div className="mb-3 rounded-xl border border-[#E9D6DD] bg-[#FFF7F9] px-3 py-2.5 text-xs font-semibold text-[#8B3F58]">
            {errorMessage}
          </div>
        )}

        <button
          onClick={initiatePayment}
          disabled={selectedId === null || isProcessing || plans.length === 0}
          className={`w-full py-2 rounded-lg text-white font-semibold ${
            selectedId !== null && !isProcessing ? 'bg-[#4f2945]' : 'bg-gray-300 cursor-not-allowed'
          }`}
        >
          {isProcessing ? (
            <div className="flex justify-center items-center space-x-2">
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                ></path>
              </svg>
              <span>Processing...</span>
            </div>
          ) : (
            'Buy coins'
          )}
        </button>

        <p className="text-[9px] sm:text-[10px] text-gray-500 text-center mt-3 sm:mt-4">
          *inclusive of all taxes and payment gateway fee
          <br />
          *coins have no expiry
        </p>
      </div>
    </div>
  );
};

export default TokenPopup;
