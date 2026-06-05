---
phase: 03-itinerary-builder-view-search
plan: 03
subsystem: itinerary
tags: [react, express, prisma, postgres, itinerary-timeline, stop-reorder]
requires:
  - phase: 03-itinerary-builder-view-search
    provides: owned itinerary aggregate, stop create/edit APIs, city search add-to-trip flow from Plans 03-01 and 03-02
provides:
  - Transactional stop reorder API with owner-scoped authorization and contiguous persisted positions
  - Cascade-safe stop delete API with contiguous position rewrites after deletion
  - Accessible builder stop controls for move up/down, edit, and delete with city-specific confirmation copy
  - Read-only itinerary timeline route grouped by day/city with assigned activity block rendering
  - Grouped-by-day and flat-list itinerary toggle affordance
  - Smoke coverage for reorder, delete, and itinerary aggregate stopActivities shape
affects: [03-itinerary-builder-view-search, activity-assignment, itinerary-view, public-sharing, budget]
tech-stack:
  added: []
  patterns:
    - Two-phase temporary offset rewrite for Prisma position updates under unique trip position constraints
    - Owner-scoped Express route/service mutations with Zod request validation
    - Reusable read-only itinerary components for stop activity rendering and day selector/toggle UI
key-files:
  created:
    - tests/e2e/03-03-timeline.test.ts
    - apps/web/src/components/itinerary/StopCard.tsx
    - apps/web/src/components/itinerary/ActivityBlock.tsx
    - apps/web/src/components/itinerary/DaySelector.tsx
    - apps/web/src/pages/ItineraryViewPage.tsx
  modified:
    - apps/api/src/modules/itinerary/itinerary.routes.ts
    - apps/api/src/modules/itinerary/itinerary.service.ts
    - apps/api/src/modules/itinerary/itinerary.schemas.ts
    - apps/web/src/pages/ItineraryBuilderPage.tsx
    - apps/web/src/App.tsx
    - apps/web/src/components/SurfaceCard.tsx
    - apps/web/src/styles/phase2.css
key-decisions:
  - "Use move up/down direction payloads for stop reorder so UI controls map directly to safe server-side ordering rules."
  - "Normalize stop positions after both reorder and delete, using a temporary offset inside a Prisma transaction to avoid unique `(tripId, position)` conflicts."
  - "Render the itinerary timeline from the owned aggregate only; public/share routes remain deferred outside Phase 3."
patterns-established:
  - "Stop order mutations return the refreshed ordered stop list so the builder can update state without a full page reload."
  - "Itinerary view components render nested `stopActivities` data read-only and are ready for Plan 03-04 assignment mutations."
requirements-completed: [ITIN-02, ITIN-04, ITIN-05]
duration: 9min
completed: 2026-06-05
---

# Phase 03 Plan 03: Reorder, Delete, and Itinerary Timeline Summary

**Transactional itinerary stop ordering with cascade-safe deletes and a read-only day/city timeline that renders assigned activity blocks from the owned aggregate.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-06-05T17:15:20Z
- **Completed:** 2026-06-05T17:24:30Z
- **Tasks:** 3 completed
- **Files modified:** 12

## Accomplishments

- Added a Phase 3 smoke script that logs in, verifies stop reorder up/down behavior, asserts contiguous positions, deletes a stop, and checks nested `stopActivities` aggregate shape.
- Implemented owner-scoped `PATCH /api/itinerary/trips/:tripId/stops/:stopId/reorder` and `DELETE /api/itinerary/trips/:tripId/stops/:stopId` endpoints.
- Added accessible builder `StopCard` controls for chevron reordering, edit, and destructive stop deletion with city-specific confirmation text.
- Added `/trips/:tripId/itinerary` routing and a read-only itinerary page with hero, day selector, grouped/flat toggle, city sections, and nested activity blocks.
- Preserved Plan 03-02 city-picker behavior while adding reorder/delete state refresh around existing builder stop editing and add-stop flows.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add reorder/delete/timeline smoke script** - `bf9b750` (test)
2. **Task 2: Implement transactional reorder and cascade-safe delete API/UI** - `801a9fb` (feat)
3. **Task 3: Render read-only itinerary timeline with assigned activity blocks** - `fe6f4c7` (feat)

**Plan metadata:** committed after this SUMMARY file is created.

## Files Created/Modified

- `tests/e2e/03-03-timeline.test.ts` - Reorder/delete/timeline smoke script with auth, contiguous position checks, DELETE checks, and stopActivities DTO assertions.
- `apps/api/src/modules/itinerary/itinerary.routes.ts` - Added protected reorder and delete stop routes.
- `apps/api/src/modules/itinerary/itinerary.service.ts` - Added transaction-backed reorder/delete services with temporary offset position rewrites and owner-scoped stop lookup.
- `apps/api/src/modules/itinerary/itinerary.schemas.ts` - Added Zod `direction` validation for reorder requests.
- `apps/web/src/components/itinerary/StopCard.tsx` - Builder stop card component with 44px accessible chevron, edit, and delete controls.
- `apps/web/src/components/itinerary/ActivityBlock.tsx` - Reusable read-only assigned activity renderer with optional time, image, category, duration, and cost.
- `apps/web/src/components/itinerary/DaySelector.tsx` - Horizontal day selector and grouped/flat mode toggle.
- `apps/web/src/pages/ItineraryBuilderPage.tsx` - Wired stop reorder/delete actions and state refresh into the existing builder without altering city search add-stop flow.
- `apps/web/src/pages/ItineraryViewPage.tsx` - Read-only itinerary timeline that fetches owned aggregate data and renders stops plus nested activity assignments.
- `apps/web/src/App.tsx` - Added dynamic `/trips/:tripId/itinerary` route handling.
- `apps/web/src/components/SurfaceCard.tsx` - Allows standard section attributes such as `id` for itinerary day anchor targets.
- `apps/web/src/styles/phase2.css` - Added styling for stop actions, itinerary hero, day selector, timeline cards, flat-list toggle, and activity blocks.

