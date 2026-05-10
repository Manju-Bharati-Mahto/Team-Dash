# Phase 2: Login, Dashboard, Create Trip, My Trips - Context

**Gathered:** 2026-05-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 2 delivers authenticated user access plus the first complete trip-management loop: users can sign up/log in, stay authenticated across refresh, log out, see a database-backed dashboard, create a trip, and manage only their owned trips from the My Trips page.

This phase covers the supplied login/signup, registration, dashboard/home, create-trip, and my-trips visuals. It must not build itinerary stops, activity assignment, budget editing, packing, public sharing, profile/settings, notes, admin analytics, OAuth, or external itinerary generation.

</domain>

<decisions>
## Implementation Decisions

### Visual Source Of Truth
- **D-01:** Visual design decisions are not user-choice gray areas for this phase. Downstream agents must follow the supplied visual UI page images as the exact layout references, use the SVG wireframe for flow/page structure, and use the brand DNA image for consistency.
- **D-02:** The prompt referenced `brand-dna-2.png`, `02-dashboard-home.png`, `03-create-trip.png`, and `04-my-trips.png`, but those exact filenames do not exist in the workspace. Use the actual matching files listed in `<canonical_refs>`.
- **D-03:** For Phase 2 pages, preserve the Traveloop visual language already established in Phase 1: off-white surfaces, dark olive primary actions, refined travel imagery, Playfair Display-style headings, Inter-style body text, rounded controls/cards, subtle borders, and clean line icons.

### Authentication
- **D-04:** Implement email/password authentication only. Do not implement social login or show a working Google/OAuth flow in Phase 2.
- **D-05:** If the login page visually needs the social-login area from the reference image, it should be omitted or adapted without implying Google login is available. No disabled OAuth feature should distract from the hackathon core.
- **D-06:** Use the recommended secure session approach: httpOnly cookie-based session persistence, with the visual "Remember me" checkbox extending the session duration.
- **D-07:** Passwords must be hashed securely and never stored in plaintext. Seed/demo placeholder hashes from Phase 1 must be replaced or made compatible with the real Phase 2 password flow.

### Dashboard And Create Trip
- **D-08:** Dashboard/home should match the supplied visual hierarchy while wiring the sections to real database-backed data: user-specific owned trips, seeded recommended destinations/cities, quick trip creation, and budget-highlight placeholders where later budget features are not yet implemented.
- **D-09:** Create Trip should persist only fields supported by the existing schema in Phase 2: trip name, destination/place represented through existing data where practical, start date, end date, description/summary where an existing field can safely support it or planner identifies a minimal schema-compatible path, and optional cover image metadata.
- **D-10:** Do not expand the schema in Phase 2 solely for visual fields like `travelStyle` or `travelers`. Those may appear only as non-persisted visual controls if needed to match the supplied image, but saved trip data should stay aligned with the existing Prisma schema unless the planner identifies a required small compatibility change.
- **D-11:** The create-trip primary action should stick to the hackathon requirement: create/save a trip. The visual "Generate itinerary" concept must not introduce AI/external itinerary generation; if retained for visual fidelity, it creates a draft trip and moves the user into the normal trip flow.

### My Trips Ownership And Actions
- **D-12:** My Trips must list only the authenticated user's owned trips, grouped or filterable by ongoing, upcoming, and completed states as required.
- **D-13:** View, edit, and delete actions should all work in Phase 2, with backend ownership checks and a delete confirmation. Edit can use a create-trip-style form or modal if that best matches the existing app structure and supplied visuals.
- **D-14:** Private API routes must enforce authentication and trip ownership. A user must not be able to view, edit, or delete another user's trip by guessing an id.

### States And Validation
- **D-15:** Add validation, loading states, empty states, and error states for all four Phase 2 pages and their API calls.
- **D-16:** Empty/error copy should stay warm and practical in the Traveloop brand voice, without adding explanatory in-app tutorial text or new screens.

### the agent's Discretion
- The agent may choose exact endpoint shapes, auth/session library, service/repository boundaries, and frontend state/data-fetching pattern as long as they follow existing Phase 1 conventions, use httpOnly cookies, preserve structured API responses, and maintain validation/authorization.
- The agent may decide whether the create/edit trip UI is a full route, modal, or reused page pattern based on the current React/Vite structure and the supplied visuals.
- The agent may choose how to derive dashboard budget placeholders from existing trip budget/expense data, provided Phase 2 does not build full Phase 4 budget editing.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Planning
- `.planning/PROJECT.md` — Project constraints, source-of-truth rules, core value, active Phase 2 requirements, and no-BaaS/no-extra-screen boundaries.
- `.planning/REQUIREMENTS.md` — AUTH-01 through AUTH-05 and TRIP-01 through TRIP-05 are the locked Phase 2 requirements.
- `.planning/ROADMAP.md` — Phase 2 goal, success criteria, covered screens, and phase boundary.
- `.planning/phases/01-foundation-database/01-CONTEXT.md` — Phase 1 stack, schema, API, seed, and visual foundation decisions to carry forward.

