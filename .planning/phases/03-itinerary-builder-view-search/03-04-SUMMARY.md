---
phase: 03-itinerary-builder-view-search
plan: 04
subsystem: itinerary
tags: [react, express, prisma, postgres, activity-search, stop-activity-assignment]
requires:
  - phase: 03-itinerary-builder-view-search
    provides: owned itinerary aggregate, city search add-stop flow, stop reorder/delete controls, and itinerary view activity block rendering from Plans 03-01 through 03-03
provides:
  - Authenticated database-backed activity search with bounded Prisma results and city/category/query filters
  - Owner-scoped stop activity assignment API with backend city-match and planned-date validation
  - Assignment removal API that deletes only StopActivity rows and preserves global Activity records
  - Inline per-stop activity picker scoped to the stop city inside the builder, with optional start time input
  - Builder activity blocks with cost, duration, category, image, time, and accessible remove controls
  - Read-only itinerary activity rendering copy updated for completed assignment flow
  - Smoke coverage for search, assignment, cross-city rejection, date validation, delete assignment, and Activity preservation
affects: [03-itinerary-builder-view-search, global-search, itinerary-view, budget, sharing]
tech-stack:
  added: []
  patterns:
    - Bounded Prisma search service for Activity records using city scope plus optional query/category filters
    - Owner-scoped stop mutation routes under the itinerary module with Zod body validation
    - Inline React picker pattern using debounced API requests and parent aggregate refresh after mutations
key-files:
  created:
    - tests/e2e/03-04-activities.test.ts
    - apps/api/src/modules/activities/activities.service.ts
    - apps/web/src/components/itinerary/InlineActivityPicker.tsx
  modified:
    - apps/api/src/modules/activities/activities.routes.ts
    - apps/api/src/modules/itinerary/itinerary.routes.ts
    - apps/api/src/modules/itinerary/itinerary.schemas.ts
    - apps/api/src/modules/itinerary/itinerary.service.ts
    - apps/web/src/components/itinerary/ActivityBlock.tsx
    - apps/web/src/components/itinerary/StopCard.tsx
    - apps/web/src/pages/ItineraryBuilderPage.tsx
    - apps/web/src/pages/ItineraryViewPage.tsx
    - apps/web/src/styles/phase2.css
key-decisions:
  - "Default StopActivity.plannedDate to the owning stop arrival date when the browser omits plannedDate, matching the resolved Phase 3 research decision."
  - "Keep inline activity assignment inside each stop card rather than using a modal or separate page, preserving the UI contract."
  - "Refresh the owned itinerary aggregate after add/remove mutations so builder and itinerary view render the same persisted StopActivity records."
patterns-established:
  - "Activity search results are server-bounded and city-scoped for inline picker safety; the UI still filters by cityId defensively."
  - "StopActivity removal confirms the affected activity and calls a dedicated assignment route that never deletes global Activity rows."
requirements-completed: [ITIN-03, SRCH-04, SRCH-06]
duration: 35min
completed: 2026-06-06
---

# Phase 03 Plan 04: Activity Search and Stop Assignment Summary

**Database-backed activity search with secure stop assignments, inline builder picker controls, and persisted activity blocks across builder and itinerary views.**

## Performance

- **Duration:** 35 min
- **Started:** 2026-06-06T18:37:00+05:30
- **Completed:** 2026-06-06T19:12:32+05:30
- **Tasks:** 3 completed
- **Files modified:** 9

## Accomplishments

- Added `03-04` smoke coverage for city-scoped activity search, assignment creation, planned date defaulting, cross-city rejection, invalid date rejection, assignment deletion, and global Activity preservation.
- Replaced the placeholder activities endpoint with authenticated bounded `GET /api/activities` backed by Prisma Activity queries.
- Added `POST /api/itinerary/trips/:tripId/stops/:stopId/activities` and `DELETE /api/itinerary/trips/:tripId/stops/:stopId/activities/:assignmentId` with owner-scoped stop lookup.
- Enforced backend validation that assigned activities match the stop city, planned dates fall within the stop date range, and optional start times use `HH:mm`.
- Added `InlineActivityPicker` inside builder stop cards, showing city-scoped results with cost, duration, category, image, and time selection.
- Updated activity blocks to support builder-only remove controls while keeping itinerary view read-only.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add activity assign/remove smoke script** - `a66c740` (test)
2. **Task 2: Implement activity search and secure stop assignment API** - `6e944b2` (feat)
3. **Task 3: Wire inline activity picker, remove controls, and itinerary activity rendering** - `07c75b6` (feat)

**Plan metadata:** committed after this SUMMARY file is created.

## Files Created/Modified

