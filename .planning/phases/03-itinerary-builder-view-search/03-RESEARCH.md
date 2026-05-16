# Phase 3: Itinerary Builder, Itinerary View, City Search, Activity Search - Research

**Researched:** 2026-05-15  
**Domain:** Full-stack itinerary planning, PostgreSQL-backed city/activity search, React/Vite UI implementation  
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

## Implementation Decisions

### Visual Source of Truth
- **D-01:** The provided visual UI page images are the exact layout reference. Downstream agents must match the supplied images as closely as practical while preserving responsive behavior.
- **D-02:** The prompt references `08-City-Search.png` and `08-Activity-Search.png` as separate files, but the actual workspace image is `08-Activity-Search-Pages-City-Search-Page.png`. This single image contains the activity search view. The city search page should reuse the same city-card component and filtering concepts but be adapted for city discovery (show cost index, country, popularity instead of price/rating). Downstream agents should derive the city search layout by adapting the activity search layout for city data.
- **D-03:** The builder visual (`05-Build-Itenary-Screen.png`) shows "Section 1", "Section 2" labelling. These should be generated labels ("Section {position}") rather than a separate "Section" data model. The stop card itself represents the section.
- **D-04:** The itinerary view (`09-Itenary View Screenn with budget section.png`) shows a day/city grouped timeline with activities. Implement this as a grouped list (by day, then by city) rather than a literal calendar grid. The "list" vs "day" landscape vs "day" group toggle can be a simple toggle between grouped-by-day and flat-list views.

### Builder Layout
- **D-05:** The builder page uses a two-column layout: left ~2/3 is the stop list, right ~1/3 is the trip summary / overview panel. Adapt the builder visual's trip progress sidebar and budget summary into a trip details panel that shows stops, dates, and a "Preview itinerary" button.
- **D-06:** The builder page shows "manila" surfaces with rounded borders, olive headers, and individual activity blocks (time, image, title, cost). Reuse the existing `SurfaceCard` component where practical, but the builder may need a specialized `StopCard` component.
- **D-07:** Days are color-coded in the builder (the visual uses a green "10", blue "11", red "12", etc.). Implement simple color cycling for day badges (CSS classes or inline styles). No need for a complex color mapping system.

### Itinerary View (Read-Only)
- **D-08:** The itinerary view uses a timeline structure: city header with transport icon, then activity blocks with time slots, images, descriptions, and cost badges. Group activities by day and by city.
- **D-09:** The "Day X" badge and "Visit to {city}" subheader should be generated from the stop's position and the city's name.

### Stop Data Model
- **D-10:** Each stop is per-city (single `cityId`). The visual showing "Section 1: Zurich → Interlaken" represents the start city and the activity's location — keep it simple: one city per stop. The routing between cities is implied by the sequence.
- **D-11:** Stops must have `arrivalDate` and `departureDate`, which populate the builder's timeline. Use the `TripStop` model's existing `arrivalDate` and `departureDate` fields.

### Dates
- **D-12:** Auto-suggest dates: when adding a new stop, default arrival date = previous stop's `departureDate` + 1 day (or trip `startDate` if first), default departure date = arrival + 2 days, but allow user override.
- **D-13:** Validate that all stop dates stay within the trip's `startDate` and `endDate`. If a new stop pushes past the trip end, either auto-extend the trip end date or warn the user (implementer's choice — warn is simpler).

### Reordering
- **D-14:** Use "move up / move down" buttons (chevrons) on each stop card, rather than drag-and-drop. Simpler to implement and sufficient for a hackathon. Reordering updates the `position` field and shifts other stops' positions accordingly.

### Activity Assignment
- **D-15:** Each stop card has an "Add Activity" button that opens an inline activity search scoped to that stop's city (showing activities matching `activity.cityId == stop.cityId`). This is a per-stop mini-search, not the global activity search page.
- **D-16:** Selected activities show as child items inside the stop card with time slot, cost, and image.
- **D-17:** Each stop card's "add activity" is an inline section — a small search input that shows matching activities with an "add" button. Not a modal, not a separate page.

### Activity Time Slots
- **D-18:** Activity time slots (9:00 AM, 10:30 AM, etc.) are stored in `StopActivity.startTime` as a string (e.g., "09:00", "10:30"). No full date/time parsing needed — just a time string.
- **D-19:** If `startTime` is not set, the activity renders without a specific time but still participates in the itinerary view.

### Search & Filtering
- **D-20:** City search: query against seeded `City` records. Support text search on `name` and `country` (case-insensitive `ILIKE` or similar). Show cost index and popularity score as visual indicators (stars, bars).
- **D-21:** Activity search: query against seeded `Activity` records. Support text search, `category` filter (CULTURE, FOOD, ...), cost range, and duration range. The search page may need to show activities grouped by city or allow city-level filtering.
- **D-22:** Search is a dedicated page, not a modal. It may be embedded in the builder or opened from a navigation link.

### Navigation
- **D-23:** My Trips page has an "Edit itinerary" action on each trip card that navigates to `/trips/:tripId/build` (builder page).
- **D-24:** Builder page has a "Preview itinerary" button that navigates to `/trips/:tripId/itinerary` (read-only view).
- **D-25:** Itinerary view has a "Back to builder" or "Edit" button that returns to `/trips/:tripId/build`.

### Stops and Activities Cascade
- **D-26:** Deleting a stop cascades to delete its `StopActivity` records (Prisma `onDelete: Cascade`).
- **D-27:** Removing an activity from a stop deletes the `StopActivity` record, not the `Activity`. The `Activity` is global data.

### the agent's Discretion
- The agent may choose whether activity time slot selection is a time input (type="time") or a dropdown of preset slots, as long as it produces a time string.
- The agent may choose whether to implement a "Day X" selector for activities, or just let the user type a time string, as long as the itinerary view groups by day correctly.
- The agent may choose whether the search page for activities should also show cities (dual search), or whether the city search and activity search are separate routes, as long as both are accessible.
- The agent may decide how to handle budget badges in the builder (read-only) vs the budget page (Phase 4, editable), as long as Phase 3 doesn't implement full budget editing.
- The agent may simplify the "cost index" and "popularity" visual indicators in city search to simple text or bar charts.

### Deferred Ideas (OUT OF SCOPE)

## Deferred Ideas

