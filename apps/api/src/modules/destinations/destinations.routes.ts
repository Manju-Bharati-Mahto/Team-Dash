import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { apiError, success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";
import { searchCities } from "./destinations.service.js";

export const destinationsRouter = Router();

destinationsRouter.use(requireAuth);

function queryValue(value: unknown) {
  if (Array.isArray(value)) return typeof value[0] === "string" ? value[0] : undefined;
  return typeof value === "string" ? value : undefined;
}

function parseLimit(value: unknown) {
  const raw = queryValue(value);
  if (!raw) return undefined;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed)) {
    throw apiError("VALIDATION_ERROR", "Limit must be a whole number.", [{ path: "limit", message: "Limit must be a whole number." }]);
  }
  return parsed;
}

destinationsRouter.get("/",
  asyncRoute(async (req, res) => {
    const cities = await searchCities({
      q: queryValue(req.query.q),
      country: queryValue(req.query.country),
      region: queryValue(req.query.region),
      limit: parseLimit(req.query.limit)
    });

    res.json(success({ cities }));
  })
);

destinationsRouter.get("/recommended",
  asyncRoute(async (_req, res) => {
    const destinations = await searchCities({ limit: 6 });

    res.json(success({ destinations }));
  })
);
