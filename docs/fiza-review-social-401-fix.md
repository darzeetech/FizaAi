# Verified review social 401 repair (staging review)

Observed browser HTTP 401 `Invalid token` on `/public/collective/reviews/2/comments` and `/public/collective/reviews/2/engagement`.

Fiza persists JSON-stringified tokens using `setValueInLocalStorage`. Review social components mistakenly sent raw localStorage strings as Bearer tokens (including quotation marks). The existing JWT filter rejected them before public route authorization.

Fix: social components now decode using the existing `getValueFromLocalStorage` helper; public GET first uses valid decoded auth for viewer ownership then retries ONCE without Authorization only on 401. Authenticated POST/PUT/DELETE and Favorites still require login and never have anonymous fallback. No backend auth changes. Informative errors replace the generic "not available on this backend" message. No S3, media, payments, DB, production, or order changes.

QA: run targeted auth and review engagement Jest tests + TypeScript + frontend compile. In the browser, verify GET comment and engagement return 200 (one anonymous retry only with bad token), then verify valid logged-in actions, author ownership, Favorites and public sharing. If public GET returns 500, investigate server schema/runtime separately rather than blaming auth.
