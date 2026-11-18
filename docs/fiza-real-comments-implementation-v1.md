# Real comments and timestamped threads
Replaces hardcoded/local demo comments with persisted public comments. No dummy checkbox, sample data, or fake postId. Real author metadata and viewer ownership come from the staged backend PR #452. All comments, replies, and edits display the server-saved ISO timestamp with its timezone (date, hour, minute, timezone); edited marker when applicable. Anonymous reads work, writing requires normal Fiza sign-in. Edit/Delete shown only when backend indicates ownership, and existing 409 no-delete-with-replies restriction is preserved. No production deployment, media changes or auth weakening.
## QA
1. Backend #452 must be deployed to staging before real name/edit/timestamp validation.
2. Read as signed out, comment/reply as account A, read as account B.
3. Confirm real names, timestamps, edited marker, and edits/deletes owner-only. Verify refresh retains replies; sample checkbox entirely absent.
4. TypeScript and focused Jest, stage smoke, actual Postman/browser API responses before merge.
