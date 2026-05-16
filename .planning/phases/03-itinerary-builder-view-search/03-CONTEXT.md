# Phase 3: Itinerary Builder, Itinerary View, City Search, Activity Search - Context

**Gathered:** 2026-05-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 3 delivers Traveloop's central planning experience: the itinerary builder, itinerary read-only view, city search, and activity search. This is the core value-proposition of the app — the difference between "having a trip" and "planning a trip."

**In scope:**
- Itinerary builder page for editing trip stops (add/remove/reorder, set dates, set city)
- Inline activity assignment to stops (per-stop activity picker)
- Itinerary view page (read-only day/city timeline)
- City search with filters (country, region, cost index, popularity)
- Activity search with filters (type, cost, duration)
- Reordering stops
- Navigation from My Trips → builder → itinerary view

**Out of scope (deferred to later phases):**
- Budget editing (Phase 4) — builder view includes read-only budget badges, not editing
- Stop-level lodging/hotel details (schema has `lodgingName`, but Phase 3 ignores it)
- AI-generated itinerary suggestions or route optimization
- Public sharing (Phase 5)
- Drag-and-drop reordering (Phase 3 uses inputs or manual controls instead)
</domain>

<decisions>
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
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Planning
- `.planning/PROJECT.md` — Project constraints, source-of-truth rules, core value, and high-level decisions.
- `.planning/REQUIREMENTS.md` — Phase 3 requirements (ITIN-01 through ITIN-05, SRCH-01 through SRCH-06).
- `.planning/ROADMAP.md` — Phase 3 goal, success criteria, covered screens, and phase boundary.
- `.planning/phases/01-foundation-database/01-CONTEXT.md` — Phase 1 stack, schema, API, seed, and visual foundation decisions.
- `.planning/phases/02-login-dashboard-create-trip-my-trips/02-CONTEXT.md` — Phase 2 auth, dashboard, create trip, and My Trips decisions (carried forward: session, DTO safety, ownership, visual language).

### Supplied Hackathon Inputs (Visual References)
- `hackathon-inputs/problem-statement/Traveloop.pdf` — Product mission, required features, and relational database expectation.
- `hackathon-inputs/wireframes/Untitled-2026-05-10-0855.svg` — SVG wireframe for flow and page structure.
- `hackathon-inputs/ui-brand-dna/brand-dna-1.png` — Brand DNA, color palette, typography, components, tone, and interaction feel.
- `hackathon-inputs/visual-ui-pages/05-Build-Itenary-Screen.png` — Itinerary builder visual reference. Shows "Section" labels, stop cards, per-stop activity blocks, color-coded day badges, duration/cost labels, add/remove controls, and builder→itinerary navigation.
- `hackathon-inputs/visual-ui-pages/09-Itenary View Screenn with budget section.png` — Itinerary view visual reference. Shows trip header with back button, trip cover image, day selector bar, day/city grouped timeline, transport icon, activity blocks (time slot + image + title + description + cost + image), currency badge, progress section, and read-only layout.
- `hackathon-inputs/visual-ui-pages/08-Activity-Search-Pages-City-Search-Page.png` — Activity search visual reference. Shows a single page (serving both city and activity search): header with back button and trip breadcrumb, search input, city card list, day selector, activity list with image, title, cost, time/duration, add/remove buttons, and tab navigation (Day / Place / Availability).

