# Local Development (Termux)

## Fiza isolated branch

```bash
cd ~/fiza-ai
git status --short
git fetch origin
git switch feature/fiza-commerce-evolved-ui
git pull --ff-only origin feature/fiza-commerce-evolved-ui
npm install
BROWSER=none npm run start-dev
```

Open the Local URL printed by React, usually http://localhost:3000 or the next free port.

## Safety

Before switching branches, `git status --short` must be reviewed so local uncommitted work is not overwritten.

This branch does not require deploying AWS, backend, Vercel, shankh, main, or production.

Do not paste bearer tokens, Authorization headers, OTPs, or .env secrets into chat or commits.

## What may fail locally

Direct browser calls to protected Darzee staging commerce endpoints can fail because customer/Fiza browser authorization is not the same as merchant authorization. That failure is expected until the server-side commerce gateway exists.

The localhost Storefront proxy is an isolated staging adapter and should not be treated as production infrastructure.
