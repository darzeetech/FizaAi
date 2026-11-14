// utils/loadRazorpay.ts
'use client';

let razorpayLoadPromise: Promise<boolean> | null = null;

/**
 * Loads Razorpay once per browser session.
 * Repeated taps join the same in-flight promise instead of removing/reinserting
 * the script tag.
 */
export const loadRazorpayScript = () => {
  if ((window as any).Razorpay) {
    return Promise.resolve(true);
  }

  if (razorpayLoadPromise) {
    return razorpayLoadPromise;
  }

  razorpayLoadPromise = new Promise<boolean>((resolve) => {
    const stale = document.getElementById('razorpay-script');
    stale?.remove();

    const script = document.createElement('script');
    script.id = 'razorpay-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;

    const finish = (ok: boolean) => {
      if (!ok) {
        script.remove();
        razorpayLoadPromise = null;
      }
      resolve(ok);
    };

    const timeout = window.setTimeout(() => finish(false), 10000);

    script.onload = () => {
      window.clearTimeout(timeout);
      finish(Boolean((window as any).Razorpay));
    };

    script.onerror = () => {
      window.clearTimeout(timeout);
      finish(false);
    };

    document.body.appendChild(script);
  });

  return razorpayLoadPromise;
};