- Drag-and-drop reordering — too complex for a hackathon; simple chevron controls suffice for Phase 3
- Separate "section" data model — keep stops as per-city; routing is implied by sequence
- Budget editing in builder — budget is read-only in Phase 3; full budget CRUD is Phase 4
- Stop-level lodging details — schema has `lodgingName`, but Phase 3 doesn't surface it
- AI itinerary generation — out of scope for the hackathon core
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ITIN-01 | User can add itinerary stops with city, date range, order, and notes/description. | Use `TripStop` with `cityId`, `arrivalDate`, `departureDate`, and `position`; there is no `TripStop.description` field, so Phase 3 should either use existing `lodgingName` only if needed or defer notes to Phase 5 unless a schema migration is intentionally planned. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/REQUIREMENTS.md] |
| ITIN-02 | User can reorder itinerary stops. | Use move up/down controls and update contiguous `TripStop.position` values inside a Prisma transaction to preserve `@@unique([tripId, position])`. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [VERIFIED: prisma/schema.prisma] |
| ITIN-03 | User can assign activities to a stop with planned date/time, cost, duration, and category. | Persist assignment in `StopActivity` and read cost/duration/category from joined `Activity`; store `plannedDate` and optional `startTime` on `StopActivity`. [VERIFIED: prisma/schema.prisma] |
| ITIN-04 | User can view itinerary by day/city with city headers and activity blocks. | Fetch owned trip with ordered stops, cities, and stop activities, then group client-side by date/day and city for the read-only page. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] [VERIFIED: prisma/schema.prisma] |
| ITIN-05 | User can toggle itinerary view modes such as list/calendar where represented by the supplied UI. | Implement grouped-by-day vs flat-list toggle; do not build a literal calendar grid. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| SRCH-01 | User can search cities from database-backed city records. | Query `City` records through authenticated API with case-insensitive `contains` search. [VERIFIED: prisma/schema.prisma] [CITED: https://github.com/prisma/web/blob/main/apps/docs/content/docs/orm/reference/prisma-client-reference.mdx] |
| SRCH-02 | User can filter cities by country/region and view metadata such as cost index and popularity. | `City` already has `country`, `region`, `costIndex`, and `popularityScore` plus indexes for country/region/name and popularity. [VERIFIED: prisma/schema.prisma] |
| SRCH-03 | User can add a city from search to a trip. | Add a `TripStop` for a selected `City` and compute the next position/date defaults from existing trip stops. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] |
| SRCH-04 | User can search activities from database-backed activity records. | Query `Activity` records and include `city` metadata for global search results. [VERIFIED: prisma/schema.prisma] |
| SRCH-05 | User can filter activities by type, cost, and duration. | `Activity` already has `category`, `estimatedCost`, and `durationMinutes` with supporting indexes. [VERIFIED: prisma/schema.prisma] |
| SRCH-06 | User can add/remove activities for a trip stop. | Create/delete `StopActivity`; never delete the global `Activity` when removing from a stop. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [VERIFIED: prisma/schema.prisma] |
</phase_requirements>

## Summary

Phase 3 should be planned as vertical slices that connect UI, API, and Prisma data for each traveler action: load an owned trip itinerary, add/reorder/edit stops, search cities, search activities, assign/remove stop activities, and render a read-only grouped itinerary. [VERIFIED: .planning/ROADMAP.md] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] The schema already contains the core entities required for Phase 3 (`Trip`, `TripStop`, `City`, `Activity`, and `StopActivity`), so the planner should avoid schema expansion unless it deliberately addresses the requirement wording for stop notes/description. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/REQUIREMENTS.md]

The implementation should extend existing Express route modules and direct-Prisma service patterns instead of introducing a new routing, API, or state-management framework. [VERIFIED: apps/api/src/modules/trips/trips.routes.ts] [VERIFIED: apps/api/src/modules/trips/trip.service.ts] [VERIFIED: apps/web/src/App.tsx] The frontend should add Phase 3 pages to the existing minimal pathname switch and preserve custom React primitives (`AppShell`, `PageScaffold`, `SurfaceCard`) plus Phase 1-2 CSS tokens rather than adding shadcn or a router library. [VERIFIED: apps/web/src/App.tsx] [VERIFIED: apps/web/src/components/SurfaceCard.tsx] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md]

**Primary recommendation:** Plan Phase 3 as four connected vertical slices: (1) backend itinerary aggregate and stop CRUD/reorder, (2) city/activity search APIs, (3) builder UI with inline scoped activity picker, and (4) read-only itinerary view plus navigation integration. [VERIFIED: .planning/ROADMAP.md] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md]

## Project Constraints (from AGENTS.md)

- Use the Traveloop problem statement, SVG wireframe, visual UI images, and brand DNA as source-of-truth inputs; do not invent alternate layouts or brand systems. [VERIFIED: AGENTS.md]
- Use local PostgreSQL; Firebase, Supabase, MongoDB Atlas, and other BaaS options are forbidden. [VERIFIED: AGENTS.md]
- Backend APIs must include validation, authentication/authorization checks, and modular service boundaries. [VERIFIED: AGENTS.md]
- Frontend pages must be responsive and visually close to the supplied UI images. [VERIFIED: AGENTS.md]
- User data must be protected: hash passwords, validate inputs, authorize trip ownership, restrict admin analytics, and avoid leaking private trip details through public share links. [VERIFIED: AGENTS.md]
- Search/dashboard/budget views should be database-backed and performance-conscious with indexed relational tables. [VERIFIED: AGENTS.md]
- Hackathon scope favors vertical slices by phase and defers admin analytics until traveler core is working. [VERIFIED: AGENTS.md]

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Authenticated Phase 3 route access | Frontend shell | API / Backend | The app already gates private paths in `App.tsx`, while backend routes must still use `requireAuth` for protected data. [VERIFIED: apps/web/src/App.tsx] [VERIFIED: apps/api/src/modules/trips/trips.routes.ts] |
| Trip ownership authorization | API / Backend | Database / Storage | Existing trip APIs filter by `ownerId`; Phase 3 must follow the same backend ownership pattern before reading or mutating stops/activities. [VERIFIED: apps/api/src/modules/trips/trip.service.ts] |
| Itinerary stop CRUD and reorder | API / Backend | Database / Storage | Position changes must respect the database unique constraint on `(tripId, position)` and be persisted atomically. [VERIFIED: prisma/schema.prisma] |
| City search/filtering | API / Backend | Database / Storage, Browser / Client | The backend should query indexed `City` fields; the browser owns controls, debounce, loading, and result rendering. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| Activity search/filtering | API / Backend | Database / Storage, Browser / Client | The backend should filter `Activity` by query/category/cost/duration/city; browser owns full-page and inline picker UI. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| Assignment/removal of activities from stops | API / Backend | Database / Storage | Assignment is a `StopActivity` write scoped to an owned trip stop; removing assignment deletes `StopActivity`, not `Activity`. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] |
| Day/city grouping and toggle display | Browser / Client | API / Backend | API should return normalized ordered itinerary data; browser can group by day/city and toggle grouped vs flat presentation without extra persistence. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] |
| Responsive visual layout | Browser / Client | — | Phase 3 UI contract defines builder, itinerary, and search layouts and CSS token usage. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |

