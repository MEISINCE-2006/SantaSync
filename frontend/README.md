# SantaSync

React + TypeScript SPA for AWS Winter Hacks. Run from this directory with Node 24 and npm.

## Local development (PowerShell)

```powershell
npm ci
Copy-Item .env.example .env # only for a new checkout; fill in the Cognito values
npm run dev
```

Use the URL printed by Vite. Real Cognito is the default. For an isolated demo set VITE_USE_MOCK=true in .env and restart Vite. With VITE_USE_MOCK=true in development only, login with **demo@example.com / Winter123!**, or create a fictional account and use code **123456** for verification or reset. In mock mode only, no email is sent. Mock accounts and exchanges are per-tab memory fixtures; reloading resets everything except theme. Do not enter real credentials in mock mode. No cross-device sharing in this mode.

- Coffee club: configure pairs, simulate an impossible draw, then turn simulation off and draw. Reveal under My Assignment.
- Studio Christmas → Participants: review the pending withdrawal. Try a conflict before success. Removing the first fixture recipient also demonstrates a private change notification. Metrics are simulated, not computed by a matching engine.
- Family festivities: participant controls, gift tracking and withdrawal. Join with SNOW; try FULL, EXPIRED, TEAM or an invalid code.
- New groups start with just the organizer. Use seeded groups for multi-person demonstrations.

## Checks

```powershell
npm run lint
npm run build
npx playwright install chromium
npm test
```

Alternatively use installed Edge by setting $env:BROWSER_CHANNEL='msedge' before npm test. Run npm run test:cognito for the real Amplify client with intercepted Cognito responses. Tests use a dedicated dev server, in-memory data and intercepted HTTP failures, not AWS.

## Backend handoff

Set VITE_USE_MOCK=false, VITE_API_BASE_URL to the HTTPS API stage, VITE_AWS_REGION to ap-south-1 and VITE_COGNITO_USER_POOL_ID and VITE_COGNITO_CLIENT_ID to public Cognito identifiers. Restart Vite after changes. All VITE_ values are public. Never provide an app client secret or AWS keys. Configure a Cognito SPA client with email sign-in, verification by code, password recovery, readable email and readable/writable name. City and reminder settings are demo-only until a participant profile API is available. This flow expects sign-in without additional MFA challenges.

[API client](src/api.ts) and [DTOs](src/types.ts) define the proposed JSON contract; responses are unwrapped, not API Gateway envelopes. Send Cognito access tokens as Bearer tokens. Allow the hosted origin and Authorization/Content-Type via CORS. GET retries once for network/5xx errors. 401 ends the local session; 403 shows denial. No mutation retries. Enforce roles, capacity, registration dates, validated prices, pair constraints and concurrency server-side.

Confirm these extensions with the backend team before integration:

- GET /events/preview/{code}: public-to-invitee event summary only; POST /events/join accepts {code}. Return an organizer-only code on creation.
- PATCH /events/{id} accepts {description,instructions} from organizers. PATCH /events/{id}/registration accepts {closed:true}. POST restrictions accepts {giver,blocked,mutual,remove}. Participants use 'me' for the authenticated member in the current DTO. Redact withdrawal reasons for peers.
- POST draw closes registration atomically. POST dropout accepts {reason} for self or {memberId} for organizer approval/removal; return Recovery metrics for organizer, never affected pairs. Lambda must handle matching, purchased-gift conflicts, atomic recovery, and private change notifications.
- GET /notifications returns Notice[] (type labels in [Layout](src/Layout.tsx)); PATCH with {id} marks one, {} marks all. Deliver notices only to their owner.
- Return only the caller's outgoing gift status, group totals and authorized restrictions. GET/PUT wishlist is self-only; GET assignment/me returns only the current recipient and their wishlist on explicit reveal. Set Cache-Control: no-store on sensitive responses, avoid sensitive logs, and invalidate prior access immediately after reassignment. Never send all matches or all wishlists. Return safe error messages under message.

## Amplify Hosting

Connect feature/frontend, choose monorepo root frontend and set AMPLIFY_MONOREPO_APP_ROOT=frontend. Use Node 24 and the [build specification](amplify.yml) in the Amplify console (repository root is intentionally untouched). Configure production environment variables above. Build with npm run build, publish dist. Production strips mock mode even if the development flag is true. Import [SPA rules](rewrites.json) under Rewrites and redirects, after any API proxy rules. Verify a deep link, Cognito login and API authorization against staging before release.

