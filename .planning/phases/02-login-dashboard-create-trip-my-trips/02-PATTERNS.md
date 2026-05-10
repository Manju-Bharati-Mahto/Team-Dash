# Phase 02 - Pattern Map

**Generated:** 2026-05-10
**Status:** Ready for planning

## Codebase Baseline

Phase 1 established the first application patterns. Phase 2 should extend those files rather than creating a parallel architecture.

## Existing Analog Map

| Target Area | Planned Files | Closest Existing Analog | Pattern To Reuse |
---|---|---|---|
| API app wiring | `apps/api/src/app.ts` | Existing Express app mounts module routers under `/api/*` | Keep CORS/env setup centralized; add `credentials: true`; mount real auth/trip modules without changing response shape. |
| Zod body validation | `apps/api/src/middleware/validate.ts`, module schema files | `apps/api/src/modules/health/health.routes.ts` | Use `validateBody(schema)` for POST/PATCH bodies and return `VALIDATION_ERROR` details through existing error middleware. |
| Async route handling | Module route files | `apps/api/src/shared/asyncRoute.ts` and `health.routes.ts` | Wrap async Prisma route handlers with `asyncRoute`. |
| Structured API responses | All Phase 2 routes | `apps/api/src/shared/apiResponse.ts` | Return `success(data)` on success and throw `apiError(code, message, details, status)` on errors. |
| Prisma client access | Services/routes | `apps/api/src/db/prisma.ts` | Import the shared `prisma` client; do not instantiate extra clients. |
| Modular route placeholders | `auth.routes.ts`, `trips.routes.ts`, `destinations.routes.ts`, `users.routes.ts` | Existing placeholder modules | Replace placeholder `GET /` handlers with real route modules. |
| Shared schemas | `packages/shared/src/index.ts` | Existing `tripNameSchema` | Promote reusable auth/trip schemas here only when consumed by both API and web; keep server-only details in API modules. |
| Frontend shell | `apps/web/src/App.tsx`, auth/private pages | `AppShell`, `PageScaffold`, `SurfaceCard` | Continue custom primitives; do not introduce shadcn or a second design system. |
| Route inventory | `apps/web/src/routes/routeInventory.ts` | Existing supplied-only inventory | Use it for nav labels and allowed paths; do not add unsourced pages. |
| Styling | `tokens.css`, `global.css`, new `phase2.css` | Phase 1 Traveloop tokens | Extend CSS variables and page classes using existing colors, fonts, 8px control radius, and responsive rules. |

## Concrete Code Excerpts To Preserve

### Success/error response shape

From `apps/api/src/shared/apiResponse.ts`:

```ts
export function success<T>(data: T) {
  return { data };
}
```

Phase 2 routes must continue returning top-level `data` and `error` objects.

### Validation pattern

From `apps/api/src/modules/health/health.routes.ts`:

```ts
healthRouter.post(
  "/foundation-probes",
  validateBody(probeSchema),
  asyncRoute(async (req, res) => {
    const probe = await prisma.foundationProbe.create({
      data: { label: req.body.label }
    });

    res.status(201).json(success(probe));
  })
);
```

Phase 2 `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/trips`, and `PATCH /api/trips/:tripId` should follow this route shape.

### Current shell and tokens

From `apps/web/src/styles/tokens.css`:

```css
--color-page: #F5F1EA;
--color-surface: #FFFFFF;
--color-accent: #5E6B52;
--color-ink: #1F231E;
--color-muted: #6E746A;
--color-border: #E7E2D7;
```

Phase 2 visual work should extend this palette and avoid introducing a new color system.

## Files Requiring Special Care

| File | Why |
---|---|
| `prisma/schema.prisma` | Adding `Trip.destinationName` and `Trip.summary` requires a migration and verification against local PostgreSQL. |
| `prisma/seed.ts` | Demo user password hash must become compatible with the real password verifier. |
| `apps/api/src/config/env.ts` | `SESSION_SECRET` must be required/defaulted safely for local dev without leaking real secrets. |
| `apps/api/src/app.ts` | CORS must support credentials before cookie auth works from Vite. |
| `apps/api/src/modules/auth/auth.routes.ts` | Placeholder must become public register/login plus cookie-backed `me`/logout routes. |
| `apps/api/src/modules/trips/trips.routes.ts` | Placeholder must enforce auth and ownership on every trip route. |
| `apps/web/src/App.tsx` | Foundation probe must give way to route-aware Phase 2 app pages. |
| `apps/web/src/styles/global.css` | Existing global styles are broad; page-specific classes should be added carefully to avoid breaking Phase 1 shell primitives. |

## Constraints For Executors

- Read `02-CONTEXT.md`, `02-UI-SPEC.md`, `02-RESEARCH.md`, and this file before editing Phase 2 code.
- Keep route and visual scope to `/login`, `/register`, `/dashboard`, `/trips/new`, and `/trips`.
- Do not store session tokens in `localStorage` or `sessionStorage`.
- Do not serialize `passwordHash` to the frontend.
- Do not implement OAuth, AI itinerary generation, itinerary builder, budget editing, packing, sharing, profile/settings, notes, or admin pages in this phase.
