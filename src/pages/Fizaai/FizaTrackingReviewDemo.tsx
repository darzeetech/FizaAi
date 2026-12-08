import { useEffect, useState } from 'react';
import { api } from '../../utils/apiRequest';
import { getValueFromLocalStorage } from '../../utils/common';
import SignupFlow from './signup-flow';
import { previewRewardCoins } from './trackingReviewRules';
import { trackingCustomerE164 } from './trackingCustomerPhone';
import { getTrackingVerifiedContext, linkTrackingCustomerOrder } from './trackingCustomerOwnership';
import { businessMessagingLinks, makeOrderLinkRequest } from './trackingBusinessContact';

type ReviewTarget = { id?: string | number; name: string } | null;
type ReviewContext = {
  order_id: number;
  first_name?: string | null;
  last_name?: string | null;
  gender?: string | null;
  age?: number | null;
  can_preview_review: boolean;
};

type Props = {
  trackingId: string;
  orderId: string | number;
  businessName: string;
  customerPhone?: string;
  businessContact?: string;
  businessOrderNumber?: string | number;
  target: ReviewTarget;
  localPreview?: boolean;
  onClose: () => void;
};

const FizaTrackingReviewDemo = ({
  trackingId,
  orderId,
  businessName,
  customerPhone,
  businessContact,
  businessOrderNumber,
  target,
  localPreview = false,
  onClose,
}: Props) => {
  const [stars, setStars] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [videos, setVideos] = useState<File[]>([]);
  const [step, setStep] = useState<'draft' | 'otp' | 'profile' | 'contact' | 'blocked' | 'done'>(
    'draft'
  );
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [phone, setPhone] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [context, setContext] = useState<ReviewContext | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [bodyType, setBodyType] = useState('');
  const [copiedRequest, setCopiedRequest] = useState(false);
  const [claimAfterProfile, setClaimAfterProfile] = useState(false);
  const [ownerVerified, setOwnerVerified] = useState(false);
  const coins = previewRewardCoins(photos.length, videos.length);
  const normalizedCustomerPhone = trackingCustomerE164(customerPhone);

  useEffect(() => {
    setStars(0);
    setReviewText('');
    setPhotos([]);
    setVideos([]);
    setStep('draft');
    setError('');
    setContext(null);
    setOwnerVerified(false);
    setCopiedRequest(false);
    setClaimAfterProfile(false);
  }, [target?.id, target?.name]);

  if (!target) {
    return null;
  }

  const loadVerifiedContext = async () => {
    const next = await getTrackingVerifiedContext(trackingId);

    if (!next.can_preview_review) {
      throw new Error('The order is not available to this verified Fiza customer.');
    }

    if (String(next.order_id) !== String(orderId)) {
      throw new Error('The backend returned a different order. Your review stays unpublished.');
    }
    setContext(next);
    setFirstName(next.first_name || '');
    setLastName(next.last_name || '');
    setGender(next.gender || '');
    setAge(next.age == null ? '' : String(next.age));

    return next;
  };

  const linkVerifiedOrder = async (verifiedPhone: string, registered: boolean) => {
    // No claim writes and no merchant account mutations for phone-less orders.
    // They must be linked manually inside the merchant's Darzee account.
    if (!normalizedCustomerPhone) {
      setStep('contact');

      return;
    }

    if (localPreview) {
      setOwnerVerified(false);
      setStep(registered ? 'done' : 'profile');
      setError('Signed into Fiza AI. This is only a review preview; ownership is not verified.');

      return;
    }
    setChecking(true);
    setError('');
    try {
      const result = await linkTrackingCustomerOrder(trackingId);

      if (result?.state !== 'linked') {
        throw new Error('Your verified phone has not been linked to this order yet.');
      }
      await loadVerifiedContext();
      setOwnerVerified(true);
      setStep(registered ? 'done' : 'profile');
    } catch (err: any) {
      setStep('blocked');
      setError(
        err?.message ||
          'Customer order verification is unavailable. Your review has not been published.'
      );
    } finally {
      setChecking(false);
    }
  };

  const checkMerchantLink = async () => {
    // A read-only customer ownership check: never POST a claim or overwrite the
    // merchant's placeholder customer from the public tracking screen.
    setChecking(true);
    setError('');
    try {
      await loadVerifiedContext();
      setOwnerVerified(true);
      setStep(isRegistered ? 'done' : 'profile');
      window.dispatchEvent(new Event('fiza:customer-order-linked'));
    } catch (err: any) {
      setStep('contact');
      setError(
        'The business has not linked this order to your verified Fiza phone yet, or the verification service is unavailable. Please try again later.'
      );
    } finally {
      setChecking(false);
    }
  };

  const registeredPhoneFromSession = (): string => {
    try {
      const stored = JSON.parse(localStorage.getItem('fizaaiuser') || '{}').user || {};
      const raw = String(stored.phoneNumber || stored.phone_number || stored.mobileNumber || '');
      const dial = String(stored.dialCode || stored.dial_code || '');

      return raw.startsWith('+') ? raw : raw && dial ? dial + raw : '';
    } catch {
      return '';
    }
  };
  const verifiedPhone = phone || registeredPhoneFromSession();
  const displayOrder = businessOrderNumber || orderId;
  const requestMessage = verifiedPhone
    ? makeOrderLinkRequest(businessName, displayOrder, verifiedPhone)
    : '';
  const messageLinks = businessMessagingLinks(businessContact, requestMessage);

  const continueReview = async () => {
    if (stars < 1) {
      setError('Please choose a star rating to continue.');

      return;
    }
    setError('');
    setChecking(true);
    try {
      const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

      // Local-only review UI testing always exercises real OTP; it never treats
      // link possession or a prior token as verified order ownership.
      if (token) {
        const existing = localStorage.getItem('fizaaiuser');
        let registered = false;
        try {
          registered = Boolean(existing && JSON.parse(existing)?.user);
        } catch {
          registered = false;
        }
        setIsRegistered(registered);

        if (!registered) {
          setStep('otp');

          return;
        }

        if (!normalizedCustomerPhone) {
          if (!verifiedPhone) {
            setStep('otp');

            return;
          }
          setStep('contact');

          return;
        }
        await linkVerifiedOrder(verifiedPhone, registered);

        return;
      }
      setStep('otp');
    } finally {
      setChecking(false);
    }
  };

  const onAuthenticated = async (verifiedPhone: string, registered: boolean) => {
    setPhone(verifiedPhone);
    setIsRegistered(registered);
    setChecking(true);
    setError('');
    try {
      if (!normalizedCustomerPhone) {
        // New Fiza users register first; their account can exist while the
        // offline order waits for private proof / merchant confirmation.
        setClaimAfterProfile(!registered);
        setStep(registered ? 'contact' : 'profile');

        return;
      }
      // OTP proves a phone number, never ownership by itself. Link on server.
      await linkVerifiedOrder(verifiedPhone, registered);
    } finally {
      setChecking(false);
    }
  };

  const completeProfile = async (skipExtras = false) => {
    if (!context && !localPreview && !claimAfterProfile) {
      return;
    }

    if (!firstName.trim()) {
      setError('Please enter your first name to create your Fiza profile.');

      return;
    }
    setChecking(true);
    setError('');
    try {
      const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
      const result = await api.postRequest('auth/user/register', {
        mobileNumber: phone,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        userPreference: {
          gender: gender || '',
          age: skipExtras ? '' : age || '',
          height: skipExtras ? 0 : Number(height) || 0,
          heightUnit: 'cm',
          weight: 0,
          weightUnit: 'kg',
          bodyType: skipExtras ? '' : bodyType || '',
          colorCode: '',
          profilePicture: '',
        },
      });

      if (!result?.status || !result?.data?.user) {
        throw new Error(result?.message || 'Fiza profile could not be created.');
      }
      localStorage.setItem('fizaaiuser', JSON.stringify(result.data));
      setIsRegistered(true);
      window.dispatchEvent(new Event('fiza:auth-changed'));
      setStep(claimAfterProfile ? 'contact' : 'done');
    } catch (err: any) {
      setError(err?.message || 'Could not finish Fiza sign up.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Customer review demo"
    >
      <section className="relative max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#8B7E90]">
              Fiza AI · Preview
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-[#241F2A]">
              {step === 'done'
                ? 'You are signed into Fiza AI'
                : step === 'profile'
                  ? 'Welcome to Fiza AI'
                  : 'Write a review'}
            </h2>
            <p className="mt-1 text-sm text-[#807684]">
              {businessName} · {target.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border px-3 py-2 text-sm font-bold"
            type="button"
            aria-label="Close review"
          >
            ✕
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {step === 'draft' && (
          <div className="mt-5 space-y-4">
            <div className="flex justify-center gap-2" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => setStars(i)}
                  aria-label={`Rate ${i} stars`}
                  className={`text-4xl ${i <= stars ? 'text-amber-500' : 'text-[#DAD4DF]'}`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              className="min-h-24 w-full rounded-xl border border-[#DED8E3] p-3 text-sm"
              placeholder="Tell others about your experience (optional)"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
            />
            {target.id != null && (
              <div className="grid grid-cols-2 gap-3">
                <label className="cursor-pointer rounded-xl border border-[#DED8E3] p-3 text-center text-xs font-bold">
                  Add photos (+5)
                  <input
                    className="mt-2 block w-full text-[10px]"
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => setPhotos(Array.from(e.target.files || []))}
                  />
                </label>
                <label className="cursor-pointer rounded-xl border border-[#DED8E3] p-3 text-center text-xs font-bold">
                  Add video (+10)
                  <input
                    className="mt-2 block w-full text-[10px]"
                    type="file"
                    multiple
                    accept="video/*"
                    onChange={(e) => setVideos(Array.from(e.target.files || []))}
                  />
                </label>
              </div>
            )}
            {target.id != null && (
              <div className="rounded-xl bg-[#F8F4FA] p-3 text-sm">
                <b>
                  {coins
                    ? 'Preview reward: ' + coins + ' Fiza Coins total'
                    : 'Earn up to 10 Fiza Coins with item photos or video'}
                </b>
                {(photos.length > 0 || videos.length > 0) && (
                  <p className="mt-1 text-xs text-[#706675]">
                    {photos.length} photos · {videos.length} videos. Rewards are per item, not per
                    file.
                  </p>
                )}
              </div>
            )}
            <p className="text-xs text-[#7B7180]">
              Reviews and uploaded media will be public when real reviews launch. This preview does
              not publish anything.
            </p>
            <button
              type="button"
              disabled={checking}
              onClick={() => void continueReview()}
              className="w-full rounded-xl bg-[#5F3055] py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {checking ? 'Checking account…' : 'Continue to verify and sign in'}
            </button>
          </div>
        )}

        {step === 'otp' && (
          <div className="mt-4 rounded-xl bg-[#F8F4FA] p-3 text-sm">
            Verify your phone with Fiza's real OTP to continue. The review draft remains here.
            <SignupFlow
              popup={true}
              setPopup={() => {}}
              variant="tracking-review"
              onBack={() => setStep('draft')}
              initialPhoneNumber={normalizedCustomerPhone || undefined}
              initialDialCode={
                !normalizedCustomerPhone && /^\+\d{1,3}$/.test(customerPhone || '')
                  ? customerPhone
                  : undefined
              }
              onAuthenticated={(number, registered) => {
                void onAuthenticated(number, registered);
              }}
            />
          </div>
        )}

        {step === 'profile' && (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-[#7A6D7D]">
              {context
                ? 'Your verified Darzee customer details are filled in. Add optional AI preferences or skip.'
                : 'You have signed into Fiza AI. Your account can be created, but ownership of this order has not been confirmed.'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                aria-label="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                className="rounded-lg border p-3 text-sm"
              />
              <input
                aria-label="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                className="rounded-lg border p-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="rounded-lg border p-3 text-sm"
              >
                <option value="">Gender (optional)</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              <input
                aria-label="Age"
                inputMode="numeric"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Age (optional)"
                className="rounded-lg border p-3 text-sm"
              />
              <input
                aria-label="Height in cm"
                inputMode="decimal"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="Height in cm (optional)"
                className="rounded-lg border p-3 text-sm"
              />
              <input
                aria-label="Body type"
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value)}
                placeholder="Body type (optional)"
                className="rounded-lg border p-3 text-sm"
              />
            </div>
            <button
              type="button"
              disabled={checking}
              onClick={() => void completeProfile()}
              className="w-full rounded-xl bg-[#5F3055] py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {checking ? 'Creating profile…' : 'Continue to Fiza AI'}
            </button>
            <button
              type="button"
              disabled={checking}
              onClick={() => void completeProfile(true)}
              className="w-full rounded-xl border py-3 text-sm font-bold text-[#5F3055]"
            >
              Skip optional details
            </button>
          </div>
        )}

        {step === 'contact' && (
          <div className="mt-5 space-y-3">
            <div className="rounded-2xl bg-[#F8F5FA] p-4">
              <p className="text-sm font-extrabold text-[#3D2846]">
                Ask {businessName} to link your phone number
              </p>
              <p className="mt-2 text-sm leading-6 text-[#756778]">
                This offline order has no customer phone attached. Ask the business to add your
                verified phone to Order #{displayOrder} in Darzee. Once linked, it can appear in My
                Orders and you can leave a review.
              </p>
            </div>
            {!verifiedPhone && (
              <button
                type="button"
                onClick={() => setStep('otp')}
                className="w-full rounded-xl border p-3 text-sm font-bold text-[#5F3055]"
              >
                Verify your phone to prepare the message
              </button>
            )}
            {requestMessage && (
              <div className="rounded-xl border border-[#EBE4EF] bg-white p-3 text-xs leading-5 text-[#645669]">
                {requestMessage}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {messageLinks.whatsapp && requestMessage ? (
                <a
                  href={messageLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-[#16854B] p-3 text-center text-sm font-extrabold text-white"
                >
                  WhatsApp
                </a>
              ) : (
                <span className="rounded-xl bg-[#EEEAF0] p-3 text-center text-xs text-[#817A84]">
                  WhatsApp unavailable
                </span>
              )}
              {messageLinks.sms && requestMessage ? (
                <a
                  href={messageLinks.sms}
                  className="rounded-xl border border-[#DFD5E2] p-3 text-center text-sm font-extrabold text-[#5F3055]"
                >
                  Text message
                </a>
              ) : (
                <span className="rounded-xl bg-[#EEEAF0] p-3 text-center text-xs text-[#817A84]">
                  SMS unavailable
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={!requestMessage}
              onClick={() =>
                void navigator.clipboard
                  .writeText(requestMessage)
                  .then(() => setCopiedRequest(true))
                  .catch(() =>
                    setError(
                      'Copy is unavailable in this browser. Select and copy the message above.'
                    )
                  )
              }
              className="w-full rounded-xl border border-[#DFD5E2] p-3 text-sm font-bold text-[#5F3055] disabled:opacity-50"
            >
              {copiedRequest ? 'Request copied' : 'Copy message'}
            </button>
            <button
              type="button"
              disabled={checking || !verifiedPhone}
              onClick={() => void checkMerchantLink()}
              className="w-full rounded-xl bg-[#5F3055] p-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {checking ? 'Checking…' : "I've linked my number — Check again"}
            </button>
            <p className="text-xs text-[#857989]">
              The business must confirm ownership and update only this order, not every order under
              a placeholder customer. Messages are never sent automatically.
            </p>
          </div>
        )}

        {step === 'blocked' && (
          <div className="mt-5 rounded-xl bg-[#F8F5FA] p-4 text-sm">
            <b>Fiza AI sign-in successful</b>
            <p className="mt-2 text-[#776B7A]">
              Order verification has not been completed. This does not mean your OTP was wrong. Your
              review has not been published.
            </p>
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep('otp');
              }}
              className="mt-3 w-full rounded-xl border p-3 font-bold"
            >
              Sign in with a different phone
            </button>
          </div>
        )}

        {step === 'done' && (
          <div className="mt-5 space-y-3 rounded-2xl bg-[#F7F3F9] p-4">
            <p className="font-bold text-[#3D2441]">Signed in · Order #{orderId}</p>
            <p className="text-sm">
              Your {stars}-star {target.id == null ? 'order' : 'item'} review is ready. This is a
              demo and has not been published.
              {target.id != null && coins > 0 ? ' No reward coins have been credited.' : ''}
            </p>
            <p className="text-sm">
              Your Fiza account is {isRegistered ? 'registered' : 'authenticated'}.
              {!ownerVerified
                ? ' This is a review preview. Order ownership has not been confirmed and nothing can be published.'
                : ''}
              Return to the tracking page or explore Fiza AI.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border py-3 text-sm font-bold"
              >
                Back to order
              </button>
              <a
                className="flex-1 rounded-xl bg-[#5F3055] py-3 text-center text-sm font-bold text-white"
                href={`/?fiza_panel=orders&focus_order_id=${encodeURIComponent(String(orderId))}`}
              >
                Open current Fiza AI
              </a>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default FizaTrackingReviewDemo;
