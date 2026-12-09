import { commercePaymentKeyAllowed } from '../api/commerceEnvironment';
import type { PreparedCustomerCheckout } from './customerCheckoutApi';

type CustomerForPayment = { name: string; email?: string };

async function loadScript(src: string, test: () => boolean): Promise<void> {
  if (test()) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    const script = existing || document.createElement('script');
    const ok = () => resolve();
    const bad = () => reject(new Error('Unable to load the secure payment provider.'));
    script.addEventListener('load', ok, { once: true });
    script.addEventListener('error', bad, { once: true });

    if (!existing) {
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
  });

  if (!test()) {
    throw new Error('Secure payment provider did not initialize.');
  }
}

/** Gateway amount, currency and merchant account come only from Darzee prepare. */
export async function payMerchantCheckout(
  prepared: PreparedCustomerCheckout,
  businessName: string,
  customer: CustomerForPayment
): Promise<{ razorpayPaymentId?: string; paymentIntentId?: string }> {
  const amount = Number(prepared.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Invalid server-confirmed payment amount.');
  }

  if (prepared.provider === 'RAZORPAY') {
    const order = prepared.razorpay?.razorpay_order_id;
    const key = prepared.razorpay?.key_id;

    if (!order || !key) {
      throw new Error('Razorpay checkout is not configured for this business.');
    }

    // Use the provider key only in the server-authorized runtime mode.
    if (!commercePaymentKeyAllowed('RAZORPAY', key, undefined, prepared.payment_mode)) {
      console.warn('FIZA_CHECKOUT_PAYMENT_MODE_MISMATCH', { provider: 'RAZORPAY' });
      throw new Error('Razorpay key does not match the configured payment environment.');
    }
    await loadScript('https://checkout.razorpay.com/v1/checkout.js', () =>
      Boolean((window as any).Razorpay)
    );

    return new Promise<{ razorpayPaymentId?: string; paymentIntentId?: string }>(
      (resolve, reject) => {
        let settled = false;
        const safeReject = (message: string) => {
          if (settled) {
            return;
          }
          settled = true;
          reject(new Error(message));
        };
        const gateway = new (window as any).Razorpay({
          key,
          order_id: order,
          amount: Math.round(amount * 100),
          currency: prepared.currency,
          name: businessName,
          description: 'Fiza AI shopping',
          prefill: { name: customer.name, email: customer.email || '' },
          handler: (result: any) => {
            if (settled) {
              return;
            }

            if (!result?.razorpay_payment_id || result?.razorpay_order_id !== order) {
              safeReject('Razorpay did not return a valid payment reference.');

              return;
            }
            settled = true;
            resolve({ razorpayPaymentId: result.razorpay_payment_id });
          },
          modal: { ondismiss: () => safeReject('Payment was cancelled. Your cart is unchanged.') },
          retry: { enabled: true, max_count: 1 },
        });
        gateway.on('payment.failed', (result: any) =>
          safeReject(result?.error?.description || 'Razorpay payment failed.')
        );
        gateway.open();
      }
    );
  }

  if (prepared.provider !== 'STRIPE') {
    throw new Error('This payment provider is not yet available in Fiza.');
  }

  const data = prepared.stripe;

  if (!data?.publish_key || !data?.stripe_account_id || !data?.client_secret) {
    throw new Error('Stripe checkout is not configured for this business.');
  }

  if (!commercePaymentKeyAllowed('STRIPE', data.publish_key, undefined, prepared.payment_mode)) {
    console.warn('FIZA_CHECKOUT_PAYMENT_MODE_MISMATCH', { provider: 'STRIPE' });
    throw new Error('Stripe key does not match the configured payment environment.');
  }
  await loadScript('https://js.stripe.com/v3/', () => Boolean((window as any).Stripe));
  const stripe = (window as any).Stripe(data.publish_key, {
    stripeAccount: data.stripe_account_id,
  });
  const elements = stripe.elements({ clientSecret: data.client_secret });
  const payment = elements.create('payment');
  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Secure Stripe payment');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px';
  const card = document.createElement('section');
  card.style.cssText =
    'background:#fff;border-radius:20px;padding:20px;width:min(100%,520px);max-height:90vh;overflow:auto;color:#242033';
  const title = document.createElement('h2');
  title.style.cssText = 'font:bold 20px system-ui;margin:0 0 12px';
  title.textContent = `Pay ${businessName}`;
  const amountInfo = document.createElement('p');
  amountInfo.style.cssText = 'font:14px system-ui;margin:0 0 16px;color:#62566b';
  amountInfo.textContent = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: prepared.currency || 'USD',
  }).format(amount);
  const mount = document.createElement('div');
  const feedback = document.createElement('p');
  feedback.setAttribute('role', 'alert');
  feedback.style.cssText = 'font:13px system-ui;color:#b42332;min-height:20px';
  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:14px';
  const cancel = document.createElement('button');
  cancel.textContent = 'Cancel';
  cancel.style.cssText =
    'border:1px solid #ddd;border-radius:10px;padding:10px 15px;background:white';
  const submit = document.createElement('button');
  submit.textContent = 'Pay securely';
  submit.style.cssText =
    'border:0;border-radius:10px;padding:10px 15px;background:#5b5fec;color:white;font-weight:bold';
  buttons.append(cancel, submit);
  card.append(title, amountInfo, mount, feedback, buttons);
  overlay.append(card);
  document.body.appendChild(overlay);
  payment.mount(mount);

  return new Promise<{ razorpayPaymentId?: string; paymentIntentId?: string }>(
    (resolve, reject) => {
      let completed = false;
      const cleanup = () => {
        try {
          payment.unmount();
        } catch {
          /* Already removed by Stripe. */
        }
        overlay.remove();
      };
      cancel.onclick = () => {
        if (completed) {
          return;
        }
        completed = true;
        cleanup();
        reject(new Error('Payment was cancelled. Your cart is unchanged.'));
      };
      submit.onclick = async () => {
        if (completed) {
          return;
        }
        submit.disabled = true;
        submit.textContent = 'Processing…';
        feedback.textContent = '';
        try {
          const result = await stripe.confirmPayment({
            elements,
            redirect: 'if_required',
            confirmParams: { return_url: window.location.href },
          });

          if (result?.error) {
            throw new Error(result.error.message || 'Stripe payment failed.');
          }

          // A processing/unknown intent can still settle asynchronously.
          // Never return payment success or set paymentCompleted until Stripe
          // confirms that the original intent has actually succeeded.
          if (result?.paymentIntent?.status !== 'succeeded') {
            throw new Error(
              'Stripe payment is not confirmed yet. Close this window and use Check previous order.'
            );
          }
          completed = true;
          cleanup();
          resolve({ paymentIntentId: result?.paymentIntent?.id || data.payment_intent_id });
        } catch (error: any) {
          feedback.textContent = error?.message || 'Payment failed.';
          submit.disabled = false;
          submit.textContent = 'Pay securely';
        }
      };
    }
  );
}
