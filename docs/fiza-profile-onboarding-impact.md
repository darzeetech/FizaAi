# Fiza AI — unified profile and optional onboarding

## Summary and user impact

- Successful OTP verification now opens Explore without requiring completed appearance preferences.
- Existing Edit Profile is the single editable profile surface for new and existing Fiza AI users. It retains the current purple/rounded mobile layout and includes optional height, weight, body type and skin tone selectors.
- Only a nonblank first name is required; last name, gender, age, profile image and appearance details are optional. The legacy step-one validator is relaxed as defense-in-depth, but signed-in users no longer see that old form through Explore.
- The frontend derives the phone from its backend-issued authentication JWT instead of transient React state or stale cached profile. This is a **UI convenience only**: the backend remains authoritative and must verify the token, phone ownership and customer identity on every mutation.
- Existing saved Fiza profiles use `PUT /auth/user/update`; new profiles use `POST /auth/user/register`. Successful saves hydrate local state from the server response and broadcast `fiza:profile-refreshed`. Errors preserve the form.

## Risks and backend dependencies

The staging API has returned `User is not registered` for new-user registration. The backend `FizaUserService.registerUser` first searches for a profile by telephone, but `updateUser` then looks up by authenticated `User`. When a phone is linked to another historical user, this returns an error. The frontend cannot safely fix that association. Do not automatically transfer a former user profile or orders simply because a phone number matches; verify historical account ownership and deletion semantics before backend repair.

The backend `UserPreference` stores numeric height/weight as primitive `double`; omitted values are sent as zero. Existing `updateUser` ignores numeric values that are not positive, so clearing a previously stored height/weight requires a separately reviewed backend contract change.

## Database and API impact

**No database schema or direct data modifications in this frontend feature.** No new endpoint. If backend persistence or schema is changed later, document affected tables (`users`, `fiza_customers`, `user_preference`), migrations, reversibility, and QA evidence before merging.

## Code/function reference and diagnostic logs

- `src/pages/Fizaai/aifiza.tsx`: mounted-auth and OTP reconciliation, legacy `isAboutYouSectionValid` and `handleRegisterUser`.
- `src/pages/Fizaai/signupOtpCompletion.ts`: `finishVerifiedOtpSignup` avoids profile completion gating.
- `src/pages/Fizaai/userProfile.tsx`: `openProfileEditor` and `saveProfile` reuse the Edit Profile UI for both existing/new accounts. Logs only the error **type** in `FIZA_PROFILE_SAVE_FAILED`.
- `src/pages/Fizaai/verifiedFizaIdentity.ts`: `getVerifiedFizaPhone` and `isSameFizaPhone` avoid stale cached identity; no phone, token or profile is logged.
- `FIZA_PROFILE_REFERENCE_OPTIONS_UNAVAILABLE` logs optional master-data lookup failures without exposing private profile data.

## Tests/results

- Updated `signupOtpCompletion.test.ts` for optional onboarding and failed profile lookup.
- Added `verifiedFizaIdentity.test.ts` for phone recovery across reload and stale-identity mismatch.
- Source-code inspection and GitHub compare confirm changes limited to Fiza profile logic.
- **Preview build passed** on Darzee Vercel project `fizaai-fcm-qa` at commit `0e2f89ca40cdce987615e5a13d9dfccf52a9d501`: `npm run build` completed, deployment READY, preview URL https://fizaai-fcm-mn947zq7v-darzees-projects.vercel.app . Initial preview build failed TypeScript on a nullable profile response; the type was fixed and the repeat build succeeded.
- GitHub Actions `Fiza Web FCM integration validation` on the earlier PR commit marked failure with no runner steps/logs reported. That check is **not evidence of a failing Jest test**.
- **Jest unit tests, Maven backend tests, and authenticated browser QA have not been run**. The preview URL is not the live `qa.fizaai.com` alias, and no staging backend deployment or database repair has occurred.

### Required staging acceptance tests

1. New India number: OTP → Explore, no forced old form; Profile → Edit → save with first name only; refresh displays persisted name.
2. New US number including a possibly deleted profile: investigate backend conflict safely, ensure no historical private data is inherited, then verify save.
3. Existing Fiza profile: Explore works; edit gender, age and appearance; unchanged properties are preserved.
4. Switch accounts in same browser: cached details from previous phone never appear; a late lookup cannot overwrite a new login.
5. Verify optional body type, skin color, height/weight unit choices and profile image on mobile and desktop.
6. Browser network traces: observe correct `auth/user/register` for new accounts and `auth/user/update` for existing; no duplicate saves.
7. Backend QA: validate no regression to Darzee or Storefront customer identity, order linkage or account deletion behavior.

## Branch relationship

The feature branch was created from frontend `main`, then the newer `staging/fizaai-qa` line was merged into it to preserve 142 QA commits, including OTP reconciliation. Review the PR **against `staging/fizaai-qa`**, where only the Fiza-specific changes appear. This must not be merged directly into `main` without a separate branch-policy review.