## Decisions Made

- Used a simple `{ direction: "up" | "down" }` reorder payload to match the chevron UI and avoid exposing arbitrary target positions to the browser.
- Returned refreshed ordered stop lists from reorder/delete mutations so the builder can immediately reflect persisted database order.
- Kept itinerary grouping client-side using ordered stops from the owned aggregate, which avoids adding extra backend grouping semantics before activity assignment and public sharing plans.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added reorder request validation schema**
- **Found during:** Task 2 (Implement transactional reorder and cascade-safe delete API/UI)
- **Issue:** The planned reorder endpoint needed validated input for the requested direction; accepting an unvalidated body would not meet backend validation/security conventions.
- **Fix:** Added `reorderStopSchema` with a strict `up | down` enum and used it in the reorder route.
- **Files modified:** `apps/api/src/modules/itinerary/itinerary.schemas.ts`, `apps/api/src/modules/itinerary/itinerary.routes.ts`
- **Verification:** `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts` passed.
- **Committed in:** `801a9fb`

**2. [Rule 2 - Missing Critical] Added itinerary and stop action styling**
- **Found during:** Task 3 (Render read-only itinerary timeline with assigned activity blocks)
- **Issue:** The task file list focused on components/pages, but the new itinerary timeline, day selector, activity blocks, and reorder/delete controls needed scoped CSS to satisfy the UI contract and remain responsive.
- **Fix:** Added CSS for stop action buttons, itinerary hero, day selector, grouped/flat toggle, timeline cards, activity blocks, and mobile collapse behavior.
- **Files modified:** `apps/web/src/styles/phase2.css`
- **Verification:** `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts` passed.
- **Committed in:** `fe6f4c7`

**3. [Rule 3 - Blocking] Extended SurfaceCard attributes for day selector anchor targets**
- **Found during:** Task 3 verification
- **Issue:** `ItineraryViewPage.tsx` needed stable `id` anchors for day selector jumps, but `SurfaceCard` only accepted `children` and `className`, causing TypeScript build failure when passing `id`.
- **Fix:** Extended `SurfaceCardProps` from `HTMLAttributes<HTMLElement>` and forwarded remaining props to the underlying section.
- **Files modified:** `apps/web/src/components/SurfaceCard.tsx`
- **Verification:** Re-ran `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts`; both passed.
- **Committed in:** `fe6f4c7`

---

**Total deviations:** 3 auto-fixed (2 missing critical, 1 blocking)
**Impact on plan:** All deviations were required for secure validation, responsive UI completeness, or successful TypeScript verification. No product scope was expanded.

## Issues Encountered

- Initial Task 3 build failed because `SurfaceCard` did not accept an `id` prop for timeline anchor sections; resolved by forwarding standard section attributes.
- Existing `.planning/STATE.md` orchestrator phase-start/update changes were preserved and not included in task commits.

## Verification

- Task 1 static verification: `node -e "const fs=require('fs'); const script='tests/e2e/03-03-timeline.test.ts'; if(!fs.existsSync(script)) throw new Error('missing smoke script'); const body=fs.readFileSync(script,'utf8'); for (const token of ['node:assert','/api/itinerary/trips/','reorder','PATCH','DELETE','position','stopActivities']) if(!body.includes(token)) throw new Error('script missing '+token);"` — passed.
- Task 2 verification: `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts` — passed.
- Task 3 verification after auto-fix: `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts` — passed.
- Final plan verification: `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts` — passed.

## Known Stubs

- `apps/web/src/pages/ItineraryViewPage.tsx` displays `No activities assigned yet. Plan 03-04 will add assignment controls.` for stops without assigned activities. This is intentional because Plan 03-04 owns activity assignment mutations; this plan still renders real `stopActivities` when present.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: protected-mutation | `apps/api/src/modules/itinerary/itinerary.routes.ts` | New reorder/delete endpoints mutate private trip structure; mitigated with `requireAuth`, Zod validation, owner-scoped service lookups, transactions, and contiguous position rewrites. |

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for Plan 03-04 to add activity search and assignment/removal mutations. The itinerary aggregate and read-only timeline already render assigned `StopActivity` rows from seeded or future assignment data.

## Self-Check: PASSED

- Key files exist: `tests/e2e/03-03-timeline.test.ts`, `apps/web/src/components/itinerary/StopCard.tsx`, `apps/web/src/components/itinerary/ActivityBlock.tsx`, `apps/web/src/components/itinerary/DaySelector.tsx`, and `apps/web/src/pages/ItineraryViewPage.tsx`.
- Task commits exist: `bf9b750`, `801a9fb`, and `fe6f4c7`.
- Final automated verification passed.

---
*Phase: 03-itinerary-builder-view-search*
*Completed: 2026-06-05*
