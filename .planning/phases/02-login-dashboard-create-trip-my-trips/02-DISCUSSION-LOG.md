# Phase 2: Login, Dashboard, Create Trip, My Trips - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-10
**Phase:** 2-Login, Dashboard, Create Trip, My Trips
**Areas discussed:** visual source of truth, social login, session persistence, create trip persistence, create trip action label, My Trips actions

---

## Visual Source Of Truth

| Option | Description | Selected |
|--------|-------------|----------|
| Ask user to choose visual alternatives | Treat layout/style as open design choices. | |
| Use supplied visual UI pages | Resolve visual questions by following `hackathon-inputs/visual-ui-pages/` exactly. | ✓ |
| Let planner invent responsive alternatives | Use visuals only as broad inspiration. | |

**User's choice:** "for all the visual design related questions can be answer by looking in visual-ui-pages dir"
**Notes:** Visual questions are locked to the supplied page images, SVG wireframe, and brand DNA rather than treated as user preference questions.

---

## Social Login

| Option | Description | Selected |
|--------|-------------|----------|
| Placeholder disabled | Show Google/social affordance but disabled. | |
| No social login | Implement email/password only and avoid implying OAuth is available. | ✓ |
| Implement later | Leave an explicit OAuth placeholder for a future phase. | |

**User's choice:** "no social"
**Notes:** No Google/OAuth implementation in Phase 2.

---

## Session Persistence

| Option | Description | Selected |
|--------|-------------|----------|
| httpOnly cookie session with remember-me | Secure cookie session; remember-me extends duration. | ✓ |
| JWT in httpOnly cookie | Token-based session in cookie. | |
| Short-lived cookie only | No remember-me behavior. | |

**User's choice:** "your recommendation"
**Notes:** The recommendation presented was httpOnly cookie-based session persistence with remember-me extending duration.

---

## Create Trip Persistence

| Option | Description | Selected |
|--------|-------------|----------|
| Existing schema only | Persist only fields supported by current Prisma schema/requirements. | ✓ |
| Expand schema now | Add travel style/travelers fields to match visual controls. | |
| Visual-only extras | Show extra controls but do not persist them. | |

**User's choice:** "existing schema only"
**Notes:** Do not expand schema solely for visual fields like travel style or travelers.

---

## Create Trip Action

| Option | Description | Selected |
|--------|-------------|----------|
| Rename to Create trip | Make the primary action literal. | |
| Keep visual label but create draft | Preserve "Generate itinerary" visual if needed, but perform normal trip creation. | ✓ |
| Create trip plus suggestions | Use a create action with suggestion cards below. | |

**User's choice:** "idk stick to hackathon"
**Notes:** Interpreted as following the hackathon requirement: create/save a trip, with no AI or external generation. Exact button label may follow visual fidelity as long as behavior is standard trip creation.

---

## My Trips Actions

| Option | Description | Selected |
|--------|-------------|----------|
| View/edit/delete all functional | Implement all listed actions with ownership checks and delete confirmation. | ✓ |
| View/delete functional, edit if easy | Leave edit partial if needed. | |
| Polished placeholders | Show actions but defer behavior. | |

**User's choice:** "all work"
**Notes:** Phase 2 should implement view, edit, and delete behavior, not just placeholder menus.

---

## the agent's Discretion

- Exact auth/session library, API endpoint shape, frontend state/data-fetching pattern, and create/edit UI reuse are left to the planner/implementer.
- Visual fidelity should be inferred from the supplied image files rather than re-asked.

## Deferred Ideas

- Social login / Google OAuth.
- Persisted travel style and travelers fields.
- AI or external itinerary generation.
- Full budget editing/calculation UI beyond dashboard placeholders.
