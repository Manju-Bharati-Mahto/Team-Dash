---
phase: 03
slug: itinerary-builder-view-search
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-15
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | No dedicated unit/integration test framework detected; validation uses TypeScript typecheck, workspace build, Prisma schema validation, and Phase 3 smoke checks. |
| **Config file** | none — no Vitest/Jest/Playwright config files detected. |
| **Quick run command** | `npm run typecheck --workspaces --if-present` |
| **Full suite command** | `npm run verify` |
| **Estimated runtime** | ~60 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run typecheck --workspaces --if-present`
- **After every plan wave:** Run `npm run verify`
- **Before `/gsd-verify-work`:** Full suite must be green and Phase 3 smoke checklist must be complete
- **Max feedback latency:** 60 seconds for typecheck feedback; smoke checks run at wave/phase boundaries

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | ITIN-01 | T-03-01 | Owned trip stop writes require authenticated owner scope | typecheck + API smoke | `npm run typecheck --workspaces --if-present` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | ITIN-02 | T-03-02 | Reorder preserves ownership and contiguous positions | typecheck + API smoke | `npm run typecheck --workspaces --if-present` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 1 | SRCH-01, SRCH-02 | T-03-03 | City search is bounded and returns only global city metadata | typecheck + API smoke | `npm run typecheck --workspaces --if-present` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 1 | SRCH-04, SRCH-05 | T-03-04 | Activity search filters are validated and bounded | typecheck + API smoke | `npm run typecheck --workspaces --if-present` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 2 | ITIN-03, SRCH-06 | T-03-05 | Activity assignment is limited to owned stops and matching city activities | typecheck + API smoke | `npm run typecheck --workspaces --if-present` | ❌ W0 | ⬜ pending |
| 03-04-01 | 04 | 2 | ITIN-04, ITIN-05 | T-03-06 | Read-only itinerary endpoint requires owned trip access | typecheck + UI/source verification | `npm run typecheck --workspaces --if-present` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Add lightweight Phase 3 smoke verification instructions or script covering add stop, reorder stop, city search, activity search, assign/remove activity, and itinerary toggle.
- [ ] Ensure smoke checks use seeded demo data from `prisma/seed.ts` or create deterministic local data before API calls.
- [ ] If no smoke script is added, every Phase 3 plan must include concrete manual/API smoke commands in `<verification>`.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Builder page visually matches supplied layout with two-column stop list and summary panel | ITIN-01, ITIN-02, ITIN-03 | Browser visual UAT may be unavailable locally | Open `/trips/:tripId/build`, verify stop cards, day badges, inline activity search, and responsive stacking match `03-UI-SPEC.md`. |
| Itinerary view matches supplied day/city grouped timeline and toggle affordance | ITIN-04, ITIN-05 | Visual matching cannot be fully asserted by typecheck | Open `/trips/:tripId/itinerary`, verify day/city headers, activity blocks, cost badges, and grouped/flat toggle behavior. |
| Search pages preserve Traveloop visual language | SRCH-01, SRCH-02, SRCH-04, SRCH-05 | Layout/image fidelity requires human review | Open city and activity search routes, verify filters, cards, metadata, and mobile behavior against `03-UI-SPEC.md`. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s for quick checks
- [ ] `nyquist_compliant: true` set in frontmatter after Wave 0 coverage exists

**Approval:** pending
