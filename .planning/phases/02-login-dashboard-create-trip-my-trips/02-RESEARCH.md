# Phase 02 - Research: Login, Dashboard, Create Trip, My Trips

**Generated:** 2026-05-10
**Status:** Ready for planning

## Research Question

What do we need to know to plan Phase 2 well?

Phase 2 is the first real traveler loop. It must turn the Phase 1 foundation into a database-backed authenticated app: sign up, log in, persist a session across refresh, log out, show a user-specific dashboard, create trips, and manage only owned trips.

## Relevant Existing Foundation

| Area | Current State | Planning Impact |
|---|---|---|
| Frontend | Vite React app with `AppShell`, `PageScaffold`, `SurfaceCard`, route inventory, and Traveloop tokens | Replace the foundation probe screen with route-aware Phase 2 pages while preserving the shell primitives and token system. |
| API | Express app with module routers, Zod body validation, structured success/error helpers, and placeholders for auth/users/trips/destinations | Replace auth/trips/destinations placeholders with real Phase 2 endpoints; keep response shapes `{ data: ... }` and `{ error: ... }`. |
| Database | Prisma/PostgreSQL schema includes `User`, `UserProfile`, `Trip`, `City`, `Expense`, and ownership indexes | Auth and owned trip list can use existing relations; trip creation needs a small schema compatibility addition for destination/place and description/summary. |
| Seed data | Demo user has placeholder `passwordHash: "phase-2-will-hash-passwords"` and a realistic seeded trip | Execution must replace seed placeholder with a real hash compatible with the Phase 2 password verifier. |
| Visual sources | Phase 2 has `02-CONTEXT.md` and approved `02-UI-SPEC.md` | Plans must require the exact supplied page images and UI-SPEC contract in `read_first` for frontend tasks. |

## Recommended Implementation Architecture

### Authentication

Use email/password only, backed by Node's built-in `crypto.scrypt` password hashing and httpOnly cookie sessions.

Recommended files:

- `apps/api/src/modules/auth/password.ts`
- `apps/api/src/modules/auth/session.ts`
- `apps/api/src/middleware/auth.ts`
- `apps/api/src/modules/auth/auth.routes.ts`
- `apps/api/src/modules/users/users.routes.ts`
- `apps/api/src/config/env.ts`
- `prisma/seed.ts`

Session strategy:

- Add `SESSION_SECRET` to env validation and `.env.example`.
- Issue a signed, base64url JSON session token in cookie `traveloop_session`.
- Payload should include `userId`, `email`, `displayName`, and `exp`.
- Default duration: 7 days.
- Remember-me duration: 30 days.
- Cookie flags: `httpOnly: true`, `sameSite: "lax"`, `secure: env.NODE_ENV === "production"`, `path: "/"`, `maxAge`.
- CORS must use `credentials: true`.
- Frontend fetch helper must use `credentials: "include"`.

Password strategy:

- Store hashes as `scrypt$<salt>$<hash>`.
- Sign-up validates password length and confirmation client-side/server-side.
- Login verifies with timing-safe comparison.
- Seed script must hash the demo password, for example `traveloop-demo-2026`, rather than using a placeholder string.

Endpoint contracts:

| Method | Path | Auth | Behavior |
|---|---|---|---|
| `POST` | `/api/auth/register` | public | Creates user/profile, sets cookie, returns safe user object. |
| `POST` | `/api/auth/login` | public | Verifies email/password, sets cookie, returns safe user object. |
| `GET` | `/api/auth/me` | cookie | Returns current safe user or `401 AUTH_REQUIRED`. |
| `POST` | `/api/auth/logout` | cookie optional | Clears cookie and returns `{ data: { ok: true } }`. |
| `GET` | `/api/users/me` | required | Returns current user and profile metadata. |

Safe user object should omit `passwordHash` and include only `id`, `email`, `displayName`, `profile`, `createdAt`.

### Trip And Dashboard APIs

Phase 2 should introduce a small trip service/repository layer instead of putting all Prisma calls directly in route handlers. This keeps ownership checks reusable for view/edit/delete.

Recommended files:

- `apps/api/src/modules/trips/trip.schemas.ts`
- `apps/api/src/modules/trips/trip.service.ts`
- `apps/api/src/modules/trips/trips.routes.ts`
- `apps/api/src/modules/destinations/destinations.routes.ts`
- `packages/shared/src/index.ts`
- `prisma/schema.prisma`
- `prisma/migrations/*/migration.sql`
- `prisma/seed.ts`

Schema compatibility addition:

- Add `destinationName String?` to `Trip`.
- Add `summary String?` to `Trip`.
- Keep `travelStyle` and `travelers` out of persisted Phase 2 trip data.
- Create a Prisma migration and run the schema push/migration before verification.

Endpoint contracts:

| Method | Path | Auth | Behavior |
|---|---|---|---|
| `GET` | `/api/trips` | required | Lists only trips where `ownerId = req.user.id`, with optional `status`, `q`, `sort`. |
| `POST` | `/api/trips` | required | Creates a trip for current user from validated name, destinationName, dates, summary, budgetAmount, coverImage. |
| `GET` | `/api/trips/:tripId` | required | Returns one owned trip or `404 NOT_FOUND` without leaking other users' trip existence. |
| `PATCH` | `/api/trips/:tripId` | required | Updates only an owned trip. |
| `DELETE` | `/api/trips/:tripId` | required | Deletes only an owned trip after ownership check. |
| `GET` | `/api/trips/dashboard` | required | Returns recent owned trips, budget summary placeholders from `budgetAmount`/expenses, and recommended cities. |
| `GET` | `/api/destinations/recommended` | required | Returns seeded cities ordered by `popularityScore desc`. |