- `tests/e2e/03-04-activities.test.ts` - Smoke script for activity search, assignment, planned date validation, cross-city rejection, delete assignment, and Activity preservation.
- `apps/api/src/modules/activities/activities.service.ts` - Bounded Prisma activity search service with city, query, category, and predictable ordering support.
- `apps/api/src/modules/activities/activities.routes.ts` - Authenticated `/api/activities` route returning database-backed results.
- `apps/api/src/modules/itinerary/itinerary.routes.ts` - Added protected stop activity assignment and removal routes.
- `apps/api/src/modules/itinerary/itinerary.service.ts` - Added owner-scoped assignment create/delete services with city/date/time guards.
- `apps/api/src/modules/itinerary/itinerary.schemas.ts` - Added Zod assignment schema for `activityId`, optional `plannedDate`, and optional `startTime`.
- `apps/web/src/components/itinerary/InlineActivityPicker.tsx` - New inline per-stop city-scoped activity search and assignment UI.
- `apps/web/src/components/itinerary/ActivityBlock.tsx` - Added optional builder-context remove affordance while preserving read-only rendering.
- `apps/web/src/components/itinerary/StopCard.tsx` - Extended stop typing to include `cityId` and optional assigned activity data.
- `apps/web/src/pages/ItineraryBuilderPage.tsx` - Renders assigned activities, inline picker, and assignment removal/refresh flow in each stop card.
- `apps/web/src/pages/ItineraryViewPage.tsx` - Updated empty assignment copy now that assignment controls exist in the builder.
- `apps/web/src/styles/phase2.css` - Added responsive styles for inline picker, activity result rows, and remove controls.

## Decisions Made

- Used the stop arrival date as the default persisted `plannedDate` when the picker only supplies `activityId` and optional `startTime`, matching the resolved Phase 3 research decision.
- Kept assignment routes under the itinerary namespace because assignments mutate private trip-stop state, while `/api/activities` remains read-only search.
- Used a defensive client-side city filter in the inline picker even though the backend already scopes by `cityId`; backend validation remains the security boundary.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Recovered from executor quota limit with inline execution**
- **Found during:** Wave 4 dispatch
- **Issue:** The `gsd-executor` subagent hit a provider daily usage limit after committing Task 1 but before producing `03-04-SUMMARY.md`.
- **Fix:** Switched to the workflow inline fallback, detected the existing Task 1 commit, and completed Tasks 2-3 plus SUMMARY close-out on the main worktree.
- **Files modified:** All Task 2-3 files listed above.
- **Verification:** `npm run build --workspace @traveloop/api`, `npm run build --workspace @traveloop/web`, and `npx tsx tests/e2e/03-04-activities.test.ts` passed.
- **Committed in:** `6e944b2`, `07c75b6`

**2. [Rule 3 - Blocking] Fixed Prisma enum filter typing**
- **Found during:** Task 2 API verification
- **Issue:** Initial Activity category filtering used an over-nested Prisma enum filter shape that passed smoke behavior but failed TypeScript build.
- **Fix:** Imported `ActivityCategory`, normalized query/category strings against enum values, and emitted direct enum where clauses.
- **Files modified:** `apps/api/src/modules/activities/activities.service.ts`
- **Verification:** `npm run build --workspace @traveloop/api` and `npx tsx tests/e2e/03-04-activities.test.ts` passed.
- **Committed in:** `6e944b2`

---

**Total deviations:** 2 auto-fixed (2 blocking)
**Impact on plan:** Both fixes preserved the planned scope and were required to complete the plan safely after provider quota interruption and TypeScript validation failure.

## Issues Encountered

- `gsd-executor` dispatch for Wave 4 returned `daily usage limit exceeded`; safe-resume showed Task 1 was already committed and no SUMMARY existed, so Tasks 2-3 were completed inline.
- API smoke passed before TypeScript did; the category filter typing was corrected and both API build and smoke passed afterward.

## Verification

- Task 1 static verification was covered by the committed smoke source and `a66c740`.
- Task 2 verification: `npm run build --workspace @traveloop/api` — passed.
- Task 2 behavioral smoke: `npx tsx tests/e2e/03-04-activities.test.ts` — passed.
- Task 3 verification: `npm run build --workspace @traveloop/web` — passed.
- Task 3 behavioral smoke: `npx tsx tests/e2e/03-04-activities.test.ts` — passed.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: protected-mutation | `apps/api/src/modules/itinerary/itinerary.routes.ts` | New assignment endpoints mutate private itinerary data; mitigated with `requireAuth`, owner-scoped stop lookups, Zod body validation, backend city match checks, and planned date validation. |
| threat_flag: bounded-search | `apps/api/src/modules/activities/activities.service.ts` | Activity search accepts untrusted query/filter input; mitigated with server-side Prisma where clauses and bounded result limits. |

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for Plan 03-05 global search. Activity search has a reusable bounded backend service and assignment behavior is complete for builder stop cards and itinerary view rendering.

## Self-Check: PASSED

- Key files exist: `tests/e2e/03-04-activities.test.ts`, `apps/api/src/modules/activities/activities.service.ts`, and `apps/web/src/components/itinerary/InlineActivityPicker.tsx`.
- Task commits exist: `a66c740`, `6e944b2`, and `07c75b6`.
- Final automated verifications passed.

---
*Phase: 03-itinerary-builder-view-search*
*Completed: 2026-06-06*
