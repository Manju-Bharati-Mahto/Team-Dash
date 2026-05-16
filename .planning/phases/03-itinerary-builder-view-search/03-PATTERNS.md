# Phase 3: Itinerary Builder, Itinerary View, City Search, Activity Search - Pattern Map

**Mapped:** 2026-05-15
**Files analyzed:** 11
**Analogs found:** 10 / 11

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `apps/web/src/pages/ItineraryBuilderPage.tsx` | component | CRUD | `apps/web/src/pages/MyTripsPage.tsx` | exact |
| `apps/web/src/pages/ItineraryViewPage.tsx` | component | read | `apps/web/src/pages/MyTripsPage.tsx` | partial |
| `apps/web/src/pages/SearchPage.tsx` | component | request-response | `apps/web/src/pages/MyTripsPage.tsx` | exact |
| `apps/web/src/components/itinerary/StopCard.tsx` | component | CRUD | `apps/web/src/components/SurfaceCard.tsx` | exact |
| `apps/web/src/components/itinerary/InlineActivityPicker.tsx` | component | request-response | `apps/web/src/pages/MyTripsPage.tsx` | partial |
| `apps/web/src/components/itinerary/ActivityBlock.tsx` | component | read | `apps/web/src/components/SurfaceCard.tsx` | role-match |
| `apps/api/src/modules/itinerary/itinerary.routes.ts` | controller | CRUD | `apps/api/src/modules/trips/trips.routes.ts` | exact |
| `apps/api/src/modules/itinerary/itinerary.service.ts` | service | CRUD | `apps/api/src/modules/trips/trip.service.ts` | exact |
| `apps/api/src/modules/itinerary/itinerary.schemas.ts` | validation | static | `apps/api/src/modules/trips/trip.schemas.ts` | exact |
| `apps/api/src/modules/activities/activities.routes.ts` | controller | read | `apps/api/src/modules/trips/trips.routes.ts` | role-match |
| `apps/web/src/components/itinerary/DaySelector.tsx` | component | interaction | No specific analog | none |

## Pattern Assignments

### `apps/web/src/pages/ItineraryBuilderPage.tsx` (component, CRUD)

**Analog:** `apps/web/src/pages/MyTripsPage.tsx`

**Imports pattern** (lines 1-17):
```typescript
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../api/client";
import { Plus, X, Trash2, Pencil } from "lucide-react";
```

**State / Load pattern** (lines 81-98):
```typescript
const [trips, setTrips] = useState<TripCard[]>([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);

async function loadTrips() {
  setLoading(true);
  setError(null);
  try {
    const data = await apiRequest<{ trips: TripCard[] }>(`/trips`, { method: "GET" });
    setTrips(data.trips);
  } catch (loadError) {
    setError(myTripsErrorMessage(loadError));
  } finally {
    setLoading(false);
  }
}

useEffect(() => {
  void loadTrips();
}, []);
```

**Error handling pattern** (lines 58-61):
```typescript
function myTripsErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "We could not load your trips. Please try again.";
}
```

---

### `apps/api/src/modules/itinerary/itinerary.routes.ts` (controller, CRUD)

**Analog:** `apps/api/src/modules/trips/trips.routes.ts`

**Imports pattern** (lines 1-7):
```typescript
import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { apiError, success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";
```

**Auth pattern** (lines 15-15):
```typescript
itineraryRouter.use(requireAuth);
```

**Core CRUD pattern** (lines 39-45):
```typescript
itineraryRouter.post("/:tripId/stops",
  validateBody(createStopSchema),
  asyncRoute(async (req, res) => {
    const stop = await createStop(req.user!.id, tripIdParam(req.params.tripId), req.body);
    res.status(201).json(success({ stop }));
  })
);
```

---

### `apps/api/src/modules/itinerary/itinerary.service.ts` (service, CRUD)

**Analog:** `apps/api/src/modules/trips/trip.service.ts`

**Imports pattern** (lines 1-5):
```typescript
import type { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { apiError } from "../../shared/apiResponse.js";
```

**Ownership query pattern** (lines 80-87):
```typescript
export async function getOwnedTrip(ownerId: string, tripId: string) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, ownerId },
    select: tripCardSelect
  });

  if (!trip) {
    throw apiError("NOT_FOUND", "Trip not found.");
  }
  return trip;
}
```

---

### `apps/api/src/modules/itinerary/itinerary.schemas.ts` (validation, static)

**Analog:** `apps/api/src/modules/trips/trip.schemas.ts`

**Imports and Core validation pattern** (lines 1-8):
```typescript
import { z } from "zod";

export const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format");

export const createStopSchema = z.object({
  cityId: z.string().trim().min(1),
  arrivalDate: dateStringSchema,
  departureDate: dateStringSchema,
});
```

---

### `apps/web/src/pages/SearchPage.tsx` (component, request-response)

**Analog:** `apps/web/src/pages/MyTripsPage.tsx`

**Search Input / Filter Pattern** (lines 208-216):
```typescript
<label className="search-control">
  <Search aria-hidden="true" size={22} />
  <input
    value={query}
    onChange={(event) => setQuery(event.target.value)}
    placeholder="Search your trips by destination or name..."
  />
</label>
```

**Debounced Fetching Pattern (from React docs in RESEARCH.md)**:
```typescript
useEffect(() => {
  let ignore = false;
  setLoading(true);
  const timeout = window.setTimeout(() => {
    apiRequest<{ activities: ActivityResult[] }>(`/activities?${params.toString()}`)
      .then((data) => {
        if (!ignore) setActivities(data.activities);
      })
      .catch((error) => {
        if (!ignore) setError(error instanceof Error ? error.message : "Search failed");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
  }, 300);

  return () => {
    ignore = true;
    window.clearTimeout(timeout);
  };
}, [query, category, minCost, maxCost, minDuration, maxDuration]);
```

---

## Shared Patterns

### Authentication
**Source:** `apps/api/src/middleware/auth.ts`
**Apply to:** All controller files
```typescript
router.use(requireAuth);
```

### Authorization & Ownership
**Source:** `apps/api/src/modules/trips/trip.service.ts`
**Apply to:** All service CRUD functions
```typescript
// Query resources joined with ownerId
const resource = await prisma.trip.findFirst({
  where: { id: tripId, ownerId }
});
if (!resource) throw apiError("NOT_FOUND", "Resource not found.");
```

### Error Handling (Backend)
**Source:** `apps/api/src/shared/apiResponse.ts`
**Apply to:** All service layer rejections
```typescript
throw apiError("VALIDATION_ERROR", "End date must be on or after start date.");
throw apiError("NOT_FOUND", "Trip not found.");
```

### Validation
**Source:** `apps/api/src/middleware/validate.ts`
**Apply to:** All controller POST/PATCH handlers
```typescript
router.post("/", validateBody(createSchema), asyncRoute(async (req, res) => { ... }));
```

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `apps/web/src/components/itinerary/DaySelector.tsx` | component | interaction | This is a new toggle/grouping UI affordance without an existing direct equivalent. Should be built primarily from the UI spec. |

## Metadata

**Analog search scope:** `apps/web/src/**/*.tsx`, `apps/api/src/modules/**/*.ts`
**Files scanned:** 20+
**Pattern extraction date:** 2026-05-15
