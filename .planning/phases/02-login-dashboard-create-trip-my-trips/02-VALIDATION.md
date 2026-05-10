---
phase: 02
slug: login-dashboard-create-trip-my-trips
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-05-10
---

# Phase 02 - Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | TypeScript build, Prisma validation, targeted API/browser manual checks |
| **Config file** | `package.json`, `apps/api/package.json`, `apps/web/package.json`, `prisma/schema.prisma` |
| **Quick run command** | `npm run build` |
| **Full suite command** | `npm run build && npm run db:validate` |
| **Estimated runtime** | ~90 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run build`.
- **After every plan wave:** Run `npm run build && npm run db:validate`.
- **After schema changes:** Run `npx prisma migrate dev --name phase_02_trip_details` or the exact migration command in the plan, then `npm run db:validate`.
- **Before `$gsd-verify-work`:** Full suite plus manual auth/trip browser flow must be green.
- **Max feedback latency:** 120 seconds.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | AUTH-01..AUTH-05 | T-02-01/T-02-02/T-02-06 | Passwords are hashed; signed httpOnly session cookie is used; safe user DTO omits `passwordHash` | build/static | `npm run build` | ✅ | pending |
| 02-01-02 | 01 | 1 | AUTH-03, AUTH-04 | T-02-01/T-02-06 | Auth middleware rejects missing/expired/malformed sessions and logout clears cookie | build/static | `npm run build` | ✅ | pending |
| 02-02-01 | 02 | 2 | TRIP-02, TRIP-04 | T-02-05 | Prisma trip schema can persist destination/place and summary | schema | `npm run db:validate` | ✅ | pending |
| 02-02-02 | 02 | 2 | TRIP-01..TRIP-05 | T-02-03 | Trip APIs always scope reads/writes/deletes by `ownerId` | build/static | `npm run build` | ✅ | pending |
| 02-03-01 | 03 | 3 | AUTH-01..AUTH-04 | T-02-06 | Frontend uses credentialed cookie API calls and private route guard | build/static | `npm run build` | ✅ | pending |
| 02-03-02 | 03 | 3 | AUTH-01, AUTH-02 | T-02-05 | Login/register forms show inline validation and do not include OAuth | build/static | `npm run build` | ✅ | pending |
| 02-04-01 | 04 | 4 | TRIP-01 | T-02-02 | Dashboard reads authenticated user's trips and seeded recommendations only | build/manual | `npm run build` | ✅ | pending |
| 02-04-02 | 04 | 4 | TRIP-02 | T-02-05 | Create Trip persists validated Phase 2 trip fields | build/manual | `npm run build` | ✅ | pending |
| 02-04-03 | 04 | 4 | TRIP-03..TRIP-05 | T-02-03/T-02-04 | My Trips lists owned trips and requires confirmation before delete | build/manual | `npm run build` | ✅ | pending |
| 02-05-01 | 05 | 5 | AUTH-01..TRIP-05 | T-02-01..T-02-06 | Final verification proves login -> dashboard -> create trip -> my trips loop | full/manual | `npm run build && npm run db:validate` | ✅ | pending |

*Status: pending, green, red, flaky*

---

## Wave 0 Requirements

Existing infrastructure covers the phase requirements:

- [x] `package.json` - root build and Prisma validation scripts exist.
- [x] `apps/api/src/app.ts` - Express app export exists.
- [x] `apps/api/src/middleware/validate.ts` - Zod body validation middleware exists.
- [x] `apps/api/src/middleware/error.ts` - structured error middleware exists.
- [x] `apps/web/src/routes/routeInventory.ts` - Phase 2 route inventory exists.
- [x] `prisma/schema.prisma` - Prisma PostgreSQL schema exists.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Auth session persists across refresh | AUTH-03 | Requires browser cookie behavior | Log in, visit `/dashboard`, refresh, confirm dashboard remains authenticated; log out and confirm private route no longer loads. |
| Five Phase 2 pages match supplied visual references | QUAL-01/QUAL-02 support, Phase 2 UI-SPEC | Visual fidelity needs screenshot comparison | Compare `/login`, `/register`, `/dashboard`, `/trips/new`, and `/trips` against their corresponding files in `hackathon-inputs/visual-ui-pages/`. |
| Ownership protection across users | TRIP-05, QUAL-04 support | Requires a second user or crafted request | Create or seed a second user, attempt to fetch/update/delete another user's trip id, confirm failure and no leaked private trip data. |

---

## Validation Sign-Off

- [x] All tasks have automated verify or Wave 0 dependencies.
- [x] Sampling continuity: no 3 consecutive tasks without automated verify.
- [x] Wave 0 covers all MISSING references.
- [x] No watch-mode flags.
- [x] Feedback latency < 120s.
- [x] `nyquist_compliant: true` set in frontmatter.

**Approval:** pending
