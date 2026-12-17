'use client';

import React, { useEffect, useState } from 'react';
import {
  FaArrowLeft,
  FaYoutube,
  FaSignOutAlt,
  FaTimes,
  FaBox,
  FaMapMarkerAlt,
  FaHeart,
} from 'react-icons/fa';
import { signOut } from 'firebase/auth';
import { auth } from '../../firbase';
import { revokeFizaWebPushOnSignOut } from './FizaWebPushOptIn';
//import discord from '../../assets/icons/Discord.gif';
import fizzai from '../../assets/icons/share_aistylist.gif';
import vision from '../../assets/icons/Vision_Fiza_AI.gif';
// import PaymentMethods from '../../assets/icons/Payment_Methods.png';
// import parcel from '../../assets/icons/searching-parcel.png';
// import address from '../../assets/icons/address.png';
import femalelogo from '../../assets/icons/ai-stylist-female.png';
import malelogo from '../../assets/icons/ai-stylist-male.png';
import whatsapp from '../../assets/images/whatsapp3.png';
import BulkImageUploadFieldp from '../../components/FormComponents/BulkImageUploadFieldp';
import { api } from '../../utils/apiRequest';
import { getVerifiedFizaPhone } from './verifiedFizaIdentity';
import { matchingCachedFizaProfile } from './signupOtpCompletion';
import FizaOrdersPanel from '../../features/commerce/orders/FizaOrdersPanel';
import FizaAddressesPanel from '../../features/commerce/addresses/FizaAddressesPanel';

interface UserProfileProps {
  showProfile: boolean;
  setShowProfile: (val: boolean) => void;
  onOpenHistory?: () => void;
}

