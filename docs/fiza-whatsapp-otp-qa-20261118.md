# Fiza AI QA — WhatsApp-only signup (2026-11-18)

## Scope and impact
- Change only **Fiza AI's active customer signup/review-claim component** `src/pages/Fizaai/signup-flow.tsx`: `handleSendOTP` and `handleResendCode` call `api/v1/auth/user/generate_otp_via_whatsapp`, use 60-second cooldown and clearly mention WhatsApp in both popup variants.
- Keep `handleVerifyOTP`, current inline feedback, order tracking/review signup, JWT, account association, user identity, existing customers and FCM push unchanged. Avoid deleting legacy Firebase imports elsewhere: Firebase Cloud Messaging is independent of phone authentication.
- **Darzee Web is out of scope**. It retains WhatsApp and SMS options, and backend `generate_otp` remains enabled.
- The QA branch was created from `main` and fast-forwarded to **the newest Fiza AI QA deployment commit**, including the earned-coin wallet, `ddab49073b4744b31eb589df06b139e22c53e343` before editing. This avoids regressing unrelated OTP-transition fixes and current QA features.

## Database
No database schema changes or migrations.

## Function references and developer logs
`SignupFlow.handleSendOTP`, `SignupFlow.handleResendCode`, `SignupFlow.handleVerifyOTP`; backend `AuthOtpService.sendOtpViaWhatsapp` and `AuthOtpService.verifyOtp`. Console event `FIZA_SIGNUP_WHATSAPP_OTP_REQUEST_ACCEPTED` records event only, no phone, OTP or credentials. Existing verification diagnostic events preserved.

## Tests and validation
Static checks confirm both send/resend endpoints point exclusively to WhatsApp, and both UI variants mention WhatsApp. Browser QA must check India and international numbers, valid/invalid/expired code, 60-second resend, OTP verification, existing account, order/review claim, and no SMS API traffic.
**No real OTP was sent and user E2E tests are not yet run.** Vercel build/deployment results are recorded separately.

## Release
QA only: `https://qa.fizaai.com/`. Darzee Web remains unchanged. No fallback to SMS on WhatsApp failure; do not change backend SMS route for Darzee Web.
