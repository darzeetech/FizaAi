# Collective comments UI — current Fiza

Adds a comments sheet to the existing Collective Shop published-post card and item-detail social actions. The sheet reads `GET /public/collective/posts/{postId}/comments` anonymously; signed-in writes use `POST /api/collective/posts/{postId}/comments` and existing Fiza auth-token storage. It uses the permanent feed post ID, not the catalog item ID or review ID.

On localhost only, a labeled **Local sample comments** checkbox renders read-only samples, never persisted or counted as real comments. On a non-deployed backend, real comments display an error rather than invented data. Preview catalog items without a permanent published post ID keep comments disabled.

## Impact
No checkout, existing cart, item customization, image generation or payment changes. The frontend is stacked on the public-rating branch, which is itself based on the latest Fiza review branch. No database migration in this frontend PR.

## QA
- [ ] `npm.cmd run build-dev` from current branch on Windows
- [ ] Check real Shop posts show Comments beside Like/Favorite/Share; open and close on desktop/mobile
- [ ] Check signed-out anonymous comment loading; write requires authenticated user
- [ ] Check local sample checkbox only on localhost, clearly labeled
- [ ] Test real post / reply and pagination after backend PR #439 is approved and deployed
- [ ] Test previews without published post IDs have disabled comments
- [ ] Check error state and sheet doesn't interfere with item-detail or cart
- [ ] Verify backend schema migration and HTTP security before real submission

**Limit:** Comment display and create/reply composer wired; edit/delete author controls are not yet wired in the frontend because public comment DTO currently omits owner state. Add a customer-safe `canEdit` field rather than expose private user IDs. Backend has edit/delete routes. No integration test yet.

## October 16 desktop Shop/Collective UX follow-up

- Shop now renders a responsive compact catalog grid (2 columns by default, 3 at large and 4 at extra-large viewports), with image, price, merchant, review summary and social actions. This replaces the oversized full-width image presentation **in the Shop catalog component only**; other social feed card proportions remain unchanged.
- `CollectiveCard` now includes Comments actions for AI, Brought to Life and portfolio posts. These use the actual `item.id` feed post ID, rather than catalog identity.
- Unpublished localhost merchant catalog previews can open an explicitly labeled **read-only** sample sheet; a fake post ID is never sent to the backend.
- **Not yet compiled or browser tested** after these follow-up commits. Run `npx.cmd tsc --noEmit --pretty false`; for local CRA compile use `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`. The existing repository-wide ESLint/Prettier backlog must be resolved separately before regular CI/build merge.
- QA includes Shop desktop/mobile card sizes, image cropping, AI and portfolio Comments buttons, comment sheet stacking above the post detail overlay, previews without IDs, and confirming published post IDs are passed unchanged.