const UserProfile: React.FC<UserProfileProps> = ({
  showProfile,
  setShowProfile,
  onOpenHistory,
}) => {
  // docs/fiza-profile-onboarding-impact.md: never reuse a previous phone's cached profile.
  const verifiedPhone = getVerifiedFizaPhone();
  const matchedProfile = verifiedPhone ? matchingCachedFizaProfile(verifiedPhone) : null;
  const storedData = matchedProfile ? JSON.stringify(matchedProfile) : null;
  let fullName = 'Fiza User 1';

  let profileUrl = '';
  let gender = '';

  if (storedData) {
    try {
      const userData = JSON.parse(storedData);
      profileUrl = userData?.user?.userPreference?.profilePicture || ''; // Change if your user object has a different field
      gender = (userData?.user?.userPreference?.gender || '').toLowerCase(); // Adjust path as needed
      const firstName = userData?.user?.first_name || '';
      const lastName = userData?.user?.last_name || '';
      fullName = `${firstName} ${lastName}`.trim() || fullName;
    } catch {
      // eslint-disable-next-line no-console
      console.error('Invalid user data in localStorage');
    }
  }

  const getProfileImg = () => {
    if (profileUrl && profileUrl.trim() !== '') {
      return profileUrl;
    }

    if (gender === 'female') {
      return femalelogo;
    }

    if (gender === 'male') {
      return malelogo;
    }

    return malelogo; // fallback
  };

  const username = fullName;
  // const userInitial = username.charAt(0).toUpperCase();
  //const [selectedMenu, setSelectedMenu] = useState<'orders' | 'address' | 'payment'>('orders');
  const [showYouTubeModal, setShowYouTubeModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState('');
  const [showOrders, setShowOrders] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('fiza_panel') === 'orders'
  );
  const [showAddresses, setShowAddresses] = useState(false);

  // Header's review promotion may be clicked while Profile is already open.
  useEffect(() => {
    const showReviewOrder = () => setShowOrders(true);
    window.addEventListener('fiza:focus-order', showReviewOrder);

    return () => window.removeEventListener('fiza:focus-order', showReviewOrder);
  }, []);

  const parsedStoredUser = (() => {
    try {
      return storedData ? JSON.parse(storedData) : null;
    } catch {
      return null;
    }
  })();

  const storedUser = parsedStoredUser?.user || {};
  const storedPreference = storedUser?.userPreference || {};
  const makeDraft = () => ({
    first_name: storedUser?.first_name || '',
    last_name: storedUser?.last_name || '',
    gender: storedPreference?.gender || '',
    age: storedPreference?.age?.toString?.() || '',
    height: storedPreference?.height ? String(storedPreference.height) : '',
    weight: storedPreference?.weight ? String(storedPreference.weight) : '',
    heightUnit: storedPreference?.heightUnit || 'Cm',
    weightUnit: storedPreference?.weightUnit || 'KGs',
    bodyType: storedPreference?.bodyType || '',
    colorCode: storedPreference?.colorCode || '',
    profilePicture: storedPreference?.profilePicture
      ? [{ short_lived_url: storedPreference.profilePicture }]
      : undefined,
  });
  const [profileDraft, setProfileDraft] = useState(makeDraft);
  const [bodyTypes, setBodyTypes] = useState<
    Array<{ id: number; bodyType: string; imageUrl: string | null }>
  >([]);
  const [skinColors, setSkinColors] = useState<Array<{ id: number; colorCode: string }>>([]);
  const [heightUnits, setHeightUnits] = useState<string[]>(['Cm']);
  const [weightUnits, setWeightUnits] = useState<string[]>(['KGs']);

  useEffect(() => {
    if (!editingProfile) {
      return;
    }

    let cancelled = false;
    const fetchOptions = async () => {
      try {
        const [colors, heights, weights] = await Promise.all([
          api.getRequest('master-data/body-colors'),
          api.getRequest('master-data/height-units'),
          api.getRequest('master-data/weight-units'),
        ]);

        if (cancelled) {
          return;
        }

        if (colors?.status && Array.isArray(colors.data)) {
          setSkinColors(colors.data);
        }

        if (heights?.status && Array.isArray(heights.data)) {
          setHeightUnits(heights.data.map((unit: { heightUnit: string }) => unit.heightUnit));
        }

        if (weights?.status && Array.isArray(weights.data)) {
          setWeightUnits(weights.data.map((unit: { weightUnit: string }) => unit.weightUnit));
        }
      } catch {
        // Optional selectors must not prevent basic profile editing.
        console.warn('FIZA_PROFILE_REFERENCE_OPTIONS_UNAVAILABLE');
      }
    };

    void fetchOptions();

    return () => {
      cancelled = true;
    };
  }, [editingProfile]);

  useEffect(() => {
    if (!editingProfile || !profileDraft.gender) {
      setBodyTypes([]);

      return;
    }

    let cancelled = false;
    const genderId = profileDraft.gender === 'male' ? 1 : 2;

    void api
      .getRequest(`master-data/body-types/gender?genderId=${genderId}`)
      .then((response: any) => {
        if (!cancelled && response?.status && Array.isArray(response.data)) {
          setBodyTypes(response.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBodyTypes([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [editingProfile, profileDraft.gender]);

  const openProfileEditor = () => {
    setProfileDraft(makeDraft());
    setProfileSaveError('');
    setEditingProfile(true);
  };

  /**
   * docs/fiza-profile-onboarding-impact.md
   * Existing profiles use update; first-time profiles use register.
   * Backend rechecks authenticated phone ownership. Never log identifiers or tokens.
   */
  const saveProfile = async () => {
    const phoneNumber = getVerifiedFizaPhone();

    if (!phoneNumber) {
      setProfileSaveError('Please sign in again to verify your phone number.');

      return;
    }

    if (!profileDraft.first_name.trim()) {
      setProfileSaveError('First name is required.');

      return;
    }

    setSavingProfile(true);
    setProfileSaveError('');

    const nextPreference = {
      gender: profileDraft.gender || '',
      age: profileDraft.age || '',
      height: Number(profileDraft.height) || 0,
      heightUnit: profileDraft.heightUnit || '',
      weight: Number(profileDraft.weight) || 0,
      weightUnit: profileDraft.weightUnit || '',
      bodyType: profileDraft.bodyType || '',
      colorCode: profileDraft.colorCode || '',
      profilePicture:
        profileDraft.profilePicture?.[0]?.short_lived_url || storedPreference?.profilePicture || '',
    };

    try {
      const response = storedUser?.id
        ? await api.putRequest('auth/user/update', {
            first_name: profileDraft.first_name.trim(),
            last_name: profileDraft.last_name.trim(),
            ...nextPreference,
          })
        : await api.postRequest('auth/user/register', {
            mobileNumber: phoneNumber,
            first_name: profileDraft.first_name.trim(),
            last_name: profileDraft.last_name.trim(),
            userPreference: nextPreference,
          });

      if (!response?.status || !response?.data?.user) {
        throw new Error(response?.message || 'Could not save profile');
      }

      localStorage.setItem('fizaaiuser', JSON.stringify({ ...parsedStoredUser, ...response.data }));
      window.dispatchEvent(new Event('fiza:profile-refreshed'));
      setEditingProfile(false);
    } catch (error: any) {
      setProfileSaveError(error?.message || 'Could not save profile');
      console.warn('FIZA_PROFILE_SAVE_FAILED', { type: error?.name || 'unknown' });
    } finally {
      setSavingProfile(false);
    }
  };

  if (!showProfile) {
    return null;
  }

  return (
    <div className="flex h-full w-full flex-col justify-between bg-white md:h-auto md:justify-start md:rounded-[26px]">
      <div className="bg-white w-full">
        {/* Top Header Row */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-[#ECE9F8]">
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              aria-label="Open version history"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#ECE9F8] md:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowProfile(false)}
            aria-label="Close profile"
            className="text-[#5F5B6F] w-9 h-9 rounded-xl border border-[#ECE9F8] flex items-center justify-center hover:bg-[#F8F7FC] transition"
          >
            <FaArrowLeft size={20} className="md:hidden" aria-hidden="true" />
            <FaTimes size={18} className="hidden md:block" aria-hidden="true" />
          </button>
          <div className="flex min-w-0 flex-1 items-center select-none">
            <img
              src={getProfileImg()}
              alt="Profile"
              className="w-11 h-11 rounded-2xl object-cover border-2 border-[#E7E3FF] shadow-sm"
            />
            <span className="min-w-0 truncate text-base ml-3 font-semibold text-[#25223A]">
              {username}
            </span>
          </div>
          <button
            type="button"
            onClick={openProfileEditor}
            className="shrink-0 rounded-xl border border-[#E5DDE7] bg-[#FBF9FC] px-3 py-2 text-xs font-extrabold text-[#5F3055]"
          >
            Edit profile
          </button>
        </div>
        {editingProfile && (
          <div className="fixed inset-0 z-[140] flex flex-col bg-[#F8F9FB]">
            <div className="flex items-center gap-3 border-b border-[#ECE9F8] bg-white px-4 py-4">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="grid h-10 w-10 place-items-center rounded-xl border border-[#ECE9F8] text-[#5F5B6F]"
                aria-label="Back to profile"
              >
                <FaArrowLeft size={18} />
              </button>
              <div>
                <div className="text-[17px] font-extrabold text-[#18111C]">Edit profile</div>
                <div className="text-[11px] font-semibold text-[#8B7F8E]">
                  Update your Fiza identity
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5 pb-28">
              <div className="mx-auto max-w-md space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-bold text-[#3A303C]">
                    Profile picture
                  </label>
                  <BulkImageUploadFieldp
                    label="Upload Profile Picture"
                    placeholder="Upload Profile Picture"
                    type="file"
                    required={false}
                    multiple={true}
                    maxUpload={1}
                    fileTypeRequired={false}
                    value={profileDraft.profilePicture}
                    onChange={(value: any) =>
                      setProfileDraft((current) => ({ ...current, profilePicture: value }))
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-[#3A303C]">First name</span>
                    <input
                      value={profileDraft.first_name}
                      onChange={(event) =>
                        setProfileDraft((current) => ({
                          ...current,
                          first_name: event.target.value,
                        }))
                      }
                      className="w-full rounded-2xl border border-[#DED6E1] bg-white px-4 py-3 text-sm outline-none focus:border-[#8D6A86]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-[#3A303C]">Last name</span>
                    <input
                      value={profileDraft.last_name}
                      onChange={(event) =>
                        setProfileDraft((current) => ({
                          ...current,
                          last_name: event.target.value,
                        }))
                      }
                      className="w-full rounded-2xl border border-[#DED6E1] bg-white px-4 py-3 text-sm outline-none focus:border-[#8D6A86]"
                    />
                  </label>
                </div>

                <div>
                  <span className="mb-2 block text-sm font-bold text-[#3A303C]">Gender</span>
                  <div className="grid grid-cols-2 gap-3">
                    {['male', 'female'].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          setProfileDraft((current) => ({
                            ...current,
                            gender: current.gender === option ? '' : option,
                            bodyType: current.gender === option ? '' : current.bodyType,
                          }))
                        }
                        className={`rounded-2xl border px-4 py-3 text-sm font-extrabold capitalize ${
                          profileDraft.gender === option
                            ? 'border-[#5F3055] bg-[#5F3055] text-white'
                            : 'border-[#DED6E1] bg-white text-[#5F3055]'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#3A303C]">Age</span>
                  <input
                    inputMode="numeric"
                    value={profileDraft.age}
                    onChange={(event) =>
                      setProfileDraft((current) => ({ ...current, age: event.target.value }))
                    }
                    className="w-full rounded-2xl border border-[#DED6E1] bg-white px-4 py-3 text-sm outline-none focus:border-[#8D6A86]"
                  />
                </label>

                {/* docs/fiza-profile-onboarding-impact.md: appearance inputs are optional. */}
                <div className="border-t border-[#ECE9F8] pt-5">
                  <div className="mb-1 text-sm font-extrabold text-[#3A303C]">
                    Appearance details{' '}
                    <span className="font-normal text-[#8B7F8E]">(optional)</span>
                  </div>
                  <p className="mb-4 text-xs text-[#8B7F8E]">
                    Add these only if you want them used as references for personalized designs.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#3A303C]">Height</span>
                      <div className="flex overflow-hidden rounded-2xl border border-[#DED6E1] bg-white">
                        <input
                          inputMode="decimal"
                          type="number"
                          min="0"
                          step="any"
                          value={profileDraft.height}
                          onChange={(event) =>
                            setProfileDraft((current) => ({
                              ...current,
                              height: event.target.value,
                            }))
                          }
                          className="w-full min-w-0 bg-transparent px-3 py-3 text-sm outline-none"
                          placeholder="Optional"
                        />
                        <select
                          aria-label="Height unit"
                          value={profileDraft.heightUnit}
                          onChange={(event) =>
                            setProfileDraft((current) => ({
                              ...current,
                              heightUnit: event.target.value,
                            }))
                          }
                          className="max-w-[70px] border-l border-[#DED6E1] bg-white px-1 text-xs"
                        >
                          {Array.from(new Set([profileDraft.heightUnit, ...heightUnits]))
                            .filter(Boolean)
                            .map((unit) => (
                              <option key={unit} value={unit}>
                                {unit}
                              </option>
                            ))}
                        </select>
                      </div>
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#3A303C]">Weight</span>
                      <div className="flex overflow-hidden rounded-2xl border border-[#DED6E1] bg-white">
                        <input
                          inputMode="decimal"
                          type="number"
                          min="0"
                          step="any"
                          value={profileDraft.weight}
                          onChange={(event) =>
                            setProfileDraft((current) => ({
                              ...current,
                              weight: event.target.value,
                            }))
                          }
                          className="w-full min-w-0 bg-transparent px-3 py-3 text-sm outline-none"
                          placeholder="Optional"
                        />
                        <select
                          aria-label="Weight unit"
                          value={profileDraft.weightUnit}
                          onChange={(event) =>
                            setProfileDraft((current) => ({
                              ...current,
                              weightUnit: event.target.value,
                            }))
                          }
                          className="max-w-[70px] border-l border-[#DED6E1] bg-white px-1 text-xs"
                        >
                          {Array.from(new Set([profileDraft.weightUnit, ...weightUnits]))
                            .filter(Boolean)
                            .map((unit) => (
                              <option key={unit} value={unit}>
                                {unit}
                              </option>
                            ))}
                        </select>
                      </div>
                    </label>
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#3A303C]">Body type</span>
                      {profileDraft.bodyType && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-[#5F3055]"
                          onClick={() =>
                            setProfileDraft((current) => ({ ...current, bodyType: '' }))
                          }
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {bodyTypes.length > 0 ? (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {bodyTypes.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={profileDraft.bodyType === option.bodyType}
                            onClick={() =>
                              setProfileDraft((current) => ({
                                ...current,
                                bodyType: option.bodyType,
                              }))
                            }
                            className={`flex min-w-[110px] flex-col items-center gap-2 rounded-2xl border p-2 text-xs text-[#3A303C] ${
                              profileDraft.bodyType === option.bodyType
                                ? 'border-[#5F3055] bg-[#F7F0F8]'
                                : 'border-[#DED6E1] bg-white'
                            }`}
                          >
                            {option.imageUrl && (
                              <img
                                src={option.imageUrl}
                                alt=""
                                className="h-16 w-12 object-contain"
                              />
                            )}
                            <span>{option.bodyType}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#8B7F8E]">
                        Select a gender to see body-type illustrations, or skip.
                      </p>
                    )}
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#3A303C]">Skin color</span>
                      {profileDraft.colorCode && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-[#5F3055]"
                          onClick={() =>
                            setProfileDraft((current) => ({ ...current, colorCode: '' }))
                          }
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex gap-3 overflow-x-auto py-2">
                      {skinColors.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          aria-label={`Skin tone ${color.id}`}
                          aria-pressed={profileDraft.colorCode === color.colorCode}
                          onClick={() =>
                            setProfileDraft((current) => ({
                              ...current,
                              colorCode: color.colorCode,
                            }))
                          }
                          className={`h-10 w-10 shrink-0 rounded-full border-2 ${
                            profileDraft.colorCode === color.colorCode
                              ? 'border-[#5F3055] ring-2 ring-[#5F3055] ring-offset-2'
                              : 'border-[#D9D4DC]'
                          }`}
                          style={{ backgroundColor: color.colorCode }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {profileSaveError && (
                  <div className="rounded-2xl bg-[#FFF3F5] px-4 py-3 text-xs font-semibold text-[#9A4353]">
                    {profileSaveError}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#ECE9F8] bg-white px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => void saveProfile()}
                className="w-full rounded-2xl bg-[#5F3055] py-3.5 text-sm font-extrabold text-white disabled:opacity-60"
              >
                {savingProfile ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </div>
        )}

        {/* Account shortcuts: visual placeholders only until commerce APIs are connected. */}
        <div className="px-5 pt-5 pb-2">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9B97A8] mb-3">
            Your Fiza
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setShowOrders(true)}
              className="rounded-2xl border border-[#ECE9F8] bg-[#FBFAFE] p-3 text-center transition hover:bg-[#F6F4FD]"
            >
              <FaBox className="mx-auto text-[#5B5FEC] mb-2" />
              <div className="text-xs font-semibold text-[#353146]">Orders</div>
              <div className="text-[10px] text-[#9B97A8] mt-1">Across businesses</div>
            </button>
            <button
              type="button"
              onClick={() => setShowAddresses(true)}
              className="rounded-2xl border border-[#ECE9F8] bg-[#FBFAFE] p-3 text-center transition hover:bg-[#F6F4FD]"
            >
              <FaMapMarkerAlt className="mx-auto text-[#5B5FEC] mb-2" />
              <div className="text-xs font-semibold text-[#353146]">Addresses</div>
              <div className="text-[10px] text-[#9B97A8] mt-1">Across businesses</div>
            </button>
            <div className="rounded-2xl border border-[#ECE9F8] bg-[#FBFAFE] p-3 text-center">
              <FaHeart className="mx-auto text-[#5B5FEC] mb-2" />
              <div className="text-xs font-semibold text-[#353146]">Favorites</div>
              <div className="text-[10px] text-[#9B97A8] mt-1">Saved items</div>
            </div>
          </div>
        </div>

        {/* Menu Options Row-by-Row */}
        <div className="flex flex-col w-full text-base text-[#25223A] font-medium">
          {/* Orders */}
          {/* <div
            onClick={() => setSelectedMenu('orders')}
            className={`w-full py-3 px-6 cursor-pointer flex items-center gap-3 ${
              selectedMenu === 'orders' ? 'bg-[#EFE1D5]' : 'hover:bg-[#F5EDE6]'
            }`}
          >
            <img src={parcel} alt="Orders" className="w-5 h-5 ml-6" />
            <span className="ml-3">Orders</span>
          </div> */}

          {/* Address */}
          {/* <div
            onClick={() => setSelectedMenu('address')}
            className={`w-full py-3 px-6 cursor-pointer flex items-center gap-3 ${
              selectedMenu === 'address' ? 'bg-[#EFE1D5]' : 'hover:bg-[#F5EDE6]'
            }`}
          >
            <img src={address} alt="Address" className="w-5 h-5 ml-6" />
            <span className="ml-3">Address</span>
          </div> */}

          {/* Payment */}
          {/* <div
            onClick={() => setSelectedMenu('payment')}
            className={`w-full py-3 px-6 cursor-pointer flex items-center gap-3 ${
              selectedMenu === 'payment' ? 'bg-[#EFE1D5]' : 'hover:bg-[#F5EDE6]'
            }`}
          >
            <img src={PaymentMethods} alt="Payment Methods" className="w-5 h-5 ml-6" />
            <span className="ml-3">Payment Methods</span>
          </div> */}
        </div>
      </div>

      {/* Footer */}
      <div className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t border-[#ECE9F8] bg-white p-4 pt-5 text-sm text-[#4C485A] md:static md:mt-2 md:rounded-b-[26px]">
        <div
          onClick={() => {
            const message = `Just designed my dream outfit with Fiza AI 👗✨ You can too — no sketching, no stress. Just describe and watch it come to life.

👉 Start now: https://fizaai.com/`;
            const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
            window.open(whatsappUrl, '_blank');
          }}
          className="flex items-center gap-3 cursor-pointer px-4 py-3 rounded-2xl whitespace-nowrap overflow-hidden text-ellipsis hover:bg-[#F8F7FC] transition"
        >
          <img src={fizzai} alt="Share Fiza AI" className="w-5 h-5 shrink-0" />
          <span className="truncate">Share Fiza AI and kill fast fashion</span>
        </div>

        <div
          onClick={() => setShowYouTubeModal(true)}
          className="flex items-center gap-3 cursor-pointer px-4 py-3 rounded-2xl whitespace-nowrap overflow-hidden text-ellipsis hover:bg-[#F8F7FC] transition"
        >
          <img src={vision} alt="Mission" className="w-5 h-5 shrink-0" />
          <span className="truncate">Our Mission - Ethical Fashion</span>
          <FaYoutube size={18} className="text-[#D94147] shrink-0" />
        </div>

        <a
          href="https://chat.whatsapp.com/LC7uH7BYVxTIAoAd2UekoP?mode=wwc"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 cursor-pointer px-4 py-3 rounded-2xl whitespace-nowrap overflow-hidden text-ellipsis hover:bg-[#F8F7FC] transition"
        >
          <img src={whatsapp} alt="Discord" className="w-5 h-5 shrink-0" />
          <span className="truncate">Join Fiza AI Community</span>
        </a>

        <div
          onClick={async () => {
            try {
              // docs/fiza-web-fcm-v1.md: revoke before clearing customer auth.
              await revokeFizaWebPushOnSignOut();
              // Sign out from Firebase Auth
              await signOut(auth);

              // Clear all localStorage data
              localStorage.clear();

              // Reload the page to reset the app state
              window.location.reload();
            } catch (error) {
              // eslint-disable-next-line no-console
              console.error('Error signing out:', error);

              // Even if Firebase signOut fails, clear localStorage and reload
              localStorage.clear();
              window.location.reload();
            }
          }}
          className="flex items-center gap-3 text-[#D94147] cursor-pointer px-4 py-3 rounded-2xl whitespace-nowrap overflow-hidden text-ellipsis hover:bg-[#FFF5F5] transition"
        >
          <FaSignOutAlt size={16} className="shrink-0" />
          <span className="truncate">Sign Out</span>
        </div>
      </div>

      <FizaOrdersPanel open={showOrders} onClose={() => setShowOrders(false)} />
      <FizaAddressesPanel open={showAddresses} onClose={() => setShowAddresses(false)} />

      {/* YouTube Modal */}
      {showYouTubeModal && (
        <div className="fixed w-screen h-[100vh] inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden relative shadow-2xl">
            <button
              onClick={() => setShowYouTubeModal(false)}
              className="absolute top-4 right-4 text-gray-600 hover:text-black z-10 bg-white rounded-full p-2 shadow-lg"
            >
              <FaTimes size={16} />
            </button>
            <div className="aspect-video w-full">
              <iframe
                src="https://www.youtube.com/embed/hjuaei8nNI4"
                title="Our Mission - Ethical Fashion"
                className="w-full h-full"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(UserProfile);