## Standard Stack

### Core

| Library | Current Project Version | Registry Current Version / Publish Date | Purpose | Why Standard |
|---------|-------------------------|-----------------------------------------|---------|--------------|
| React | 18.3.1 | 19.2.6 / 2026-05-06 | UI components and hooks | Project already uses React 18; remain on existing version during Phase 3 to avoid an unrelated framework upgrade. [VERIFIED: apps/web/package.json] [VERIFIED: npm registry] |
| Vite | 5.4.11 | 8.0.13 / 2026-05-14 | Web dev/build tool | Project already builds the web app with Vite; keep current project version for hackathon stability. [VERIFIED: apps/web/package.json] [VERIFIED: npm registry] |
| Express | 4.21.1 | 5.2.1 / 2025-12-01 | API routing and middleware | API already uses Express routers; keep current project version to preserve existing middleware behavior. [VERIFIED: apps/api/package.json] [VERIFIED: npm registry] |
| Prisma Client | 6.19.3 | 7.8.0 / 2026-04-22 | Type-safe PostgreSQL access | Schema and generated client are already established; use Prisma queries, nested includes, and transactions for itinerary data. [VERIFIED: package.json] [VERIFIED: npm registry] |
| PostgreSQL | local tooling psql 18.3 | — | Relational persistence | Project constraints select local PostgreSQL and schema uses a PostgreSQL datasource. [VERIFIED: AGENTS.md] [VERIFIED: prisma/schema.prisma] [VERIFIED: environment probe] |
| Zod | 3.23.8 | 4.4.3 / 2026-05-04 | Request validation and inferred DTO types | Existing API schemas use Zod v3; continue current version/pattern rather than upgrading validation mid-phase. [VERIFIED: apps/api/package.json] [VERIFIED: apps/api/src/modules/trips/trip.schemas.ts] [VERIFIED: npm registry] |
| lucide-react | 0.468.0 | 1.16.0 / 2026-05-14 | Line icons | Existing UI and Phase 3 UI spec use lucide icons; do not add another icon library. [VERIFIED: apps/web/package.json] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] [VERIFIED: npm registry] |

### Supporting

| Library / Pattern | Version | Purpose | When to Use |
|-------------------|---------|---------|-------------|
| Built-in Fetch via `apiRequest<T>()` | Browser API wrapper | Typed frontend API calls with credentials and consistent error handling | Use for all Phase 3 frontend API calls; it already targets `/api` and includes cookies. [VERIFIED: apps/web/src/api/client.ts] |
| Native browser history pathname switch | Existing app pattern | Route navigation without React Router | Extend for dynamic `/trips/:tripId/build`, `/trips/:tripId/itinerary`, and `/search` paths. [VERIFIED: apps/web/src/App.tsx] [VERIFIED: apps/web/src/routes/routeInventory.ts] |
| TypeScript `Intl.NumberFormat` / `Intl.DateTimeFormat` | Built-in | Currency and date formatting | Existing Phase 2 pages use this pattern; reuse for cost badges and date ranges. [VERIFIED: apps/web/src/pages/MyTripsPage.tsx] |
| CSS tokens in `tokens.css` + page CSS | Existing custom system | Brand-consistent styling | Add `phase3.css` or extend existing CSS, using off-white/olive tokens from UI spec. [VERIFIED: apps/web/src/styles/tokens.css] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native pathname switch | React Router | React Router would simplify dynamic route parsing, but adding a routing dependency contradicts the existing Phase 2 decision to keep a minimal browser pathname switch. [VERIFIED: .planning/STATE.md] [VERIFIED: apps/web/src/App.tsx] |
| Move up/down reorder buttons | Drag-and-drop library | Drag-and-drop is explicitly deferred; buttons satisfy Phase 3 scope with lower implementation risk. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] |
| Direct Prisma in route/service modules | New repository framework | Existing code uses service functions plus Prisma; adding a repository framework is unnecessary for MVP. [VERIFIED: apps/api/src/modules/trips/trip.service.ts] |
| External travel/search APIs | Third-party city/activity APIs | External APIs are outside scope and forbidden as core dependency; seeded local data already exists. [VERIFIED: AGENTS.md] [VERIFIED: prisma/seed.ts] |

**Installation:** No new packages are required for Phase 3 planning. [VERIFIED: package.json] If implementation discovers a hard requirement, prefer using existing dependencies first and document why the new dependency is unavoidable. [VERIFIED: AGENTS.md]

```bash
# No package install expected for Phase 3.
```

**Version verification:** Versions above were checked with `npm view <package> version` and package publish times were checked from `npm view <package> time --json` on 2026-05-15. [VERIFIED: npm registry]

## Architecture Patterns

### System Architecture Diagram

```text
Authenticated browser route
  |
  |-- /trips/:tripId/build ---------------------------+
  |                                                    |
  |      GET /api/itinerary/trips/:tripId              |
  |      POST/PATCH/DELETE /api/trips/:tripId/stops    |
  |      PATCH /api/trips/:tripId/stops/:stopId/reorder|
  |      POST/DELETE /api/stops/:stopId/activities     |
  |                                                    v
  |                                         Express route module
  |                                                    |
  |                                         requireAuth + owner lookup
  |                                                    |
  |                                  Zod validation + DTO construction
  |                                                    |
  |                                      Prisma transaction/query layer
  |                                                    |
  |                             PostgreSQL Trip / TripStop / StopActivity
  |
  |-- /search or /search/cities -----------------------> GET /api/destinations?query&country&region&sort
  |                                                    -> Prisma City filters + indexed fields
  |
  |-- /search/activities or activity tab --------------> GET /api/activities?query&category&cost&duration&cityId
  |                                                    -> Prisma Activity filters + City include
  |
  |-- /trips/:tripId/itinerary ------------------------> GET /api/itinerary/trips/:tripId
                                                       -> Browser groups by day/city and renders read-only timeline
```

### Recommended Project Structure

