# Fiza AI — OTP signup completion and notification cleanup (QA v1)

## Impact analysis
- Scope: Fiza AI's existing phone signup and OTP screen (normal Studio and embedded tracking-review).
- A successful six-digit OTP response containing an auth token now closes the normal signup overlay immediately. The optional `auth/user/login` profile lookup resolves afterward, so its latency or failure cannot trap the modal on “Verifying”.
- **Auth lifecycle correction:** `FizaApp` no longer keys the entire `MarketplaceInboxProvider` (and child `FizaAI`) to the cart owner; switching from anonymous to verified user must not remount the active signup/Studio screen. The inbox provider already resets entries, polling and owner-scoped requests on an owner change. Its context now synchronously hides previous-owner entries during the transition. The Fiza AI shell is preserved for anonymous-to-verified login, but reset when leaving an existing verified account to prevent cross-account draft exposure. `aifiza` also responds to the verified-auth event by dismissing the popup and refreshing coin balance in-place.
- Cached user preferences are used only when their saved phone matches the newly verified phone. A late profile response cannot overwrite a different token, and profile hydration only advances step 1 to step 2.
- Fiza signup success/error/resend toasts are removed. Required failures remain inline with accessible `role="alert"`; resend confirmation uses inline `role="status"`. Button loading state replaces the blocking Loader overlay.
- The shared API wrapper accepts an optional `postRequest` `silent` option (backward compatible), used only for these OTP/auth endpoints. `auth/user/login` is recognized as an auth endpoint and cannot trigger token-refresh/logout redirects on a 401/403.
- No changes to payment, checkout, Darzee Web, Fiza coins, business directory, or merchant visibility.

## Developer functions and logs
- `signup-flow.handleVerifyOTP`: sets tokens on verified OTP, starts the optional profile lookup, and delegates non-blocking dismissal.
- `signupOtpCompletion.finishVerifiedOtpSignup`: dismisses signup, signals auth change, and hydrates a matching profile asynchronously. Logs `FIZA_SIGNUP_OTP_COMPLETED`, `FIZA_SIGNUP_PROFILE_READY`, `FIZA_SIGNUP_PROFILE_UNAVAILABLE`, or `FIZA_SIGNUP_PROFILE_LOOKUP_UNAVAILABLE` with no phone or token data.
- `signupOtpCompletion.matchingCachedFizaProfile`: rejects cached user profiles from other phone numbers.
- `aifiza` listens for `fiza:profile-refreshed` to hydrate optional user preferences without requiring a reload, and for `fiza:auth-changed` to close the authentication modal without remounting. Diagnostic event `FIZA_SIGNUP_AUTH_SHELL_UPDATED` logs no customer data.
- `FizaApp` preserves the mounted Fiza AI screen on initial OTP login and resets private screens only when leaving an already verified account. The notification provider synchronously hides previous-account rows and resets account-scoped polling/data on owner change.
- `apiRequest.postRequest`: supports optional `{ silent: true, signal }`, preserving existing callers and normal API error handling elsewhere.
- `signup-flow.handleVerifyOTP`: tracks the primary OTP verification request separately from the optional profile lookup; shows a slow-request status and enforces a 30-second client timeout.

## Validation
- New Jest tests cover immediate close with a pending profile lookup, profile hydration, stale cached accounts, late cross-account responses, optional profile failures, and Studio progression safety.
- Added FizaApp lifecycle regression testing: anonymous-to-verified transitions retain the mounted screen and its in-progress draft, while verified-to-another-account transitions deliberately reset the private screen and update the inbox owner.
- Isolated Darzee Vercel validation passed: TypeScript, 7 focused Jest suites (35/35 tests), and CRA production build.
- Manual QA on `qa.fizaai.com`: signup snackbars are gone, but the verification modal still displayed `Verifying…`, while a page refresh restored the signed-in session. This indicates auth persisted but UI transition did not complete; the keyed inbox provider was found to remount `FizaAI` on account-owner change. The corrected lifecycle now preserves the shell, and the OTP timeout/waiting feedback remains as a separate resilience safeguard. Browser OTP sign-in regression test remains pending.
- No live OTP requests or messages are triggered by test code.

## Database / schema impact
- None. No migrations, backend schema, endpoints, or stored payment information changed.

## Rollout
- Backend staging currently uses `https://backend.stage.darzeeapp.com`; no endpoint or database changes are included in this frontend follow-up.
- Frontend feature branch created from `main` and integrated with the current QA source tree as a separately reviewable change.
- QA only until user verifies signup/OTP. Do not merge to production without explicit approval.
