# ד״ר בר מצווה — Hebrew RTL academy, planner, catalog and checkout

Next.js 16 (App Router) + Convex (sole database) + Convex Auth (email/password). Exact versions: `package.json` / `package-lock.json`.

## Run locally
```
npm install
npx convex dev                      # terminal 1 (first run: pick local/anonymous or login)
node scripts/setup-local-env.mjs    # once: JWT keys, sandbox payment mode, webhook secret (stored in Convex only)
npx convex run seed:run             # idempotent seed (catalog, course outline, sandbox capacity, settings)
npm run dev                         # terminal 2 -> http://localhost:3000
```
With the anonymous local deployment prefix commands with `CONVEX_AGENT_MODE=anonymous`.

## Verify
`npm run typecheck` · `npm test` (33 Convex tests: pricing fixtures, isolation, admin, webhook idempotency, late payment, concurrency) · `npm run test:e2e` (real auth + signed webhook against a running deployment) · `npm run build`.

## Admin area
`/admin` is separate from family accounts: it opens with the admin password only (no email, no user account). Set the password on the Convex deployment, never in the repo: `npx convex env set ADMIN_PASSWORD '<password>'` (add `--prod` for production). Sessions last 12 hours; 8 wrong attempts lock the login for 15 minutes.

## Payments
Only a clearly-labelled **sandbox** provider exists (`/checkout/sandbox/...`, banner on every page). It posts an HMAC-signed webhook through the same verification path a real provider would use. Live mode stays closed (`CHECKOUT_DISABLED`) until settings/policy/provider are approved; the real provider API is not guessed (`PROVIDER_UNAVAILABLE`).

## Video assets
This public source snapshot excludes MP4 files. Restore the original files under `public/assets/{course,films,hero,revisions,videos}` before deploying. The course player expects lesson-01.mp4 through lesson-25.mp4 under `public/assets/course/`.
