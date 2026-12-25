# Price Match Helper: agent guide

A phone-first web app: photograph or type a product, see cheaper Australian prices, and get it price matched at Chemist Warehouse. It is live and in real use, so treat `main` as production. `docs/SPEC.md` is the detailed spec.

## Commands

```bash
npm run dev:mock   # local app with canned data, no API calls or cost (PIN 1234)
npm run dev        # local app against the live API (needs .env, costs money)
npm test           # unit tests
```

Use the `verify` skill (`.claude/skills/verify/`) before every PR. It runs the tests and drives the app in a real browser.

## Layout

- `index.html`: the whole front end, plain HTML, CSS and JavaScript in one file
- `sw.js`: service worker that caches the app shell, never `/api`
- `api/`: Vercel functions `identify.js` and `compare.js`
- `lib/`: `policy.js` (match rules and price maths, no AI), `schemas.js`, `auth.js`, `anthropic.js`, `mock.js`
- `test/`: unit tests
- `tradie/`, `accountant/`: old demos, leave them alone

## Conventions

- Keep runtime dependencies to `@anthropic-ai/sdk` and `zod`. No build step.
- Price maths and match rules live in `lib/policy.js`, never in a prompt.
- Every `/api` route checks the PIN. Never log or commit the PIN or the API key.
- It has to work one-handed on a 320px wide phone.

## Verification and scope

- While working, run the tests for what you changed. Run everything once at the end, not after every edit.
- Don't benchmark, compare old and new, or re-run passing tests unless asked. For a hard-to-reproduce bug or a risky migration, check as much as you need to.
- Do what was asked. If you notice other work worth doing, list it at the end and leave it alone.
- Before you start, say in 1 or 2 sentences what you plan to do. Give a short update when you start a major stage, change plan, or launch something slow.
- All work lands by PR. Never push to `main`.