Ownership rule:

- Every trip-specific query must include both `id` and `ownerId`.
- Unauthorized access to another user's trip should return `404 NOT_FOUND` or `403 FORBIDDEN`; use one consistent behavior. `404` is safer against metadata leakage.

Dashboard data:

- Recent trips: `Trip.findMany({ where: { ownerId }, orderBy: { updatedAt: "desc" }, take: 4 })`.
- Recommended destinations: `City.findMany({ orderBy: [{ popularityScore: "desc" }, { name: "asc" }], take: 6 })`.
- Budget placeholders: use persisted `budgetAmount` and `_sum.amount` from existing `Expense` rows; do not build Phase 4 expense editing.

### Frontend Architecture

Phase 2 can use simple React state and browser history routing; no router package is currently installed. If execution wants nested route ergonomics, adding `react-router-dom` is acceptable, but not required. The lowest-risk approach is a lightweight pathname switch in `App.tsx`.

Recommended files:

- `apps/web/src/App.tsx`
- `apps/web/src/api/client.ts`
- `apps/web/src/auth/AuthContext.tsx`
- `apps/web/src/pages/LoginPage.tsx`
- `apps/web/src/pages/RegisterPage.tsx`
- `apps/web/src/pages/DashboardPage.tsx`
- `apps/web/src/pages/CreateTripPage.tsx`
- `apps/web/src/pages/MyTripsPage.tsx`
- `apps/web/src/styles/phase2.css`

Frontend contracts:

- All API calls use `credentials: "include"`.
- `/dashboard`, `/trips/new`, and `/trips` require authenticated user state.
- Unauthenticated private routes redirect or render the login screen.
- Login/register pages must not show working Google/OAuth.
- Forms should expose inline validation messages and server errors.
- My Trips must keep loading, empty, error, and populated states in the same layout footprint.
- Delete action requires confirmation text and calls `DELETE /api/trips/:tripId`.

### Visual Implementation Notes

Use the approved UI-SPEC and supplied images:

- Login: split auth/photo composition from `01-login-signup.png`, without OAuth.
- Registration: split image/form composition from `02-registration.png`.
- Dashboard: hero/search/recommendations/recent trips from `03-Main-Landing-Page.png`.
- Create Trip: top band/form/suggestion cards from `04-Create-a-new-Trip.png`, action label `Create trip`.
- My Trips: toolbar and grouped cards from `06-User-Trip-Listing.png`.

Because there are no production image assets yet, execution may use CSS image treatments from seeded `coverImage`/`City.imageUrl` metadata and local gradients only as loading/fallback surfaces. UI should still be image-rich enough to match the supplied visual direction.

## Validation Architecture

Automated checks should sample every risk boundary:

| Risk | Validation |
|---|---|
| Password plaintext storage | `rg -n "phase-2-will-hash-passwords|passwordHash: \"[^s]" prisma apps` should not find a placeholder seed hash; route responses must omit `passwordHash`. |
| Session persistence | Build/typecheck plus manual browser check: login, refresh `/dashboard`, still authenticated. |
| Cookie credentials | `apps/api/src/app.ts` contains `credentials: true`; frontend API client contains `credentials: "include"`. |
| Auth gate | Unauthenticated `GET /api/auth/me` returns `401`; private trip APIs require auth. |
| Ownership | Trip service queries contain `ownerId`; view/edit/delete of a non-owned trip cannot succeed. |
| Trip persistence | Creating a trip writes `name`, `destinationName`, `startDate`, `endDate`, `summary`, optional `budgetAmount`, and `coverImage`. |
| Visual fidelity | Playwright/manual screenshot comparison for five Phase 2 routes against supplied visual images. |
| Regression | `npm run build`, `npm run db:validate`, and Prisma migration command pass. |

## Threat Model Inputs For Planning

| Threat ID | Category | Component | Risk | Required Mitigation |
|---|---|---|---|---|
| T-02-01 | Spoofing | Auth session cookie | Forged cookie grants access as another user | HMAC-sign session payload with `SESSION_SECRET`, enforce expiry, clear malformed cookies. |
| T-02-02 | Information Disclosure | Auth/user responses | Password hashes leak to browser | Return safe user DTO only; never serialize `passwordHash`. |
| T-02-03 | Tampering | Trip APIs | User edits/deletes another user's trip by guessing id | Require auth and query/update/delete with both `id` and `ownerId`. |
| T-02-04 | Repudiation | Trip deletion | Accidental destructive action loses demo data | UI confirmation and API structured response; no silent deletes. |
| T-02-05 | Elevation of Privilege | Register/login validation | Weak validation creates malformed users or bypasses checks | Zod schemas for register/login/trip create/update; normalize email lowercase. |
| T-02-06 | Information Disclosure | Public/browser state | Session token exposed to JS | Use httpOnly cookie, not localStorage/sessionStorage tokens. |

## Planning Recommendations

1. Start with auth foundations and safe session middleware so every private API/UI task has a real gate.
2. Add the schema compatibility migration for `Trip.destinationName` and `Trip.summary` before trip forms depend on those fields.
3. Implement trip/dashboard APIs before the frontend pages so UI work can bind to real response shapes.
4. Build auth state and route switching before page visuals; otherwise private pages will be hard to verify.
5. Finish with the five supplied page contracts, ownership actions, and end-to-end manual verification.

## Out Of Scope For Phase 2

- OAuth/social login.
- AI itinerary generation.
- Itinerary stops/activity assignment.
- Expense editing and full budget calculations.
- Packing checklist.
- Public share links.
- Profile/settings page.
- Admin analytics.

## RESEARCH COMPLETE