```text
apps/api/src/modules/
├── itinerary/
│   ├── itinerary.routes.ts      # owned itinerary aggregate, stop CRUD, reorder, assignment routes
│   ├── itinerary.schemas.ts     # Zod body/query schemas for stops and stop activities
│   └── itinerary.service.ts     # Prisma ownership checks, stop position/date logic, DTOs
├── activities/
│   ├── activities.routes.ts     # database-backed activity search
│   └── activities.schemas.ts    # activity query filters
└── destinations/
    └── destinations.routes.ts   # extend beyond recommended endpoint for city search

apps/web/src/pages/
├── ItineraryBuilderPage.tsx     # builder vertical slice UI
├── ItineraryViewPage.tsx        # read-only day/city grouped timeline
└── SearchPage.tsx               # city/activity search tabs or split routes

apps/web/src/components/itinerary/
├── StopCard.tsx                 # specialized card around SurfaceCard styling
├── InlineActivityPicker.tsx     # scoped activity search inside stop card
├── ActivityBlock.tsx            # reusable assigned/search result block
└── DaySelector.tsx              # itinerary day pills/toggle affordance

apps/web/src/styles/
└── phase3.css                   # builder/search/itinerary layout and responsive rules
```

This structure follows existing domain module separation in `apps/api/src/modules` and existing page/component patterns in `apps/web/src`. [VERIFIED: apps/api/src/app.ts] [VERIFIED: apps/web/src/pages/MyTripsPage.tsx]

### Pattern 1: Ownership-Safe Itinerary Aggregate

**What:** Query a trip by `{ id: tripId, ownerId }`, include ordered stops, city metadata, and ordered stop activities with their activity records, then return only client-needed DTO fields. [VERIFIED: apps/api/src/modules/trips/trip.service.ts] [VERIFIED: prisma/schema.prisma]

**When to use:** Use for both builder initial load and read-only itinerary view to keep both pages consistent. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md]

**Example:**
```typescript
// Source: prisma/schema.prisma + existing trip.service.ts ownership pattern
const trip = await prisma.trip.findFirst({
  where: { id: tripId, ownerId },
  include: {
    stops: {
      orderBy: { position: "asc" },
      include: {
        city: true,
        stopActivities: {
          orderBy: [{ plannedDate: "asc" }, { position: "asc" }],
          include: { activity: true }
        }
      }
    }
  }
});
if (!trip) throw apiError("NOT_FOUND", "Trip not found.");
```

### Pattern 2: Case-Insensitive Database Search with Bounded Results

**What:** Use Prisma `contains` with `mode: "insensitive"` for PostgreSQL text matching, combine filters with `AND`/`OR`, order predictably, and limit results. [CITED: https://github.com/prisma/web/blob/main/apps/docs/content/docs/orm/reference/prisma-client-reference.mdx] [VERIFIED: prisma/schema.prisma]

**When to use:** Use for city search (`name`, `country`) and activity search (`name`, `description`, optional joined `city.name`) when serving the search page and inline picker. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md]

**Example:**
```typescript
// Source: Context7 Prisma docs for mode: "insensitive"
const cities = await prisma.city.findMany({
  where: {
    ...(query ? {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { country: { contains: query, mode: "insensitive" } }
      ]
    } : {}),
    ...(country ? { country } : {}),
    ...(region ? { region } : {})
  },
  orderBy: [{ popularityScore: "desc" }, { name: "asc" }],
  take: 24
});
```

### Pattern 3: Transactional Reorder to Preserve Unique Positions

**What:** Reassign stop positions atomically so `@@unique([tripId, position])` is never left in a broken final state. [VERIFIED: prisma/schema.prisma]

**When to use:** Use when implementing move up/down. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md]

**Example:**
```typescript
// Source: prisma/schema.prisma unique stop position constraint
await prisma.$transaction(async (tx) => {
  const stops = await tx.tripStop.findMany({
    where: { tripId },
    orderBy: { position: "asc" },
    select: { id: true, position: true }
  });

  // Compute next ordered IDs in memory, then write positions.
  await Promise.all(nextOrderedIds.map((id, index) =>
    tx.tripStop.update({ where: { id }, data: { position: index + 1 } })
  ));
});
```

**Planning warning:** Because the schema has a unique `(tripId, position)` constraint, direct pairwise swaps can conflict depending on database constraint timing; a safer implementation can use a two-phase temporary offset or delete/recreate only when acceptable. [VERIFIED: prisma/schema.prisma] [ASSUMED]

### Pattern 4: React Fetch Effects with Stale Response Guard

**What:** Fetch data in `useEffect` with cleanup to ignore stale responses when query/filter dependencies change. [CITED: https://github.com/reactjs/react.dev/blob/main/src/content/reference/react/useEffect.md]

**When to use:** Use for search pages and inline activity pickers, especially with 300ms debounce. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md]

**Example:**
```typescript
// Source: React official docs useEffect cleanup pattern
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
}, [paramsKey]);
```

### Anti-Patterns to Avoid

- **Client-only mock itinerary data:** It would violate the database-backed requirement and judge expectation for dynamic relational data. [VERIFIED: AGENTS.md] [VERIFIED: .planning/REQUIREMENTS.md]
- **Deleting `Activity` when removing from a stop:** Activities are global seeded records; remove only the `StopActivity` assignment. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [VERIFIED: prisma/schema.prisma]
- **Skipping trip ownership checks because frontend routes are private:** Backend must enforce ownership on every trip/stop/activity mutation. [VERIFIED: AGENTS.md] [VERIFIED: apps/api/src/modules/trips/trip.service.ts]
- **Adding drag-and-drop or calendar grid:** Both are outside locked Phase 3 decisions; use chevrons and grouped list/flat toggle. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md]
- **Introducing shadcn/Tailwind/router dependencies for UI convenience:** The UI spec explicitly says continue custom primitives and CSS tokens. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md]

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Request validation | Manual `if` validation scattered across handlers | Zod schemas with existing `validateBody` and `safeParse` for query params | Existing backend already standardizes validation through Zod and structured errors. [VERIFIED: apps/api/src/middleware/validate.ts] [VERIFIED: apps/api/src/modules/trips/trips.routes.ts] |
| Database search | In-memory filtering of all cities/activities in the browser | Prisma `findMany` with filtered `where`, `orderBy`, and `take` | Requirements demand database-backed search and schema includes supporting indexes. [VERIFIED: .planning/REQUIREMENTS.md] [VERIFIED: prisma/schema.prisma] |
| Auth/ownership | Client-side checks or hidden buttons | `requireAuth` plus `ownerId` trip lookup on backend | Private trip existence should not leak and existing APIs use owner-scoped lookup. [VERIFIED: .planning/STATE.md] [VERIFIED: apps/api/src/modules/trips/trip.service.ts] |
| Reorder UI | Custom drag-and-drop physics | Move up/down chevron buttons | Locked decision simplifies MVP implementation and improves keyboard accessibility. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| Date/currency formatting | Custom string formatting utilities | Native `Intl.DateTimeFormat` and `Intl.NumberFormat` | Existing Phase 2 pages already use these built-ins. [VERIFIED: apps/web/src/pages/MyTripsPage.tsx] |
| Icons | Custom SVG icon set | `lucide-react` | UI spec and current app already use lucide line icons. [VERIFIED: apps/web/package.json] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |

