import type { Dispatch, SetStateAction } from 'react';

type BackendLoginResult = {
  status?: boolean;
  data?: {
    user?: {
      phoneNumber?: string;
      userPreference?: unknown;
    } | null;
  } | null;
};

/** docs/fiza-signup-otp-transition-qa-v1.md: reject another account's cached profile. */
export function matchingCachedFizaProfile(phone: string) {
  try {
    const raw = window.localStorage.getItem('fizaaiuser');

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    const storedDigits = String(parsed?.user?.phoneNumber || '').replace(/\D/g, '');
    const verifiedDigits = phone.replace(/\D/g, '');

    return storedDigits && storedDigits === verifiedDigits ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * docs/fiza-signup-otp-transition-qa-v1.md
 * OTP token is authoritative for signing in. Profile lookup is best-effort:
 * close the popup immediately, then hydrate the verified user's profile later.
 * Do not log phone numbers, tokens, or private profile data.
 */
export function finishVerifiedOtpSignup({
  phone,
  authToken,
  lookup,
  onPhoneVerified,
  setStep,
  closePopup,
  readAuthToken,
}: {
  phone: string;
  authToken: string;
  lookup: Promise<BackendLoginResult>;
  onPhoneVerified?: (phone: string) => void;
  setStep?: Dispatch<SetStateAction<number>>;
  closePopup: () => void;
  readAuthToken: () => string;
}) {
  const cached = matchingCachedFizaProfile(phone);

  if (!cached) {
    window.localStorage.removeItem('fizaaiuser');
  }

  onPhoneVerified?.(phone);
  // docs/fiza-profile-onboarding-impact.md: Explore is available regardless of profile completion.
  setStep?.(2);
  closePopup();

  // Auth state listeners (cart ownership, notifications) should run only after
  // the overlay is told to close; none should block UI on profile lookup.
  window.dispatchEvent(new Event('fiza:auth-changed'));
  console.debug('FIZA_SIGNUP_OTP_COMPLETED', { cachedProfile: Boolean(cached) });

  return lookup
    .then((result) => {
      // A late response must not restore a previous signed-in user's profile.
      if (readAuthToken() !== authToken) {
        return;
      }

      if (!result?.status || !result.data?.user) {
        console.debug('FIZA_SIGNUP_PROFILE_UNAVAILABLE');

        return;
      }

      const profile = result.data.user;
      window.localStorage.setItem('fizaaiuser', JSON.stringify(result.data));
      // Profile is optional; do not move an established Studio flow backward.
      setStep?.((current) => (current === 1 ? 2 : current));

      window.dispatchEvent(new Event('fiza:profile-refreshed'));
      console.debug('FIZA_SIGNUP_PROFILE_READY', {
        hasPreferences: Boolean(profile.userPreference),
      });
    })
    .catch(() => {
      // Optional lookup failure is not an OTP failure and must not reopen sign-in.
      console.warn('FIZA_SIGNUP_PROFILE_LOOKUP_UNAVAILABLE');
    });
}
