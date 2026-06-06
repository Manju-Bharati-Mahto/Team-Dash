---
phase: 03-itinerary-builder-view-search
reviewed: 2026-06-06T14:01:38Z
depth: standard
files_reviewed: 27
files_reviewed_list:
  - prisma/schema.prisma
  - prisma/migrations/20260605165000_add_trip_stop_description/migration.sql
  - apps/api/src/modules/itinerary/itinerary.schemas.ts
  - apps/api/src/modules/itinerary/itinerary.service.ts
  - apps/api/src/modules/itinerary/itinerary.routes.ts
  - apps/api/src/modules/destinations/destinations.service.ts
  - apps/api/src/modules/destinations/destinations.routes.ts
  - apps/api/src/modules/activities/activities.service.ts
  - apps/api/src/modules/activities/activities.routes.ts
  - apps/web/src/App.tsx
  - apps/web/src/components/AppShell.tsx
  - apps/web/src/components/SurfaceCard.tsx
  - apps/web/src/routes/routeInventory.ts
  - apps/web/src/pages/MyTripsPage.tsx
  - apps/web/src/pages/ItineraryBuilderPage.tsx
  - apps/web/src/pages/ItineraryViewPage.tsx
  - apps/web/src/pages/SearchPage.tsx
  - apps/web/src/components/itinerary/StopCard.tsx
  - apps/web/src/components/itinerary/ActivityBlock.tsx
  - apps/web/src/components/itinerary/DaySelector.tsx
  - apps/web/src/components/itinerary/InlineActivityPicker.tsx
  - apps/web/src/styles/phase2.css
  - tests/e2e/03-01-builder.test.ts
  - tests/e2e/03-02-search-cities.test.ts
  - tests/e2e/03-03-timeline.test.ts
  - tests/e2e/03-04-activities.test.ts
  - tests/e2e/03-05-global-search.test.ts
findings:
  critical: 3
  warning: 3
  info: 0
  total: 6
status: issues_found
---
# Phase 03: Code Review Report

**Reviewed:** 2026-06-06T14:01:38Z
**Depth:** standard
**Files Reviewed:** 27
**Status:** issues_found

## Summary

Reviewed Phase 03 implementation across itinerary stop CRUD, city/activity search, activity assignment/removal, builder UI, itinerary view, global search, CSS, and smoke coverage. The main defects are backend DTO shape regressions that can crash the builder after reorder/delete, an invariant break that allows assigned activities to remain attached after a stop changes city, and date validation that accepts impossible calendar dates.

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: **BLOCKER** — Reorder/delete responses omit `stopActivities`, causing the builder to crash after Plan 03-04

**File:** `apps/api/src/modules/itinerary/itinerary.service.ts:66-87,288-315`; `apps/web/src/pages/ItineraryBuilderPage.tsx:215,231-232,310`

**Issue:** Plan 03-04 changed `ItineraryBuilderPage` to render `stop.stopActivities.length` for every stop. However, the reorder and delete APIs still return `data.stops` selected with `stopSelect`, which includes city metadata but not `stopActivities`. The frontend then installs that partial array directly into `trip.stops` at lines 215 and 232. The next render reaches line 310 and dereferences `stop.stopActivities.length`, which throws because `stopActivities` is `undefined`. This is a behavioral regression users can trigger by moving or deleting any stop after activity assignment support ships.

**Fix:** Return the same stop DTO shape from mutation responses that the aggregate endpoint uses, or refresh the aggregate after mutation instead of installing partial stops. For example:

```ts
const stopWithActivitiesSelect = {
  ...stopSelect,
  stopActivities: {
    orderBy: [{ plannedDate: "asc" }, { position: "asc" }],
    select: stopActivitySelect
  }
} satisfies Prisma.TripStopSelect;

const updatedStops = await tx.tripStop.findMany({
  where: { tripId, trip: { ownerId } },
  orderBy: { position: "asc" },
  select: stopWithActivitiesSelect
});
```

Alternatively, change the builder reorder/delete success handlers to call `await loadItinerary()` and avoid using the partial response.

### CR-02: **BLOCKER** — Updating a stop city can leave existing activity assignments from the wrong city

**File:** `apps/api/src/modules/itinerary/itinerary.service.ts:235-257`; `apps/web/src/pages/ItineraryBuilderPage.tsx:299-304`; `tests/e2e/03-01-builder.test.ts:115-140`