**Key insight:** The hard parts of Phase 3 are authorization, relational consistency, and UI-state integration, not library selection; use existing stack capabilities rather than adding dependencies. [VERIFIED: AGENTS.md] [VERIFIED: apps/api/src/modules/trips/trip.service.ts] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md]

## Common Pitfalls

### Pitfall 1: Requirement Mentions Stop Notes/Description But Schema Does Not

**What goes wrong:** Planner adds UI/API fields for stop notes or description without schema support. [VERIFIED: .planning/REQUIREMENTS.md] [VERIFIED: prisma/schema.prisma]  
**Why it happens:** ITIN-01 says notes/description, but `TripStop` has no `description` or `notes` field; notes are modeled separately as `TripNote`, and Phase 5 covers notes. [VERIFIED: .planning/REQUIREMENTS.md] [VERIFIED: prisma/schema.prisma]  
**How to avoid:** Treat stop notes/description as a planning decision: either intentionally add a small nullable `description` field with migration, or document it as deferred because notes are Phase 5. [ASSUMED]  
**Warning signs:** Stop form includes notes but API silently drops it, or TypeScript DTO has fields not persisted. [ASSUMED]

### Pitfall 2: Reorder Violates Unique `(tripId, position)` Constraint

**What goes wrong:** Updating stop A from position 1 to 2 before moving stop B from 2 to 1 can conflict with the unique index. [VERIFIED: prisma/schema.prisma]  
**Why it happens:** Position is uniquely constrained per trip. [VERIFIED: prisma/schema.prisma]  
**How to avoid:** Use a transaction with temporary offset positions or carefully ordered updates; verify with a seeded trip containing at least three stops. [ASSUMED]  
**Warning signs:** Reorder works with two stops in memory but throws database unique constraint errors during API calls. [ASSUMED]

### Pitfall 3: Activity Assignment Crosses Trip Ownership or City Scope

**What goes wrong:** User can assign an activity to a stop that belongs to another user, or assign a city-mismatched activity through direct API calls. [VERIFIED: AGENTS.md] [VERIFIED: prisma/schema.prisma]  
**Why it happens:** Frontend scoped picker is not a security boundary. [VERIFIED: AGENTS.md]  
**How to avoid:** Backend should look up stop through `TripStop -> Trip.ownerId` and validate `Activity.cityId === TripStop.cityId` for inline stop assignment. [VERIFIED: prisma/schema.prisma] [ASSUMED]  
**Warning signs:** API route uses only `stopId` and `activityId` without joining `Trip.ownerId`. [ASSUMED]

### Pitfall 4: Itinerary Day Grouping Uses Stop Position Instead of Dates

**What goes wrong:** Activities appear under incorrect days when planned dates differ from stop order. [VERIFIED: prisma/schema.prisma]  
**Why it happens:** `TripStop.position`, `TripStop.arrivalDate`, and `StopActivity.plannedDate` are distinct fields. [VERIFIED: prisma/schema.prisma]  
**How to avoid:** Use dates for day grouping, city/stops for section headers, and position for ordering stops. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [VERIFIED: prisma/schema.prisma]  
**Warning signs:** Day selector labels do not match trip start/end dates or planned activity dates. [ASSUMED]

### Pitfall 5: Search Results Are Not Bounded or Indexed-Conscious

