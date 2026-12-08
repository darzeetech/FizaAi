'use client';

import { useEffect, useRef, useState } from 'react';
import { MdClose, MdPhone, MdArrowForward } from 'react-icons/md';
import aiimage from '../../assets/images/ai.png';
import mobilenoti from '../../assets/images/image 360.png';
import Select from 'react-select';
import { getCountries, getCountryCallingCode } from 'react-phone-number-input';
import countryLabelsJson from 'react-phone-number-input/locale/en.json';
import type { CountryCode } from 'libphonenumber-js';
import parsePhoneNumberFromString from 'libphonenumber-js';

import { phone } from 'phone';
import { api } from '../../utils/apiRequest';
import { getValueFromLocalStorage, setValueInLocalStorage } from '../../utils/common';
import { finishVerifiedOtpSignup } from './signupOtpCompletion';

type Step = 'signup' | 'verify';

type CountryOption = {
  value: CountryCode;
  label: string;
  dialCode: string;
  flag: string;
};

const COUNTRY_LABELS = countryLabelsJson as Record<string, string>;

const COUNTRY_OPTIONS: CountryOption[] = (getCountries() as CountryCode[])
  .map((country) => ({
    value: country,
    label: COUNTRY_LABELS[country] || country,
    dialCode: `+${getCountryCallingCode(country)}`,
    flag: country
      .toUpperCase()
      .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0))),
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

