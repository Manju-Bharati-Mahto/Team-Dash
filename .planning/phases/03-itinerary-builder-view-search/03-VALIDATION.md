---
phase: 03
slug: itinerary-builder-view-search
status: ready
nyquist_compliant: true
created: 2026-05-15
updated: 2026-05-19
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Lightweight executable smoke scripts under `tests/e2e/*.test.ts` using `tsx`, `node:assert`, and fetch, plus TypeScript build/typecheck and Prisma validation. |
| **Config file** | none — no Vitest/Jest/Playwright config files detected. |
| **Quick run command** | `npm run typecheck --workspaces --if-present` |
| **Full suite command** | `npm run verify` plus Phase 3 smoke scripts listed below |
| **Estimated runtime** | ~60 seconds for typecheck/build; smoke checks run at task/wave boundaries |

---

## Sampling Rate

- **After every task:** Run the task's `<verify><automated>` command.
- **After every plan wave:** Run `npm run verify` and the smoke script for the completed plan.
- **Before `/gsd-verify-work`:** Full suite must be green and all Phase 3 smoke scripts must pass.
- **Max feedback latency:** 60 seconds for typecheck feedback; smoke checks run at wave/phase boundaries.

---

## Per-Plan Smoke Script Setup Contract

Each plan creates its smoke script in Task 1 as a per-plan setup task, not as a separate Wave 0. Task 1 automated verification must pass immediately after script creation by checking static/source assertions such as file existence, imports, endpoint strings, payload fields, and required assertion targets. Later implementation/UI tasks in the same plan run the full behavioral smoke command once the endpoints and UI contracts have been implemented.