**What goes wrong:** Search endpoints fetch too many rows or filter client-side. [VERIFIED: AGENTS.md]  
**Why it happens:** Seed data is small, hiding performance issues. [VERIFIED: prisma/seed.ts]  
**How to avoid:** Use server-side `where`, `orderBy`, and `take` limits; for MVP, 24 results is enough for city/activity lists. [CITED: https://context7.com/prisma/web/llms.txt] [ASSUMED]  
**Warning signs:** API endpoint returns all activities and frontend filters with `.filter()`. [ASSUMED]

### Pitfall 6: Dynamic Routes Are Not Recognized by Existing Path Switch

**What goes wrong:** `/trips/demo-trip/build` redirects to `/dashboard` because `App.tsx` only recognizes static paths. [VERIFIED: apps/web/src/App.tsx]  
**Why it happens:** The current app uses a manual route whitelist instead of a router dependency. [VERIFIED: apps/web/src/App.tsx]  
**How to avoid:** Add a small path parser for `/trips/:tripId/build`, `/trips/:tripId/itinerary`, and `/search` variants. [VERIFIED: apps/web/src/routes/routeInventory.ts] [ASSUMED]  
**Warning signs:** Route inventory lists Phase 3 paths, but `App.tsx` does not render pages for dynamic URLs. [VERIFIED: apps/web/src/routes/routeInventory.ts] [VERIFIED: apps/web/src/App.tsx]

## Code Examples

### Zod Query Validation for Search

```typescript
// Source: Zod docs via Context7 + existing trip.schemas.ts pattern
export const activitySearchQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  cityId: z.string().trim().optional(),
  category: z.enum(["CULTURE", "FOOD", "NATURE", "ADVENTURE", "SHOPPING", "WELLNESS", "NIGHTLIFE", "TRANSIT"]).optional(),
  minCost: z.coerce.number().min(0).optional(),
  maxCost: z.coerce.number().min(0).optional(),
  minDuration: z.coerce.number().int().min(0).optional(),
  maxDuration: z.coerce.number().int().min(0).optional()
}).refine((input) => !input.maxCost || !input.minCost || input.maxCost >= input.minCost, {
  path: ["maxCost"],
  message: "Max cost must be greater than min cost."
});
```

### Activity Assignment Service Guard

```typescript
// Source: schema ownership relationships in prisma/schema.prisma
const stop = await prisma.tripStop.findFirst({
  where: { id: stopId, trip: { ownerId } },
  select: { id: true, cityId: true, arrivalDate: true, departureDate: true }
});
if (!stop) throw apiError("NOT_FOUND", "Stop not found.");

const activity = await prisma.activity.findFirst({
  where: { id: activityId, cityId: stop.cityId },
  select: { id: true }
});
if (!activity) throw apiError("VALIDATION_ERROR", "Choose an activity for this stop's city.");
```

### Frontend Dynamic Path Parsing

```typescript
// Source: existing apps/web/src/App.tsx minimal pathname switch
function parseRoute(path: string) {
  const buildMatch = path.match(/^\/trips\/([^/]+)\/build$/);
  if (buildMatch) return { name: "itineraryBuilder" as const, tripId: buildMatch[1] };

  const itineraryMatch = path.match(/^\/trips\/([^/]+)\/itinerary$/);
  if (itineraryMatch) return { name: "itineraryView" as const, tripId: itineraryMatch[1] };

  if (path === "/search" || path === "/search/cities" || path === "/search/activities") {
    return { name: "search" as const };
  }

  return { name: "knownStaticOrFallback" as const };
}
```

## Data Model and API Planning Recommendations

### Data Model Findings

| Model | Phase 3 Fields | Planning Notes |
|-------|----------------|----------------|
| `Trip` | `id`, `ownerId`, `name`, `startDate`, `endDate`, `budgetAmount`, `coverImage` | Use as ownership root and itinerary summary source. [VERIFIED: prisma/schema.prisma] |
| `TripStop` | `tripId`, `cityId`, `position`, `arrivalDate`, `departureDate`, `lodgingName` | Existing fields support stops/date/order/city; no stop description/notes field exists. [VERIFIED: prisma/schema.prisma] |
| `City` | `name`, `country`, `region`, `costIndex`, `popularityScore`, `imageUrl`, `imageAlt` | Supports Phase 3 city search metadata directly. [VERIFIED: prisma/schema.prisma] |
| `Activity` | `cityId`, `name`, `category`, `estimatedCost`, `durationMinutes`, `description`, `imageUrl` | Supports Phase 3 activity search filters and result cards. [VERIFIED: prisma/schema.prisma] |
| `StopActivity` | `stopId`, `activityId`, `plannedDate`, `startTime`, `position`, `notes` | Supports assignment-specific date/time/order and assignment notes. [VERIFIED: prisma/schema.prisma] |

### Recommended API Surface

| Method | Path | Purpose | Auth/Validation |
|--------|------|---------|-----------------|
| GET | `/api/itinerary/trips/:tripId` | Load owned trip aggregate for builder and itinerary view | `requireAuth`, owner-scoped trip lookup. [VERIFIED: apps/api/src/modules/trips/trips.routes.ts] |
| POST | `/api/itinerary/trips/:tripId/stops` | Add city stop with default or provided dates | Validate `cityId`, date strings, optional position; verify trip ownership and city exists. [VERIFIED: prisma/schema.prisma] |
| PATCH | `/api/itinerary/trips/:tripId/stops/:stopId` | Edit stop city/date range | Validate date range inside trip range; verify stop belongs to owned trip. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] |
| DELETE | `/api/itinerary/trips/:tripId/stops/:stopId` | Delete stop and cascade assignments | Confirm ownership; rely on Prisma cascade for `StopActivity`. [VERIFIED: prisma/schema.prisma] |
| PATCH | `/api/itinerary/trips/:tripId/stops/:stopId/reorder` | Move stop up/down or set position | Transactional position rewrite. [VERIFIED: prisma/schema.prisma] |
| POST | `/api/itinerary/stops/:stopId/activities` | Assign activity to a stop | Validate owned stop, matching activity city, plannedDate, startTime, position. [VERIFIED: prisma/schema.prisma] |
| DELETE | `/api/itinerary/stops/:stopId/activities/:assignmentId` | Remove assignment | Delete `StopActivity` only after ownership check. [VERIFIED: prisma/schema.prisma] |
| GET | `/api/destinations` | Search/filter cities | Extend existing destinations module; use query validation. [VERIFIED: apps/api/src/modules/destinations/destinations.routes.ts] |
| GET | `/api/activities` | Search/filter activities | Replace current 501 stub. [VERIFIED: apps/api/src/modules/activities/activities.routes.ts] |

## UI Dependencies and Planning Recommendations

| Screen | Required Components | Data Dependencies | Planning Notes |
|--------|---------------------|-------------------|----------------|
| Builder | `StopCard`, `InlineActivityPicker`, `ActivityBlock`, summary panel | `GET /api/itinerary/trips/:tripId`, `GET /api/activities?cityId=...`, stop/assignment mutations | Build as the first UI vertical slice after backend aggregate to expose core value quickly. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| Itinerary View | Hero/header, `DaySelector`, grouped timeline, flat/list toggle | Same itinerary aggregate as builder | Reuse DTO and activity block component, but omit edit controls. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| City Search | Search input, filter chips/selects, city cards | `GET /api/destinations` plus optional trip context for add-to-trip | Support add-to-trip only when trip context is known; otherwise route back to a trip. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| Activity Search | Search input, category/cost/duration filters, activity cards | `GET /api/activities`, optional stop context for add-to-stop | Inline picker is compact and city-scoped; global search requires target stop before assignment. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] |
| My Trips integration | Add `Edit itinerary` action | Trip card IDs from existing `/api/trips` | Existing `MyTripsPage` has view/edit/delete controls but no itinerary action yet. [VERIFIED: apps/web/src/pages/MyTripsPage.tsx] |

## State of the Art

| Old Approach | Current Project Approach | When Changed / Evidence | Impact |
|--------------|--------------------------|--------------------------|--------|
| Add a routing dependency for app routes | Minimal browser pathname switch | Phase 2 decision in STATE and current `App.tsx`. [VERIFIED: .planning/STATE.md] [VERIFIED: apps/web/src/App.tsx] | Planner should extend path parsing, not install React Router. |
| Mock-only destination/activity UI | Seeded PostgreSQL-backed city/activity data | Seed file includes 5 cities and 12 activities. [VERIFIED: prisma/seed.ts] | Search pages must call APIs, not local arrays. |
| Modal activity picker | Inline scoped picker in stop card | Locked Phase 3 decision and UI contract. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md] | Planner should allocate component work inside builder page. |
| Literal calendar itinerary | Grouped day/city list plus optional flat toggle | Locked Phase 3 decision. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] | Avoid calendar complexity. |
| Drag-and-drop reorder | Chevron move up/down buttons | Locked Phase 3 decision. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] | Reorder task is API transaction + simple UI controls. |

**Deprecated/outdated:**
- External travel APIs for core city/activity discovery are not approved for this project; use seeded local database data. [VERIFIED: AGENTS.md] [VERIFIED: prisma/seed.ts]
- New visual systems or component registries are not approved for Phase 3; use custom primitives and CSS tokens. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md]

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Transactional reorder may need a temporary offset to avoid unique constraint conflicts during pairwise swaps. | Architecture Patterns / Pitfalls | A simpler swap implementation could fail in PostgreSQL when unique constraints are checked per statement. |
| A2 | Stop notes/description should be either intentionally migrated or deferred because Phase 5 owns notes. | Common Pitfalls | Planner may under-satisfy ITIN-01 if judges expect stop notes in Phase 3. |
| A3 | A 24-result limit is adequate for MVP city/activity search. | Common Pitfalls | If seed data grows substantially, pagination may be needed earlier. |
| A4 | Frontend path parser can handle Phase 3 dynamic routes without adding React Router. | Common Pitfalls | If path complexity grows, manual routing may become brittle. |