### Supplied Hackathon Inputs
- `hackathon-inputs/problem-statement/Traveloop.pdf` — Defines login/signup, dashboard/home, create trip, my trips, relational database expectation, and hackathon scope.
- `hackathon-inputs/wireframes/Untitled-2026-05-10-0855.svg` — Actual workspace SVG wireframe file. The prompt called this `Traveloop-8-hours.svg`; use this available file for flow/page structure.
- `hackathon-inputs/ui-brand-dna/brand-dna-1.png` — Brand DNA, color palette, typography, components, tone, and interaction feel. The prompt also named `brand-dna-2.png`, but no such file exists in the workspace.
- `hackathon-inputs/visual-ui-pages/01-login-signup.png` — Login visual reference.
- `hackathon-inputs/visual-ui-pages/02-registration.png` — Registration/signup visual reference.
- `hackathon-inputs/visual-ui-pages/03-Main-Landing-Page.png` — Dashboard/home visual reference. The prompt called this `02-dashboard-home.png`.
- `hackathon-inputs/visual-ui-pages/04-Create-a-new-Trip.png` — Create trip visual reference. The prompt called this `03-create-trip.png`.
- `hackathon-inputs/visual-ui-pages/06-User-Trip-Listing.png` — My Trips visual reference. The prompt called this `04-my-trips.png`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `apps/web/src/components/AppShell.tsx` — Existing shell with wordmark, top nav, notification/profile icon buttons, and route inventory integration.
- `apps/web/src/components/PageScaffold.tsx` — Reusable page wrapper for structured page headers and toolbar content.
- `apps/web/src/components/SurfaceCard.tsx` — Simple card primitive for repeated surfaces.
- `apps/web/src/styles/tokens.css` and `apps/web/src/styles/global.css` — Current Traveloop tokens and global styles: page/surface colors, olive accent, typography variables, 8px card radius, buttons, inputs, header, and responsive basics.
- `apps/web/src/routes/routeInventory.ts` — Supplied-only route inventory already maps Phase 2 routes and source images.
- `prisma/schema.prisma` — Existing User, UserProfile, Trip, City, Activity, Expense, PackingItem, PublicShare, SavedDestination, and related models. Trip currently has owner, name, status, start/end dates, budget amount, and cover image.
- `prisma/seed.ts` — Deterministic demo user, cities, activities, and multi-city trip data available for dashboard and My Trips.

### Established Patterns
- Backend is Express + TypeScript, mounted under `/api/*` in `apps/api/src/app.ts`.
- API responses should remain `{ data: ... }` for success and `{ error: { code, message, details } }` for errors.
- Zod validation exists through `validateBody`; shared schema package currently contains a basic `tripNameSchema`.
- Domain route placeholders already exist for `auth`, `users`, `trips`, `destinations`, and others; Phase 2 should replace relevant placeholders with real modules rather than inventing a parallel API structure.
- Prisma is the database access layer; local PostgreSQL is required.

### Integration Points
- Auth work connects to `apps/api/src/modules/auth/auth.routes.ts`, `apps/api/src/modules/users/users.routes.ts`, user/profile models, and API middleware for protected routes.
- Trip work connects to `apps/api/src/modules/trips/trips.routes.ts`, `Trip` ownership indexes, and dashboard/list/create/edit/delete frontend routes.
- Dashboard recommendations can draw from seeded `City` records and owned `Trip` records without external APIs.
- Frontend should replace the Phase 1 foundation probe/inventory landing with actual route-aware pages for `/login`, `/register`, `/dashboard`, `/trips/new`, and `/trips`.

</code_context>

<specifics>
## Specific Ideas

- User explicitly said visual-design-related questions should be answered by looking in `hackathon-inputs/visual-ui-pages/`; do not ask them to choose alternate layouts.
- User selected: no social login, recommended httpOnly cookie session, existing schema only for create-trip persistence, hackathon-appropriate create trip action instead of AI generation, and all My Trips actions functional.
- The supplied create-trip visual includes fields not currently modeled (`travelStyle`, `travelers`) and a "Generate itinerary" label. Treat those as visual references only unless implementation can support them without scope creep or schema expansion.

</specifics>

<deferred>
## Deferred Ideas

- Social login / Google OAuth — out of Phase 2 scope.
- Persisted travel style and travelers fields — defer unless a later phase or explicit requirement adds them.
- AI or external itinerary generation — out of scope for the hackathon core and not required by the problem statement.
- Full budget editing/calculation UI — belongs to Phase 4, though Phase 2 may show dashboard budget placeholders from existing data.

</deferred>

---

*Phase: 2-Login, Dashboard, Create Trip, My Trips*
*Context gathered: 2026-05-10*