| Script | Created By | Task 1 Static Verify Coverage | Later Behavioral Verify |
|--------|------------|-------------------------------|-------------------------|
| `tests/e2e/03-01-builder.test.ts` | Plan 03-01 Task 1 | File exists; schema contains `TripStop.description`; script references `node:assert`, itinerary aggregate path, POST, PATCH, arrival/departure dates, and description. | Auth, create stop, user-overridden arrival/departure dates, PATCH stop edit for city/date/description, aggregate persistence. |
| `tests/e2e/03-02-search-cities.test.ts` | Plan 03-02 Task 1 | File exists; script references `node:assert`, `/api/destinations`, query/country/region filters, costIndex/popularityScore, itinerary stop POST. | City text search, country/region filters, costIndex/popularity metadata, selected city add-to-trip. |
| `tests/e2e/03-03-timeline.test.ts` | Plan 03-03 Task 1 | File exists; script references `node:assert`, itinerary path, reorder, PATCH, DELETE, position, and `stopActivities`. | Stop reorder, contiguous positions, stop delete, aggregate shape includes `stopActivities` for read-only view. |
| `tests/e2e/03-04-activities.test.ts` | Plan 03-04 Task 1 | File exists; script references `node:assert`, `/api/activities`, cityId, estimatedCost, durationMinutes, category, itinerary assignment path, POST, DELETE, plannedDate, and startTime. | Activity city-scoped search, assignment, plannedDate default to stop arrivalDate, plannedDate range validation, cross-city rejection, DELETE assignment while preserving global Activity. |
| `tests/e2e/03-05-global-search.test.ts` | Plan 03-05 Task 1 | File exists; script references `node:assert`, destinations filters, cost/popularity metadata, activities filters, category, cost ranges, duration ranges, and cityId. | Activity category/cost/duration/city filters, invalid range validation, city filter metadata, bounded results. |

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | ITIN-01 | T-03-01, T-03-02 | Migration-backed stop description and create/edit smoke coverage | Prisma validate + static smoke source assertions | `npx prisma validate && node -e "...assert schema/script tokens..."` | ✅ planned | ⬜ pending |
| 03-01-02 | 01 | 1 | ITIN-01 | T-03-01, T-03-02 | Owned trip stop writes require authenticated owner scope and date validation | API smoke | `npx tsx tests/e2e/03-01-builder.test.ts` | ✅ planned | ⬜ pending |
| 03-01-03 | 01 | 1 | ITIN-01 | T-03-01, T-03-02 | Builder uses owned itinerary API and persisted edits | web build + API smoke | `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-01-builder.test.ts` | ✅ planned | ⬜ pending |
| 03-02-01 | 02 | 2 | SRCH-01, SRCH-02, SRCH-03 | T-03-04, T-03-05 | City search/add-to-trip smoke coverage | Static smoke source assertions | `node -e "...assert script tokens..."` | ✅ planned | ⬜ pending |
| 03-02-02 | 02 | 2 | SRCH-01, SRCH-02 | T-03-04 | City search is bounded and metadata-only | API smoke | `npx tsx tests/e2e/03-02-search-cities.test.ts` | ✅ planned | ⬜ pending |
| 03-02-03 | 02 | 2 | SRCH-03 | T-03-05 | Builder posts selected cityId to owned stop API | web build + API smoke | `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-02-search-cities.test.ts` | ✅ planned | ⬜ pending |
| 03-03-01 | 03 | 3 | ITIN-02, ITIN-04 | T-03-07, T-03-08 | Reorder/delete/timeline smoke coverage | Static smoke source assertions | `node -e "...assert script tokens..."` | ✅ planned | ⬜ pending |
| 03-03-02 | 03 | 3 | ITIN-02 | T-03-07, T-03-08 | Reorder preserves ownership and contiguous positions; delete cascades assignments | web build + API smoke | `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts` | ✅ planned | ⬜ pending |
| 03-03-03 | 03 | 3 | ITIN-04, ITIN-05 | T-03-09 | Read-only itinerary endpoint/UI uses owned aggregate and renders stopActivities | web build + API smoke | `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-03-timeline.test.ts` | ✅ planned | ⬜ pending |
| 03-04-01 | 04 | 4 | ITIN-03, SRCH-06 | T-03-10, T-03-11, T-03-13 | Assignment smoke covers date default/range, cross-city rejection, and delete assignment | Static smoke source assertions | `node -e "...assert script tokens..."` | ✅ planned | ⬜ pending |
| 03-04-02 | 04 | 4 | ITIN-03, SRCH-04, SRCH-06 | T-03-10, T-03-11, T-03-12, T-03-13 | Assignment is owned, city-matched, plannedDate-valid, and deletes only StopActivity | API smoke | `npx tsx tests/e2e/03-04-activities.test.ts` | ✅ planned | ⬜ pending |
| 03-04-03 | 04 | 4 | ITIN-03, SRCH-06 | T-03-10, T-03-11 | Builder and itinerary view render assigned activities and removal controls correctly | web build + API smoke | `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-04-activities.test.ts` | ✅ planned | ⬜ pending |
| 03-05-01 | 05 | 5 | SRCH-02, SRCH-04, SRCH-05 | T-03-14, T-03-15 | Global search filter smoke coverage | Static smoke source assertions | `node -e "...assert script tokens..."` | ✅ planned | ⬜ pending |
| 03-05-02 | 05 | 5 | SRCH-02, SRCH-04, SRCH-05 | T-03-14, T-03-15 | Search filters are validated and bounded | API smoke | `npx tsx tests/e2e/03-05-global-search.test.ts` | ✅ planned | ⬜ pending |
| 03-05-03 | 05 | 5 | SRCH-02, SRCH-04, SRCH-05 | T-03-16 | Dedicated search UI calls real APIs without private data leakage | web build + API smoke | `npm run build --workspace @traveloop/web && npx tsx tests/e2e/03-05-global-search.test.ts` | ✅ planned | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Builder page visually matches supplied layout with two-column stop list and summary panel | ITIN-01, ITIN-02, ITIN-03 | Browser visual UAT may be unavailable locally | Open `/trips/:tripId/build`, verify stop cards, day badges, inline city/activity search, edit fields, and responsive stacking match `03-UI-SPEC.md`. |
| Itinerary view matches supplied day/city grouped timeline and toggle affordance | ITIN-04, ITIN-05 | Visual matching cannot be fully asserted by typecheck | Open `/trips/:tripId/itinerary`, verify day/city headers, assigned activity blocks, cost badges, and grouped/flat toggle behavior. |
| Search page preserves Traveloop visual language | SRCH-01, SRCH-02, SRCH-04, SRCH-05 | Layout/image fidelity requires human review | Open `/search`, verify city/activity tabs, filters, cards, metadata, navigation, and mobile behavior against `03-UI-SPEC.md`. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify commands.
- [x] Sampling continuity: no 3 consecutive tasks without automated verify.
- [x] Per-plan smoke-script setup coverage exists in the revised plans; no separate Wave 0 is claimed.
- [x] No watch-mode flags.
- [x] Feedback latency target remains < 60s for quick checks.
- [x] `nyquist_compliant: true` set because every behavior-adding plan creates or uses concrete smoke checks.

**Approval:** ready for execution