## Open Questions

1. **Should ITIN-01 stop notes/description trigger a schema migration?**
   - What we know: `TripStop` has no `description` or `notes`; `StopActivity` has `notes`; `TripNote` exists but notes/journal is Phase 5. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/REQUIREMENTS.md]
   - What's unclear: Whether Phase 3 acceptance requires persisted stop-level notes beyond city/date/order. [VERIFIED: .planning/REQUIREMENTS.md]
   - Recommendation: In planning, create an explicit task decision. For MVP, either add `TripStop.description String?` with migration or document notes as deferred to Phase 5 and keep Phase 3 focused on visible stops/activities. [ASSUMED]

2. **Should city and activity search be one `/search` tabbed page or split routes?**
   - What we know: The route inventory currently has `/search`, and context allows `/search` or separate city/activity routes. [VERIFIED: apps/web/src/routes/routeInventory.ts] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md]
   - What's unclear: Which routing shape will be faster for the planner/executor.
   - Recommendation: Use one `/search` page with tabs for MVP, plus query params or internal state for city/activity mode; keep API endpoints separate. [ASSUMED]

3. **Should planned activity date default from stop arrival date or selected day?**
   - What we know: `StopActivity.plannedDate` is required and UI spec allows either day selector or time string simplicity. [VERIFIED: prisma/schema.prisma] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md]
   - What's unclear: Whether builder will expose a dedicated day dropdown per activity.
   - Recommendation: Default `plannedDate` to stop `arrivalDate`, allow a date input constrained to stop arrival/departure, and keep `startTime` as native `type="time"`. [ASSUMED]

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| Node.js | TypeScript/Vite/Express build and dev scripts | ✓ | v24.14.1 | Use installed Node; no fallback needed. [VERIFIED: environment probe] |
| npm | Workspace scripts and package checks | ✓ | 11.11.0 | Use installed npm. [VERIFIED: environment probe] |
| Prisma CLI | Schema validation and client generation | ✓ | 6.19.3 installed; registry current 7.8.0 | Keep project version unless separate upgrade is planned. [VERIFIED: environment probe] [VERIFIED: npm registry] |
| PostgreSQL client tooling (`psql`) | Local DB inspection/manual verification | ✓ | 18.3 | Docker can run DB if local service is absent. [VERIFIED: environment probe] |
| Docker | Local database fallback if needed | ✓ | 29.4.3 | Use direct local PostgreSQL if Docker unavailable. [VERIFIED: environment probe] |
| Browser/Chrome | Visual UAT | Unknown | — | Previous state documents missing local Chrome/Chromium as a bounded UAT gap. [VERIFIED: .planning/STATE.md] |

**Missing dependencies with no fallback:** None identified for planning. [VERIFIED: environment probe]

**Missing dependencies with fallback:** Browser UAT may remain blocked if Chrome/Chromium is absent; use build/typecheck/API verification and document visual review evidence if browser remains unavailable. [VERIFIED: .planning/STATE.md]

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | No dedicated unit/integration test framework detected; validation currently uses TypeScript build plus Prisma schema validation. [VERIFIED: package.json] [VERIFIED: glob search for test/config files] |
| Config file | none — no Vitest/Jest/Playwright config files detected. [VERIFIED: glob search for test/config files] |
| Quick run command | `npm run typecheck --workspaces --if-present` — completed successfully during research. [VERIFIED: environment probe] |
| Full suite command | `npm run verify` — runs build and `prisma validate` per root package script. [VERIFIED: package.json] |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| ITIN-01 | Add/edit itinerary stop with city/date/order | API smoke + typecheck | `npm run typecheck --workspaces --if-present` plus manual/API call after implementation | ❌ Wave 0 |
| ITIN-02 | Reorder stops and persist contiguous positions | API smoke + DB verification | `npm run typecheck --workspaces --if-present` plus API reorder script/manual curl | ❌ Wave 0 |
| ITIN-03 | Assign activity with planned date/time and display cost/duration/category | API smoke + UI verification | `npm run typecheck --workspaces --if-present` plus API assignment script/manual curl | ❌ Wave 0 |
| ITIN-04 | Render itinerary grouped by day/city | UI/source verification | `npm run typecheck --workspaces --if-present` | ❌ Wave 0 |
| ITIN-05 | Toggle grouped/flat mode affordance | UI/source verification | `npm run typecheck --workspaces --if-present` | ❌ Wave 0 |
| SRCH-01 | Database-backed city search | API smoke | `npm run typecheck --workspaces --if-present` plus GET `/api/destinations` | ❌ Wave 0 |
| SRCH-02 | City country/region/cost/popularity filters | API smoke | `npm run typecheck --workspaces --if-present` plus filtered GET `/api/destinations` | ❌ Wave 0 |
| SRCH-03 | Add city from search to trip | API + UI smoke | `npm run typecheck --workspaces --if-present` plus POST stop API | ❌ Wave 0 |
| SRCH-04 | Database-backed activity search | API smoke | `npm run typecheck --workspaces --if-present` plus GET `/api/activities` | ❌ Wave 0 |
| SRCH-05 | Activity type/cost/duration filters | API smoke | `npm run typecheck --workspaces --if-present` plus filtered GET `/api/activities` | ❌ Wave 0 |
| SRCH-06 | Add/remove activities for a trip stop | API smoke | `npm run typecheck --workspaces --if-present` plus POST/DELETE stop activity API | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `npm run typecheck --workspaces --if-present` [VERIFIED: environment probe]
- **Per wave merge:** `npm run verify` [VERIFIED: package.json]
- **Phase gate:** Full suite green plus manual/API smoke checklist for add stop, reorder, search cities, search activities, assign/remove activity, itinerary view toggle. [VERIFIED: .planning/REQUIREMENTS.md] [ASSUMED]

### Wave 0 Gaps

