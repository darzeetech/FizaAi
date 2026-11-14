'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MdClose, MdPhone, MdArrowForward } from 'react-icons/md';
import aiimage from '../../assets/images/ai.png';
import mobilenoti from '../../assets/images/image 360.png';
import Select from 'react-select';
import { getCountries, getCountryCallingCode } from 'react-phone-number-input';
import countryLabelsJson from 'react-phone-number-input/locale/en.json';
import type { CountryCode } from 'libphonenumber-js';
import parsePhoneNumberFromString from 'libphonenumber-js';

import { phone } from 'phone';
import { toasts, Loader } from '../../ui-component';
import { api } from '../../utils/apiRequest';
import { setValueInLocalStorage } from '../../utils/common';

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
      .replace(/./g, (char) =>
        String.fromCodePoint(127397 + char.charCodeAt(0))
      ),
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
  setCurrentStep1?: (value: number) => void;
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
  const [otpTimer, setOtpTimer] = useState<number>(45);
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>('IN');
  const countryTouchedRef = useRef(false);

  const selectedCountryOption =
    COUNTRY_OPTIONS.find((option) => option.value === selectedCountry) ||
    COUNTRY_OPTIONS.find((option) => option.value === 'IN') ||
    null;

  useEffect(() => {
    if (!initialPhoneNumber) return;
    const raw = initialPhoneNumber.trim();
    const digits = raw.replace(/\D/g, '');
    const international = raw.startsWith('+')
      ? raw
      : digits.length > 10 ? '+' + digits : raw;
    const parsed = parsePhoneNumberFromString(international, 'IN');
    if (!parsed || !parsed.isValid()) return;
    countryTouchedRef.current = true;
    setSelectedCountry((parsed.country || 'IN') as CountryCode);
    setFormData((prior) => ({
      ...prior,
      country_code: '+' + parsed.countryCallingCode,
      phone_number: parsed.nationalNumber,
    }));
  }, [initialPhoneNumber]);

  useEffect(() => {
    if (initialPhoneNumber || !initialDialCode) return;
    const country = COUNTRY_OPTIONS.find((item) => item.dialCode === initialDialCode);
    if (!country) return;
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

    if (!initialPhoneNumber && !initialDialCode) getUserCountry();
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

  // 🔹 4) Send OTP via backend API (no Firebase)
  const handleSendOTP = async () => {
    try {
      setIsLoading(true);

      const fullMobileNumber = `${formData.country_code}${formData.phone_number}`.replace(
        /\s+/g,
        ''
      );

      const res = await api.postRequest('api/v1/auth/user/generate_otp', {
        mobile_number: fullMobileNumber,
      });

      if (res.status) {
        toasts('success', 'OTP sent successfully!', 'send-otp');
        setCurrentStep('verify');
        setOtpTimer(45);
      } else {
        toasts('error', res.message || 'Failed to send OTP', 'send-otp');
      }
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error('Error sending OTP:', error);
      toasts('error', error?.message || 'Failed to send OTP. Please try again.', 'send-otp');
    } finally {
      setIsLoading(false);
    }
  };

  // 🔹 5) Verify OTP via backend API (no Firebase)
  const handleVerifyOTP = async () => {
    try {
      setIsLoading(true);

      const fullMobileNumber = `${formData.country_code}${formData.phone_number}`.replace(
        /\s+/g,
        ''
      );

      if (formData.otp.length !== 6) {
        toasts('error', 'Please enter a valid 6-digit OTP', 'verify-otp');

        return;
      }

      // 1️⃣ Verify OTP with your API
      const verifyResponse = await api.postRequest('api/v1/auth/user/verify_otp', {
        mobile_number: fullMobileNumber,
        otp: formData.otp,
      });

      if (!verifyResponse.status || !verifyResponse.data?.auth_token) {
        toasts('error', verifyResponse.message || 'Invalid OTP', 'verify-otp');

        return;
      }

      const { auth_token, refresh_token } = verifyResponse.data;

      // 2️⃣ Store tokens in localStorage (used by apiRequest.ts)
      setValueInLocalStorage('userToken', auth_token);
      setValueInLocalStorage('token', auth_token);

      if (refresh_token) {
        setValueInLocalStorage('refreshToken', refresh_token);
      }

      window.localStorage.setItem('isAuthenticated', 'true');

      // 3️⃣ Inform parent about verified number
      if (onMobileNumberVerified) {
        onMobileNumberVerified(fullMobileNumber);
      }

      // 4️⃣ Check user status in your backend (existing logic)
      const loginResponse = await api.postRequest('auth/user/login', {
        mobileNumber: fullMobileNumber,
      });

      if (loginResponse.data?.user) {
        localStorage.setItem('fizaaiuser', JSON.stringify(loginResponse.data));
      } else {
        // OTP authenticated a new customer; do not retain another account's
        // cached name or mobile number from an earlier login.
        localStorage.removeItem('fizaaiuser');
      }

      window.dispatchEvent(new Event('fiza:auth-changed'));
      toasts('success', 'Phone number verified successfully!', 'verify-otp');

      if (onAuthenticated) {
        // Review owns the next state and keeps its draft mounted.
        onAuthenticated(fullMobileNumber, Boolean(loginResponse.data?.user));
        return;
      }

      // 5️⃣ Resolve the destination BEFORE the auth overlay can disappear.
      // flushSync guarantees the parent commits the correct screen first, so an
      // existing user never gets one painted frame of onboarding.
      const nextStep = loginResponse.data?.user?.userPreference ? 2 : 1;

      if (setCurrentStep1) {
        flushSync(() => {
          setCurrentStep1(nextStep);
        });
      }

      setPopup(false);
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error('Error verifying OTP:', error);
      toasts('error', error?.message || 'Failed to verify OTP. Please try again.', 'verify-otp');
    } finally {
      setIsLoading(false);
    }
  };

  // 🔹 6) Resend OTP via backend
  const handleResendCode = async () => {
    try {
      setIsLoading(true);
      setFormData((prev) => ({ ...prev, otp: '' }));

      const fullMobileNumber = `${formData.country_code}${formData.phone_number}`.replace(
        /\s+/g,
        ''
      );

      const res = await api.postRequest('api/v1/auth/user/generate_otp', {
        mobile_number: fullMobileNumber,
      });

      if (res.status) {
        setOtpTimer(45);
        toasts('success', 'OTP resent successfully!', 'resend-otp');
      } else {
        toasts('error', res.message || 'Failed to resend OTP', 'resend-otp');
      }
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error('Error resending OTP:', error);
      toasts('error', error?.message || 'Failed to resend OTP. Please try again.', 'resend-otp');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setPopup(!popup);
  };

  const handleEditPhoneNumber = () => {
    setCurrentStep('signup');
  };

  const handleCountryChange = (option: CountryOption | null) => {
    if (!option) return;

    countryTouchedRef.current = true;
    setSelectedCountry(option.value);
    setFormData((prev) => ({
      ...prev,
      country_code: option.dialCode,
    }));
  };

  const handlePhoneChange = (value: string) => {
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
          <div className="text-xs font-extrabold uppercase tracking-widest text-[#75556F]">Fiza AI · Secure sign-in</div>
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
              <select aria-label="Country" value={selectedCountry}
                onChange={(e) => {
                  const option = COUNTRY_OPTIONS.find((c) => c.value === e.target.value);
                  handleCountryChange(option || null);
                }}
                className="max-w-[118px] rounded-xl border border-[#DED5E2] bg-white p-2 text-sm">
                {COUNTRY_OPTIONS.map((country) =>
                  <option key={country.value} value={country.value}>{country.flag} {country.dialCode}</option>
                )}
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
            {initialPhoneNumber && <p className="text-xs text-[#877B89]">Number filled from Darzee when available. You can change it.</p>}
            <button type="button" disabled={!isPhoneNumberValid() || isLoading} onClick={handleSendOTP}
              className="w-full rounded-xl bg-[#5F3055] py-3 text-sm font-bold text-white disabled:bg-[#BFB5C2]">
              {isLoading ? 'Sending OTP…' : 'Send OTP'}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-medium">Verification code sent to {formData.country_code}{formData.phone_number}</p>
            <input aria-label="Six-digit OTP" inputMode="numeric" autoComplete="one-time-code"
              maxLength={6} value={formData.otp}
              onChange={(e) => handleInputChange('otp', e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit OTP"
              className="w-full rounded-xl border border-[#DED5E2] bg-white p-3 text-center text-lg tracking-widest outline-none" />
            <button type="button" disabled={formData.otp.length !== 6 || isLoading} onClick={handleVerifyOTP}
              className="w-full rounded-xl bg-[#5F3055] py-3 text-sm font-bold text-white disabled:bg-[#BFB5C2]">
              {isLoading ? 'Verifying…' : 'Verify and sign in'}
            </button>
            <div className="flex justify-between text-xs font-bold text-[#5F3055]">
              <button type="button" onClick={handleEditPhoneNumber} disabled={isLoading}>Change number</button>
              <button type="button" onClick={handleResendCode} disabled={otpTimer > 0 || isLoading}>
                {otpTimer > 0 ? 'Resend in ' + otpTimer + 's' : 'Resend OTP'}
              </button>
            </div>
          </>
        )}
        <button type="button" onClick={onBack}
          className="w-full rounded-xl border border-[#E7E1EA] py-2.5 text-sm font-bold text-[#5F3055]">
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
                  menuPortalTarget={
                    typeof document !== 'undefined' ? document.body : undefined
                  }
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
                      boxShadow: state.isFocused
                        ? '0 0 0 3px rgba(110,53,99,0.10)'
                        : 'none',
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
              {isLoading ? 'Sending...' : 'Send OTP'}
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
        {isLoading && <Loader showLoader={isLoading} />}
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
            <p>Check your SMS Messages</p>
            <p>
              We have sent a 6 digit verification code on {formData.country_code}{' '}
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
                {otpTimer > 0 ? `Resend Code (${otpTimer}s)` : 'Resend Code'}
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
      {isLoading && <Loader showLoader={isLoading} />}
    </div>
  );
}