**Issue:** `assignStopActivity` enforces that an activity's city matches the stop city at creation time, but `updateStop` later allows changing `cityId` without checking existing `stopActivities`. The builder edit form exposes a raw `City ID` field, so a user can change a stop from Lisbon to Singapore while keeping Lisbon activities attached. This breaks the Phase 03 city-scoped assignment invariant and produces misleading itinerary timelines/search behavior.

**Fix:** Either disallow city changes when assignments exist, or remove/revalidate assignments transactionally. A safe minimal fix is to reject city changes on assigned stops:

```ts
if (input.cityId && input.cityId !== stop.cityId) {
  const assignmentCount = await prisma.stopActivity.count({ where: { stopId: stop.id } });
  if (assignmentCount > 0) {
    throw apiError("VALIDATION_ERROR", "Remove assigned activities before changing this stop city.", [
      { path: "cityId", message: "Remove assigned activities before changing this stop city." }
    ]);
  }
}
```

Also add a regression test that creates an assignment and then attempts to PATCH the stop to another `cityId`.

### CR-03: **BLOCKER** — Date validation accepts impossible dates and persists rolled-over values

**File:** `apps/api/src/modules/itinerary/itinerary.schemas.ts:3,8-15`; `apps/api/src/modules/itinerary/itinerary.service.ts:109-110,127-147`

**Issue:** Date strings are only regex-validated as `YYYY-MM-DD`, then parsed with `new Date(`${value}T00:00:00.000Z`)`. JavaScript normalizes impossible calendar dates instead of rejecting them, e.g. `2026-02-31` becomes March 3. That means stop dates and planned activity dates can pass Zod, pass range checks after rollover, and persist a date the user never selected.

**Fix:** Add strict date-only parsing that round-trips the calendar components before using the `Date`:

```ts
export function parseStrictDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}
```

Use the same strict check in Zod refinements and service parsing, and reject invalid calendar dates with `VALIDATION_ERROR`.

## Warnings

### WR-01: **WARNING** — `createStop` reads non-owned trip stops before ownership is established

**File:** `apps/api/src/modules/itinerary/itinerary.service.ts:199-203`

**Issue:** `createStop` runs `getOwnedTripBase(ownerId, tripId)` and `prisma.tripStop.findMany({ where: { tripId } })` in `Promise.all`. For an attacker-supplied trip ID owned by another user, the service still queries that trip's stop dates/positions before rejecting the request. The data is not returned, but it violates the project convention that private trip access should be owner-scoped at the query boundary and creates avoidable side-channel risk.

**Fix:** Fetch the owned trip first, then fetch stops through an owner-scoped predicate:

```ts
const trip = await getOwnedTripBase(ownerId, tripId);
const previousStops = await prisma.tripStop.findMany({
  where: { tripId: trip.id, trip: { ownerId } },
  orderBy: { position: "asc" },
  select: { departureDate: true, position: true }
});
```

### WR-02: **WARNING** — Smoke tests miss mutation response DTO regressions

**File:** `tests/e2e/03-03-timeline.test.ts:133-167`; `tests/e2e/03-04-activities.test.ts:125-147`

**Issue:** The tests validate the aggregate shape after reorder/delete/assignment operations, but they do not validate the mutation response shape that the builder directly consumes. This allowed the partial `data.stops` response from reorder/delete to pass while the actual UI expects every returned stop to include `stopActivities`.

**Fix:** Assert the mutation responses themselves before refetching the aggregate:

```ts
const { payload: reorderPayload } = await request<{ stop: Stop; stops: Stop[] }>(/* ... */);
assertStopActivitiesShape(reorderPayload.stops);

const { payload: deletePayload } = await request<{ ok: true; stops: Stop[] }>(/* ... */);
assertStopActivitiesShape(deletePayload.stops);
```

### WR-03: **WARNING** — Test coverage does not protect the stop-city/activity invariant

**File:** `tests/e2e/03-01-builder.test.ts:115-140`; `tests/e2e/03-04-activities.test.ts:117-147`

**Issue:** The builder smoke test verifies that a stop can change `cityId`, while the activity smoke test verifies cross-city assignment rejection only at creation time. There is no test covering the important combined case: assign an activity, then change the stop city. That gap allowed CR-02 to ship unnoticed.

**Fix:** Add an e2e case after creating an assignment that attempts to patch the stop to another city and expects `VALIDATION_ERROR`, then confirms the original city/activity relationship remains unchanged.

---

_Reviewed: 2026-06-06T14:01:38Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