- [ ] Add lightweight API smoke verification script or documented curl checklist for Phase 3 endpoints because no test framework is present. [VERIFIED: glob search for test/config files] [ASSUMED]
- [ ] Add fixture/seed expectations for demo trip `demo-trip-spring-cities`, seeded cities, and seeded activities if automated smoke checks are created. [VERIFIED: prisma/seed.ts]
- [ ] If time permits, add a minimal test framework in a later quality phase rather than blocking MVP Phase 3 on full test infrastructure. [VERIFIED: .planning/ROADMAP.md] [ASSUMED]

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | yes | All Phase 3 private endpoints use existing `requireAuth`; frontend private routes redirect unauthenticated users. [VERIFIED: apps/api/src/middleware/auth.ts] [VERIFIED: apps/web/src/App.tsx] |
| V3 Session Management | yes | Continue existing httpOnly cookie session pattern from Phase 2; do not store tokens in localStorage/sessionStorage. [VERIFIED: .planning/ROADMAP.md] |
| V4 Access Control | yes | Query trip/stop mutations through `Trip.ownerId` and return `NOT_FOUND` for missing/non-owned trip resources. [VERIFIED: apps/api/src/modules/trips/trip.service.ts] [VERIFIED: .planning/STATE.md] |
| V5 Input Validation | yes | Use Zod schemas for bodies/query parameters and existing structured validation errors. [VERIFIED: apps/api/src/middleware/validate.ts] [CITED: https://context7.com/colinhacks/zod/llms.txt] |
| V6 Cryptography | no new crypto | Phase 3 does not add cryptographic features; keep existing auth crypto unchanged. [VERIFIED: .planning/STATE.md] |
| V7 Error Handling and Logging | yes | Use `apiError`, `asyncRoute`, and centralized `errorMiddleware` instead of raw stack traces. [VERIFIED: apps/api/src/shared/apiResponse.ts] [VERIFIED: apps/api/src/app.ts] |
| V13 API and Web Service | yes | Keep consistent `{ data }` / `{ error }` response shape and validate all API inputs. [VERIFIED: .planning/ROADMAP.md] [VERIFIED: apps/api/src/shared/apiResponse.ts] |

### Known Threat Patterns for Traveloop Phase 3

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| IDOR on trip/stop/activity assignment | Elevation of privilege / Information disclosure | Backend owner-scoped trip/stop queries for every mutation. [VERIFIED: AGENTS.md] [VERIFIED: apps/api/src/modules/trips/trip.service.ts] |
| Data tampering with planned dates outside trip range | Tampering | Validate stop dates inside trip date range and assignment date inside stop range. [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md] [ASSUMED] |
| Activity assignment to wrong city | Tampering | Verify `activity.cityId === stop.cityId` on assignment route. [VERIFIED: prisma/schema.prisma] [ASSUMED] |
| Search query abuse / expensive unbounded results | Denial of service | Trim/max query length, bounded `take`, indexed filters. [VERIFIED: apps/api/src/modules/trips/trip.schemas.ts] [VERIFIED: prisma/schema.prisma] |
| Private trip detail leakage via search or itinerary | Information disclosure | Search may return global city/activity data, but itinerary endpoints must require auth and ownership. [VERIFIED: prisma/schema.prisma] [VERIFIED: AGENTS.md] |

## Sources

### Primary (HIGH confidence)

- `.planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md` — locked user decisions, scope, routes, data model guidance, deferred items. [VERIFIED]
- `.planning/phases/03-itinerary-builder-view-search/03-UI-SPEC.md` — Phase 3 visual, layout, interaction, accessibility, copy, and implementation contracts. [VERIFIED]
- `.planning/REQUIREMENTS.md` — Phase requirement IDs and acceptance wording. [VERIFIED]
- `.planning/ROADMAP.md` — Phase goal, success criteria, and vertical-slice scope. [VERIFIED]
- `.planning/STATE.md` — prior decisions and current project status. [VERIFIED]
- `AGENTS.md` — project constraints and stack restrictions. [VERIFIED]
- `prisma/schema.prisma` — relational schema, enums, indexes, cascades. [VERIFIED]
- `prisma/seed.ts` — seeded demo cities, activities, trip stops, and stop activities. [VERIFIED]
- `apps/api/src/modules/trips/*`, `apps/api/src/shared/*`, `apps/api/src/middleware/*` — established API patterns. [VERIFIED]
- `apps/web/src/App.tsx`, `apps/web/src/api/client.ts`, `apps/web/src/pages/MyTripsPage.tsx`, `apps/web/src/routes/routeInventory.ts` — established frontend routing/API/page patterns. [VERIFIED]
- Context7 `/prisma/web` docs — Prisma case-insensitive search and pagination patterns. [CITED: https://github.com/prisma/web/blob/main/apps/docs/content/docs/orm/reference/prisma-client-reference.mdx]
- Context7 `/colinhacks/zod` docs — Zod object schemas, parse/safeParse, type inference. [CITED: https://context7.com/colinhacks/zod/llms.txt]
- Context7 `/reactjs/react.dev` docs — `useEffect` network cleanup and controlled input patterns. [CITED: https://github.com/reactjs/react.dev/blob/main/src/content/reference/react/useEffect.md]
- Context7 `/expressjs/express` docs — route parameters, middleware, and error handling. [CITED: https://context7.com/expressjs/express/llms.txt]
- npm registry — current package versions and publish dates for Prisma, Zod, Express, React, Vite, and lucide-react. [VERIFIED: npm registry]

### Secondary (MEDIUM confidence)

- Environment probes for Node/npm/Prisma/PostgreSQL/Docker availability. [VERIFIED: environment probe]

### Tertiary (LOW confidence)

- Assumptions in the Assumptions Log that require planner/user confirmation before becoming locked implementation decisions. [ASSUMED]

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — project package files, npm registry, and existing code patterns were verified. [VERIFIED: package.json] [VERIFIED: npm registry]
- Architecture: HIGH — schema relationships, API patterns, UI routes, and context decisions were verified in repo files. [VERIFIED: prisma/schema.prisma] [VERIFIED: apps/api/src/modules/trips/trip.service.ts] [VERIFIED: .planning/phases/03-itinerary-builder-view-search/03-CONTEXT.md]
- Pitfalls: MEDIUM — schema/UI mismatches are verified, but reorder implementation details and UX defaults include assumptions to validate during planning. [VERIFIED: prisma/schema.prisma] [ASSUMED]
- Validation: MEDIUM — commands and lack of test configs are verified, but exact smoke-test files/checklists remain a planning choice. [VERIFIED: package.json] [ASSUMED]
- Security: HIGH for auth/ownership/input validation patterns; MEDIUM for specific new assignment/date guard details until implemented. [VERIFIED: apps/api/src/middleware/auth.ts] [VERIFIED: apps/api/src/modules/trips/trip.service.ts] [ASSUMED]

**Research date:** 2026-05-15  
**Valid until:** 2026-06-14 for project-specific architecture; 2026-05-22 for npm latest-version comparisons because frontend/ORM packages are fast-moving. [ASSUMED]
