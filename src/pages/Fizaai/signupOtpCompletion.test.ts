import { finishVerifiedOtpSignup, matchingCachedFizaProfile } from './signupOtpCompletion';

describe('Fiza OTP signup completion', () => {
  let debug: jest.SpyInstance;
  let warn: jest.SpyInstance;

  beforeEach(() => {
    window.localStorage.clear();
    debug = jest.spyOn(console, 'debug').mockImplementation(() => {});
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    debug.mockRestore();
    warn.mockRestore();
  });

  it('closes immediately after OTP success without waiting for profile lookup', async () => {
    let resolveLookup!: (value: any) => void;
    const lookup = new Promise<any>((resolve) => {
      resolveLookup = resolve;
    });
    const close = jest.fn();
    const onPhone = jest.fn();
    let currentStep = 1;
    const setStep = jest.fn((value: number | ((current: number) => number)) => {
      currentStep = typeof value === 'function' ? value(currentStep) : value;
    });
    const notified = jest.fn();
    window.addEventListener('fiza:auth-changed', notified);

    const pending = finishVerifiedOtpSignup({
      phone: '+12025550123',
      authToken: 'verified-token',
      lookup,
      onPhoneVerified: onPhone,
      setStep,
      closePopup: close,
      readAuthToken: () => 'verified-token',
    });

    expect(close).toHaveBeenCalledTimes(1);
    expect(onPhone).toHaveBeenCalledTimes(1);
    expect(notified).toHaveBeenCalledTimes(1);
    expect(currentStep).toBe(2);

    resolveLookup({
      status: true,
      data: { user: { phoneNumber: '+12025550123', userPreference: { gender: 'male' } } },
    });
    await pending;

    expect(currentStep).toBe(2);
    expect(
      JSON.parse(window.localStorage.getItem('fizaaiuser') || '{}').user.userPreference.gender
    ).toBe('male');
    expect(close).toHaveBeenCalledTimes(1);
    window.removeEventListener('fiza:auth-changed', notified);
  });

  it('opens Explore even when no Fiza profile exists yet', async () => {
    let step = 1;
    await finishVerifiedOtpSignup({
      phone: '+12025550124',
      authToken: 'verified-token',
      lookup: Promise.resolve({ status: true, data: { user: null } }),
      closePopup: jest.fn(),
      setStep: (next) => {
        step = typeof next === 'function' ? next(step) : next;
      },
      readAuthToken: () => 'verified-token',
    });

    expect(step).toBe(2);
    expect(window.localStorage.getItem('fizaaiuser')).toBeNull();
  });
  it('rejects cached profile from a different phone before entering the app', async () => {
    window.localStorage.setItem(
      'fizaaiuser',
      JSON.stringify({
        user: { phoneNumber: '+12025550124', userPreference: { gender: 'female' } },
      })
    );
    expect(matchingCachedFizaProfile('+12025550123')).toBeNull();
    expect(matchingCachedFizaProfile('+12025550124')).not.toBeNull();

    const pending = finishVerifiedOtpSignup({
      phone: '+12025550123',
      authToken: 'verified-token',
      lookup: Promise.resolve({ status: false }),
      closePopup: jest.fn(),
      readAuthToken: () => 'verified-token',
    });
    expect(window.localStorage.getItem('fizaaiuser')).toBeNull();
    await pending;
  });

  it('does not overwrite a new login with a late response from an old account', async () => {
    const lookup = Promise.resolve({
      status: true,
      data: { user: { phoneNumber: '+12025550123', userPreference: { gender: 'male' } } },
    });
    const pending = finishVerifiedOtpSignup({
      phone: '+12025550123',
      authToken: 'old-token',
      lookup,
      closePopup: jest.fn(),
      readAuthToken: () => 'new-token',
    });
    await pending;
    expect(window.localStorage.getItem('fizaaiuser')).toBeNull();
  });

  it('keeps OTP success when the optional profile request fails', async () => {
    const lookup = Promise.reject(new Error('Network unavailable'));
    const close = jest.fn();
    const pending = finishVerifiedOtpSignup({
      phone: '+12025550123',
      authToken: 'verified-token',
      lookup,
      closePopup: close,
      readAuthToken: () => 'verified-token',
    });
    await pending;
    expect(close).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith('FIZA_SIGNUP_PROFILE_LOOKUP_UNAVAILABLE');
  });

  it('does not move an already-advanced Studio flow backward on profile hydration', async () => {
    let currentStep = 4;
    const lookup = Promise.resolve({
      status: true,
      data: { user: { phoneNumber: '+12025550123', userPreference: { gender: 'male' } } },
    });
    const setStep = (value: number | ((current: number) => number)) => {
      currentStep = typeof value === 'function' ? value(currentStep) : value;
    };
    const pending = finishVerifiedOtpSignup({
      phone: '+12025550123',
      authToken: 'verified-token',
      lookup,
      setStep,
      closePopup: jest.fn(),
      readAuthToken: () => 'verified-token',
    });
    // Set to advanced step after the user continues past the initial screen.
    currentStep = 4;
    await pending;
    expect(currentStep).toBe(4);
  });
});