export default function SignupFlow({
  popup,
  setPopup,
  setCurrentStep1,
  onMobileNumberVerified,
  initialPhoneNumber,
  initialDialCode,
  onAuthenticated,
  variant = 'default',
  onBack,
}: {
  popup: boolean;
  setPopup: (value: boolean) => void;
  setCurrentStep1?: React.Dispatch<React.SetStateAction<number>>;
  onMobileNumberVerified?: (mobileNumber: string) => void;
  initialPhoneNumber?: string;
  initialDialCode?: string;
  onAuthenticated?: (verifiedPhone: string, registered: boolean) => void;
  variant?: 'default' | 'tracking-review';
  onBack?: () => void;
}) {
  const [currentStep, setCurrentStep] = useState<Step>('signup');
  const [formData, setFormData] = useState({
    otp: '',
    country_code: '+91',
    phone_number: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [flowError, setFlowError] = useState('');
  const [flowMessage, setFlowMessage] = useState('');
  const [otpTimer, setOtpTimer] = useState<number>(60);
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>('IN');
  const countryTouchedRef = useRef(false);

  const selectedCountryOption =
    COUNTRY_OPTIONS.find((option) => option.value === selectedCountry) ||
    COUNTRY_OPTIONS.find((option) => option.value === 'IN') ||
    null;

  useEffect(() => {
    if (!initialPhoneNumber) {
      return;
    }
    const raw = initialPhoneNumber.trim();
    const digits = raw.replace(/\D/g, '');
    const international = raw.startsWith('+') ? raw : digits.length > 10 ? '+' + digits : raw;
    const parsed = parsePhoneNumberFromString(international, 'IN');

    if (!parsed || !parsed.isValid()) {
      return;
    }
    countryTouchedRef.current = true;
    setSelectedCountry((parsed.country || 'IN') as CountryCode);
    setFormData((prior) => ({
      ...prior,
      country_code: '+' + parsed.countryCallingCode,
      phone_number: parsed.nationalNumber,
    }));
  }, [initialPhoneNumber]);

  useEffect(() => {
    if (initialPhoneNumber || !initialDialCode) {
      return;
    }
    const country = COUNTRY_OPTIONS.find((item) => item.dialCode === initialDialCode);

    if (!country) {
      return;
    }
    countryTouchedRef.current = true;
    setSelectedCountry(country.value);
    setFormData((current) => ({ ...current, country_code: country.dialCode }));
  }, [initialDialCode, initialPhoneNumber]);

  // 🔹 1) Detect country & prefill dial code
  useEffect(() => {
    async function getUserCountry() {
      const savedData = localStorage.getItem('ipapidata');

      if (savedData) {
        const data = JSON.parse(savedData);

        if (!countryTouchedRef.current) {
          setSelectedCountry((data.country_code as CountryCode) || 'IN');
        }
        setFormData((prev) => ({
          ...prev,
          country_code: countryTouchedRef.current
            ? prev.country_code
            : data.country_calling_code || '+91',
        }));

        return;
      }

      try {
        const res = await fetch('https://ipapi.co/json/');
        const data = await res.json();

        localStorage.setItem('ipapidata', JSON.stringify(data));

        if (!countryTouchedRef.current) {
          setSelectedCountry((data.country_code as CountryCode) || 'IN');
        }
        setFormData((prev) => ({
          ...prev,
          country_code: countryTouchedRef.current
            ? prev.country_code
            : data.country_calling_code || '+91',
        }));
      } catch {
        if (!countryTouchedRef.current) {
          setSelectedCountry('IN');
          setFormData((prev) => ({
            ...prev,
            country_code: '+91',
          }));
        }
      }
    }

    if (!initialPhoneNumber && !initialDialCode) {
      getUserCountry();
    }
  }, [initialPhoneNumber, initialDialCode]);

  // Existing authenticated sessions are resolved by the parent shell before this
  // component is shown. Do not auto-close this popup in response to a newly stored
  // token; OTP verification must finish resolving the user first.

  // 🔹 3) OTP timer
  useEffect(() => {
    if (currentStep === 'verify' && otpTimer > 0) {
      const timerID = setInterval(() => setOtpTimer((timer) => timer - 1), 1000);

      return () => clearInterval(timerID);
    }
  }, [currentStep, otpTimer]);

  const handleInputChange = (field: string, value: string) => {
    setFlowError('');
    setFlowMessage('');
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const isPhoneNumberValid = () => {
    if (!formData.phone_number) {
      return false;
    }

    const fullPhoneNumber = `${formData.country_code}${formData.phone_number}`.replace(/\s+/g, '');
    const result = phone(fullPhoneNumber);

    return result.isValid;
  };

  // docs/fiza-whatsapp-otp-qa-20261118.md: WhatsApp only; keep OTP feedback inline.
  // No success/error snackbars, including automatic API response toasts.
  const handleSendOTP = async () => {
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setFlowError('');
    setFlowMessage('');

    try {
      const fullMobileNumber = `${formData.country_code}${formData.phone_number}`.replace(
        /\s+/g,
        ''
      );
      const response = await api.postRequest(
        'api/v1/auth/user/generate_otp_via_whatsapp',
        { mobile_number: fullMobileNumber },
        false,
        {},
        { silent: true }
      );

      if (!response.status) {
        setFlowError(response.message || 'Could not send the code. Please try again.');

        return;
      }

      setCurrentStep('verify');
      setOtpTimer(60);
      // docs/fiza-whatsapp-otp-qa-20261118.md: never print OTP, phone or auth tokens.
      console.debug('FIZA_SIGNUP_WHATSAPP_OTP_REQUEST_ACCEPTED');
    } catch {
      setFlowError('Could not send the code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // docs/fiza-signup-otp-transition-qa-v1.md:
  // Authentication succeeds when the verified OTP returns an auth token.
  // A secondary profile lookup must never hold the verification overlay open.
  const handleVerifyOTP = async () => {
    if (isLoading) {
      return;
    }

    if (!/^\d{6}$/.test(formData.otp)) {
      setFlowError('Enter the valid 6-digit code sent to your phone.');

      return;
    }

    setIsLoading(true);
    setFlowError('');
    setFlowMessage('');

    const verificationController = new AbortController();
    const verificationTimeoutId = window.setTimeout(() => verificationController.abort(), 30000);
    const verificationSlowMessageId = window.setTimeout(() => {
      setFlowMessage('Still waiting for the verification server. Please keep this window open.');
    }, 8000);

    try {
      const fullMobileNumber = `${formData.country_code}${formData.phone_number}`.replace(
        /\s+/g,
        ''
      );
      const response = await api.postRequest(
        'api/v1/auth/user/verify_otp',
        { mobile_number: fullMobileNumber, otp: formData.otp },
        false,
        {},
        { silent: true, signal: verificationController.signal }
      );

      if (verificationController.signal.aborted) {
        setFlowError('Verification timed out. Please request a new code and try again.');

        return;
      }

      if (!response.status || !response.data?.auth_token) {
        setFlowError(response.message || 'Invalid or expired code. Please try again.');

        return;
      }

      const { auth_token, refresh_token } = response.data;
      setValueInLocalStorage('userToken', auth_token);
      setValueInLocalStorage('token', auth_token);

      if (refresh_token) {
        setValueInLocalStorage('refreshToken', refresh_token);
      }
      window.localStorage.setItem('isAuthenticated', 'true');

      // Legacy profile API is optional after OTP token verification.
      // Never wait for it before closing the normal sign-in dialog.
      const profileRequest = api.postRequest(
        'auth/user/login',
        { mobileNumber: fullMobileNumber },
        false,
        {},
        { silent: true }
      );

      if (onAuthenticated) {
        // Tracking/review owns its destination and needs the registered state.
        // Bound its profile lookup so that a stalled server does not trap review.
        onMobileNumberVerified?.(fullMobileNumber);
        const profile = await Promise.race([
          profileRequest,
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 5000)),
        ]);

        if (profile?.status && profile?.data?.user) {
          window.localStorage.setItem('fizaaiuser', JSON.stringify(profile.data));
        }
        window.dispatchEvent(new Event('fiza:auth-changed'));
        onAuthenticated(fullMobileNumber, Boolean(profile?.data?.user));

        return;
      }

      void finishVerifiedOtpSignup({
        phone: fullMobileNumber,
        authToken: auth_token,
        lookup: profileRequest,
        onPhoneVerified: onMobileNumberVerified,
        setStep: setCurrentStep1,
        closePopup: () => setPopup(false),
        readAuthToken: () =>
          getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token') || '',
      });
    } catch (error: any) {
      if (verificationController.signal.aborted) {
        setFlowError('Verification timed out. Please request a new code and try again.');
      } else {
        console.warn('FIZA_SIGNUP_OTP_ERROR', {
          stage: 'verification',
          type: error?.name || 'unknown',
        });
        setFlowError('We could not verify that code. Please try again.');
      }
    } finally {
      window.clearTimeout(verificationTimeoutId);
      window.clearTimeout(verificationSlowMessageId);
      setFlowMessage('');
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setFlowError('');
    setFlowMessage('');
    setFormData((prev) => ({ ...prev, otp: '' }));

    try {
      const fullMobileNumber = `${formData.country_code}${formData.phone_number}`.replace(
        /\s+/g,
        ''
      );
      const response = await api.postRequest(
        'api/v1/auth/user/generate_otp_via_whatsapp',
        { mobile_number: fullMobileNumber },
        false,
        {},
        { silent: true }
      );

      if (response.status) {
        setOtpTimer(60);
        setFlowMessage('A new WhatsApp code has been requested.');
      } else {
        setFlowError(response.message || 'Could not resend the code. Please try again.');
      }
    } catch {
      setFlowError('Could not resend the code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setPopup(!popup);
  };

  const handleEditPhoneNumber = () => {
    setFlowError('');
    setFlowMessage('');
    setFormData((prev) => ({ ...prev, otp: '' }));
    setCurrentStep('signup');
  };

  const handleCountryChange = (option: CountryOption | null) => {
    if (!option) {
      return;
    }

    setFlowError('');
    setFlowMessage('');
    countryTouchedRef.current = true;
    setSelectedCountry(option.value);
    setFormData((prev) => ({
      ...prev,
      country_code: option.dialCode,
    }));
  };

  const handlePhoneChange = (value: string) => {
    setFlowError('');
    setFlowMessage('');
    const digitsOnly = value.replace(/\D/g, '');

    setFormData((prev) => ({
      ...prev,
      phone_number: digitsOnly,
    }));
  };

  if (variant === 'tracking-review') {
    return (
      <div className="mt-4 space-y-4">
        <div className="rounded-2xl bg-[#F8F5FA] p-4">
          <div className="text-xs font-extrabold uppercase tracking-widest text-[#75556F]">
            Fiza AI · Secure sign-in
          </div>
          <p className="mt-2 text-sm text-[#665A69]">
            {currentStep === 'signup'
              ? 'Verify the mobile number associated with this order. Your review draft will stay here.'
              : 'Enter the code sent to your verified mobile number.'}
          </p>
        </div>
        {currentStep === 'signup' ? (
          <>
            <label className="block text-sm font-bold text-[#3C3040]">Mobile number</label>
            <div className="flex gap-2">
              <select
                aria-label="Country"
                value={selectedCountry}
                onChange={(e) => {
                  const option = COUNTRY_OPTIONS.find((c) => c.value === e.target.value);
                  handleCountryChange(option || null);
                }}
                className="max-w-[118px] rounded-xl border border-[#DED5E2] bg-white p-2 text-sm"
              >
                {COUNTRY_OPTIONS.map((country) => (
                  <option key={country.value} value={country.value}>
                    {country.flag} {country.dialCode}
                  </option>
                ))}
              </select>
              <input
                aria-label="Mobile number"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={formData.phone_number}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="Mobile number"
                className="min-w-0 flex-1 rounded-xl border border-[#DED5E2] bg-white px-3 py-3 outline-none focus:border-[#5F3055]"
              />
            </div>
            {initialPhoneNumber && (
              <p className="text-xs text-[#877B89]">
                Number filled from Darzee when available. You can change it.
              </p>
            )}
            <button
              type="button"
              disabled={!isPhoneNumberValid() || isLoading}
              onClick={handleSendOTP}
              className="w-full rounded-xl bg-[#5F3055] py-3 text-sm font-bold text-white disabled:bg-[#BFB5C2]"
            >
              {isLoading ? 'Sending…' : 'Send code via WhatsApp'}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-medium">
              WhatsApp verification code requested for {formData.country_code}
              {formData.phone_number}
            </p>
            <input
              aria-label="Six-digit OTP"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={formData.otp}
              onChange={(e) =>
                handleInputChange('otp', e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              placeholder="Enter 6-digit OTP"
              className="w-full rounded-xl border border-[#DED5E2] bg-white p-3 text-center text-lg tracking-widest outline-none"
            />
            <button
              type="button"
              disabled={formData.otp.length !== 6 || isLoading}
              onClick={handleVerifyOTP}
              className="w-full rounded-xl bg-[#5F3055] py-3 text-sm font-bold text-white disabled:bg-[#BFB5C2]"
            >
              {isLoading ? 'Verifying…' : 'Verify and sign in'}
            </button>
            <div className="flex justify-between text-xs font-bold text-[#5F3055]">
              <button type="button" onClick={handleEditPhoneNumber} disabled={isLoading}>
                Change number
              </button>
              <button type="button" onClick={handleResendCode} disabled={otpTimer > 0 || isLoading}>
                {otpTimer > 0 ? 'Resend in ' + otpTimer + 's' : 'Resend WhatsApp code'}
              </button>
            </div>
          </>
        )}
        {flowError && (
          <p role="alert" className="text-sm text-[#A3314F]">
            {flowError}
          </p>
        )}
        {flowMessage && (
          <p role="status" className="text-sm text-[#5F3055]">
            {flowMessage}
          </p>
        )}
        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-xl border border-[#E7E1EA] py-2.5 text-sm font-bold text-[#5F3055]"
        >
          Back to review
        </button>
        <p className="text-center text-xs text-[#85798A]">
          OTP signs you into Fiza AI. This preview does not publish reviews.
        </p>
      </div>
    );
  }

  if (currentStep === 'signup') {
    return (
      <div className="h-fit bg-white flex items-center justify-center p-4 rounded-md">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-lg p-4 relative">
          {/* Header */}
          <div className="mb-8">
            <h1 className="md:text-[1.5rem] text-[1rem]  font-semibold text-gray-900 flex items-center gap-2">
              Sign In / Create Account Fiza AI
              <img src={aiimage} alt="" className="md:h-6 h-4 aspect-auto" />
            </h1>
          </div>

          {/* Form */}
          <div className="space-y-6">
            {/* Phone Number */}
            <div>
              <div className="flex items-center gap-2 text-gray-600 mb-2">
                <MdPhone className="text-[1rem]" />
                <span className="block text-[.90rem] font-[600] text-[#525252] ">
                  Enter mobile number
                </span>
              </div>
              <div className="space-y-2">
                <Select
                  value={selectedCountryOption}
                  options={COUNTRY_OPTIONS}
                  onChange={(option) => handleCountryChange(option)}
                  isSearchable
                  menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                  menuPlacement="auto"
                  placeholder="Search country"
                  noOptionsMessage={() => 'No country found'}
                  formatOptionLabel={(option) => (
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-lg leading-none">{option.flag}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#302735]">
                        {option.label}
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-[#817784]">
                        {option.dialCode}
                      </span>
                    </div>
                  )}
                  styles={{
                    control: (base, state) => ({
                      ...base,
                      minHeight: 48,
                      borderRadius: 12,
                      borderColor: state.isFocused ? '#6E3563' : '#DDD5E0',
                      boxShadow: state.isFocused ? '0 0 0 3px rgba(110,53,99,0.10)' : 'none',
                      backgroundColor: '#FFFFFF',
                    }),
                    menu: (base) => ({
                      ...base,
                      borderRadius: 14,
                      overflow: 'hidden',
                      boxShadow: '0 16px 40px rgba(36,24,39,0.16)',
                    }),
                    menuPortal: (base) => ({
                      ...base,
                      zIndex: 1200,
                    }),
                    menuList: (base) => ({
                      ...base,
                      maxHeight: 240,
                      padding: 6,
                    }),
                    option: (base, state) => ({
                      ...base,
                      borderRadius: 10,
                      backgroundColor: state.isSelected
                        ? '#F0E8F2'
                        : state.isFocused
                          ? '#F8F4F9'
                          : '#FFFFFF',
                      color: '#302735',
                    }),
                  }}
                />

                <div className="flex h-12 overflow-hidden rounded-xl border border-[#DDD5E0] bg-white focus-within:border-[#6E3563] focus-within:ring-4 focus-within:ring-[#6E3563]/10">
                  <div className="flex shrink-0 items-center border-r border-[#E8E1EA] bg-[#F8F5F9] px-3 text-sm font-bold text-[#5F3055]">
                    {formData.country_code}
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={formData.phone_number}
                    onChange={(event) => handlePhoneChange(event.target.value)}
                    placeholder="Mobile number"
                    className="min-w-0 flex-1 bg-transparent px-3 text-base text-[#302735] outline-none placeholder:text-[#A69DA8]"
                  />
                </div>
              </div>
            </div>

            {flowError && (
              <p role="alert" className="text-sm text-[#A3314F]">
                {flowError}
              </p>
            )}
            {/* Send OTP Button */}
            <button
              onClick={handleSendOTP}
              disabled={!isPhoneNumberValid() || isLoading}
              className={`w-full ${
                !isPhoneNumberValid() || isLoading
                  ? 'bg-gray-400'
                  : 'bg-[#4F2945] hover:bg-purple-900'
              } text-white py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors`}
            >
              {isLoading ? 'Sending...' : 'Send code via WhatsApp'}
              {!isLoading && <MdArrowForward size={20} />}
            </button>

            {/* Terms and Privacy */}
            <p className="text-sm font-[500] text-gray-600 items-center ">
              By continuing, you agree to our{' '}
              <a
                href="https://www.fizaai.com/terms-and-conditions"
                className="text-gray-900 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Terms & Conditions
              </a>{' '}
              and{' '}
              <a
                href="https://www.fizaai.com/privacy-policy"
                className="text-gray-900 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ===== VERIFY STEP =====
  return (
    <div className="h-fit bg-white flex items-center justify-center p-4 rounded-md">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-lg p-6 relative">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolut hidden top-4 right-4 text-gray-500 hover:text-gray-700"
        >
          <MdClose size={24} />
        </button>

        {/* Header */}
        <div className="md:mb-8 mb-5">
          <h1 className="md:text-[1.5rem] text-[1rem] font-semibold text-gray-900 mb-6">
            Verify Phone Number
          </h1>

          <div className="flex items-center gap-3 mb-4">
            <img src={mobilenoti} alt="" className="h-8 aspect-auto " />
            <span className="text-lg font-medium text-gray-900">Enter OTP</span>
          </div>

          <div className="text-sm text-gray-600">
            <p>Check WhatsApp for your verification code</p>
            <p>
              We requested a 6-digit WhatsApp code for {formData.country_code}{' '}
              {formData.phone_number}
            </p>
          </div>
        </div>

        {/* OTP Form */}
        <div className="md:space-y-6 space-y-4">
          {/* OTP Input */}
          <div>
            <input
              type="text"
              placeholder="Enter Verification Code"
              value={formData.otp}
              onChange={(e) => handleInputChange('otp', e.target.value)}
              className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-center text-lg tracking-widest"
              maxLength={6}
            />
          </div>

          {/* Help Links */}
          <div className="space-y-2">
            <p className="text-sm text-gray-600">Did not receive the code?</p>
            <div className="space-y-1 flex justify-between">
              <button
                onClick={handleResendCode}
                disabled={otpTimer > 0 || isLoading}
                className={`block md:text-md text-sm ${
                  otpTimer > 0 || isLoading ? 'text-gray-400' : 'text-blue-600 hover:text-blue-700'
                }`}
              >
                {otpTimer > 0 ? `Resend Code (${otpTimer}s)` : 'Resend WhatsApp code'}
              </button>
              <button
                onClick={handleEditPhoneNumber}
                disabled={isLoading}
                className={`block md:text-md text-sm ${
                  isLoading ? 'text-gray-400' : 'text-blue-600 hover:text-blue-700'
                }`}
              >
                Edit Phone Number
              </button>
            </div>
          </div>

          {flowError && (
            <p role="alert" className="text-sm text-[#A3314F]">
              {flowError}
            </p>
          )}
          {flowMessage && (
            <p role="status" className="text-sm text-[#5F3055]">
              {flowMessage}
            </p>
          )}
          {/* Verify Button */}
          <button
            onClick={handleVerifyOTP}
            disabled={formData.otp.length !== 6 || isLoading}
            className={`w-full ${
              formData.otp.length !== 6 || isLoading
                ? 'bg-gray-400'
                : 'bg-[#4F2945] hover:bg-purple-900'
            } text-white py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors`}
          >
            {isLoading ? 'Verifying...' : 'Verify OTP'}
            {!isLoading && <MdArrowForward size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}