### Code References
- `prisma/schema.prisma` — TripStop, City, Activity, StopActivity, Trip models with existing fields and indexes.
- `prisma/seed.ts` — Seed data with 5 cities, 12 activities, and a demo trip with stops/activities.
- `apps/api/src/modules/itinerary/itinerary.routes.ts` — Stub route for itinerary. Phase 3 replaces the 501 not-implemented stub.
- `apps/api/src/modules/activities/activities.routes.ts` — Stub route for activities. Phase 3 replaces the 501 not-implemented stub.
- `apps/web/src/components/AppShell.tsx` — App shell with auth-gated navigation and route inventory.
- `apps/web/src/routes/routeInventory.ts` — Phase 3 routes: `/trips/:tripId/build`, `/trips/:tripId/itinerary`, and `/search` (or separate city/activity search routes).
- `apps/web/src/api/client.ts` — API client pattern to carry forward.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `AppShell` — The app shell provides navigation, auth header, and route inventory. Phase 3 may only need to add Phase 3 route links (if not already present) to the phase list.
- `SurfaceCard` — Simple card primitive with rounded corners. Reuse for stop cards and activity blocks.
- `apiRequest<T>()` — API client in `apps/web/src/api/client.ts` with structured response/error handling.
- `AuthContext` — React context for auth state and API calls. Phase 3 pages read from this context.
- `prisma/seed.ts` — Seed data with 5 cities (Kyoto, Barcelona, Reykjavik, Lisbon, Singapore) and 12 activities already available for search.
- `prisma/schema.prisma` — Complete schema with `TripStop`, `City`, `Activity`, and `StopActivity` models. `TripStop` has `position`, `arrivalDate`, `departureDate`, `cityId`, and `tripId`. `StopActivity` has `plannedDate`, `startTime`, `activityId`, and `stopId`.
- `apps/web/src/pages/MyTripsPage.tsx` — Uses a trip list with view/edit/delete. The "more actions" menu and route navigation pattern (`navigateTo` helper) should be reused for the itinerary edit action.
- `apps/api/src/shared/apiResponse.ts` — `success()` and `apiError()` helpers. Use for all backend responses.
- `apps/api/src/middleware/auth.ts` — `requireAuth` middleware. Use for all Phase 3 protected routes.

### Established Patterns
- HTTP method semantics: POST=create, GET=list/read, PATCH=update, DELETE=delete.
- URL shape: `POST /api/trips/:id/stops`, `PATCH /api/trips/:id/stops/:stopId/reorder`, `POST /api/stops/:id/activities`.
- Route structure and naming: use domain-based route modules (e.g., `itinerary.routes.ts`, `activities.routes.ts`).
- Data access: use `PrismaClient` directly in route handlers or a dedicated repository module. Phase 1-2 used direct Prisma in handlers; either is fine as long as it's consistent inside `apps/api`.
- API response shape: `apiRequest('/api/trips/...')` returns `{ data: ... }` on success, `ApiError` on failure.

### Integration Points
- Frontend: add routes for `/trips/:tripId/build` and `/trips/:tripId/itinerary` in the frontend router (pathname switch in `App.tsx`).
- Backend: implement real behavior in `itinerary.routes.ts`, `activities.routes.ts`, and `destinations.routes.ts` (the latter already has a basic `GET /api/destinations/recommended` endpoint that returns seeded cities).
- Data validation: add Zod schemas for stop create/update, activity assignment, and search query params.
- Authorization: enforce trip ownership on all stop and stop-activity queries (same pattern as trips in Phase 2).
- Build the activity search (global) within a search page component and the inline per-stop activity picker as another component.

</code_context>

<specifics>
## Specific Ideas

- builder matches `05-Build-Itenary-Screen.png` with "Section" labels, per-stop activity card groups, and builder-to-view navigation
- Itinerary view matches `09-Itenary View Screenn with budget section.png` with trip header, day selector, and city-timeline grouping
- Search page matches `08-Activity-Search-Pages-City-Search-Page.png` with city card list, search input, day/place/availability tabs, and activity list with cost/time
- User prefers simple solution for reordering (chevrons/buttons vs drag-and-drop) — opted for "move up/move down" buttons
- User prefers inline per-stop activity picker rather than a separate modal
- User prefers auto-default dates that stay within the trip range
- Builder and itinerary view are two separate pages (not a toggle)

</specifics>

<deferred>
## Deferred Ideas

- Drag-and-drop reordering — too complex for a hackathon; simple chevron controls suffice for Phase 3
- Separate "section" data model — keep stops as per-city; routing is implied by sequence
- Budget editing in builder — budget is read-only in Phase 3; full budget CRUD is Phase 4
- Stop-level lodging details — schema has `lodgingName`, but Phase 3 doesn't surface it
- AI itinerary generation — out of scope for the hackathon core

</deferred>

---

*Phase: 3-Itinerary Builder, Itinerary View, City Search, Activity Search*
*Context gathered: 2026-05-14*
