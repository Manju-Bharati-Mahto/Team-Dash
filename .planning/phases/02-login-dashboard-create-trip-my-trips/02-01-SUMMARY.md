---
phase: 02-login-dashboard-create-trip-my-trips
plan: 02-01
subsystem: auth
tags: [express, zod, prisma, scrypt, hmac, cookies]

requires:
  - phase: 01-foundation-database
    provides: Express API conventions, Prisma schema, seed data, and structured responses
provides:
  - Secure email/password registration and login routes
  - Signed httpOnly cookie session helpers and auth middleware
  - Login-compatible seeded demo user password hash
affects: [phase-02-trip-apis, phase-02-frontend-auth, security, seed-data]

tech-stack:
  added: []
  patterns:
    - Node crypto scrypt password hashes stored as scrypt$<salt>$<hash>
    - HMAC SHA-256 signed httpOnly cookie sessions named traveloop_session
    - Express requireAuth/optionalAuth middleware attaching req.user

key-files:
  created:
    - apps/api/src/modules/auth/password.ts
    - apps/api/src/modules/auth/session.ts
    - apps/api/src/middleware/auth.ts
  modified:
    - .env.example
    - apps/api/src/config/env.ts
    - apps/api/src/app.ts
    - apps/api/src/middleware/error.ts
    - apps/api/src/modules/auth/auth.routes.ts
    - apps/api/src/modules/users/users.routes.ts
    - prisma/seed.ts

key-decisions:
  - "Use built-in Node crypto for scrypt password hashing and HMAC session signing rather than adding auth dependencies."
  - "Return only safe user/profile DTOs from auth and user endpoints, keeping passwordHash server-side."

patterns-established:
  - "Auth route pattern: validateBody + asyncRoute + prisma + success/apiError."
  - "Session pattern: signed expiring payload in httpOnly cookie, never browser storage."

requirements-completed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05]

duration: 6min
completed: 2026-05-10
---

# Phase 02 Plan 01: Auth Foundations Summary

**Email/password auth with scrypt hashes, HMAC-signed httpOnly cookies, reusable auth middleware, and a login-ready demo account**

## Performance

- **Duration:** 6min
- **Started:** 2026-05-10T11:13:51Z
- **Completed:** 2026-05-10T11:19:53Z
- **Tasks:** 4
- **Files modified:** 11

## Accomplishments

- Added `SESSION_SECRET`, credentialed CORS, and API error code mappings for auth flows.
- Implemented scrypt password hashing/verification and signed `traveloop_session` cookie helpers.
- Replaced auth/users placeholders with register, login, me, logout, and protected users/me endpoints.
- Replaced the seeded demo password placeholder with a real hash generated from `traveloop-demo-2026`.

## Task Commits

1. **Task 1: Add session environment, CORS credentials, and safe API error codes** - `944b4f4` (chore)
2. **Task 2: Implement password hashing and signed session helpers** - `02f826f` (feat)
3. **Task 3: Add auth middleware and real auth/user routes** - `639d696` (feat)
4. **Task 4: Replace demo seed password placeholder with real hash** - `0c8dd40` (fix)

## Files Created/Modified

- `.env.example` - Adds the local development `SESSION_SECRET`.
- `apps/api/src/config/env.ts` - Requires `SESSION_SECRET` with a 32-character minimum.
- `apps/api/src/app.ts` - Enables credentialed CORS for cookie requests from the Vite origin.
- `apps/api/src/middleware/error.ts` - Maps validation, auth, forbidden, not found, conflict, and not implemented errors to HTTP statuses.
- `apps/api/src/modules/auth/password.ts` - Adds scrypt hash and timing-safe verification helpers.
- `apps/api/src/modules/auth/session.ts` - Adds signed session token creation/verification and cookie set/clear helpers.
- `apps/api/src/middleware/auth.ts` - Adds cookie parsing, session verification, user lookup, and `requireAuth`/`optionalAuth`.
- `apps/api/src/modules/auth/auth.routes.ts` - Implements register, login, me, and logout routes with safe user responses.
- `apps/api/src/modules/users/users.routes.ts` - Implements protected `GET /me` with the safe user/profile shape.
- `prisma/seed.ts` - Hashes the demo account password with the production password helper.

## Decisions Made

- Used Node built-ins (`crypto.scrypt`, `createHmac`, `timingSafeEqual`) to keep the hackathon auth stack lean and dependency-light.
- Kept the session token in an httpOnly cookie with `sameSite: "lax"` and production-only `secure` cookies to support local Vite development.
- Used generic invalid-credentials errors for login failures to avoid account enumeration.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed session payload typing in auth routes**
- **Found during:** Task 3 (Add auth middleware and real auth/user routes)
- **Issue:** The route passed Prisma user records with `id` directly to `setSessionCookie`, but session payloads require `userId`.
- **Fix:** Added a small `toSessionUser` mapper so cookie payloads consistently use `{ userId, email, displayName }`.
- **Files modified:** `apps/api/src/modules/auth/auth.routes.ts`
- **Verification:** `npm run build` passed after the fix.
- **Committed in:** `639d696`

---

**Total deviations:** 1 auto-fixed (Rule 1)
**Impact on plan:** The fix was required for correct session creation and did not expand scope.

## Issues Encountered

- Task 3 initially failed TypeScript compilation due to the session payload mismatch above; it was fixed before commit.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None.

## Authentication Gates

None.

## Verification

- `npm run build` - PASS
- `rg -n "phase-2-will-hash-passwords" prisma apps` - PASS, no matches
- `rg -n "localStorage|sessionStorage" apps/api/src apps/web/src` - PASS, no matches
- `rg -n "credentials: true|httpOnly: true|traveloop_session|scrypt\\$" apps/api/src prisma` - PASS

## Next Phase Readiness

Plan 02-02 can build trip/dashboard APIs on top of `requireAuth`, `req.user`, and the safe auth/user response shape. The frontend auth plans can use cookie-backed credentialed requests without adding browser token storage.

## Self-Check: PASSED

- Verified summary file exists.
- Verified created auth helper and middleware files exist.
- Verified task commits `944b4f4`, `02f826f`, `639d696`, and `0c8dd40` exist in git history.

---
*Phase: 02-login-dashboard-create-trip-my-trips*
*Completed: 2026-05-10*
