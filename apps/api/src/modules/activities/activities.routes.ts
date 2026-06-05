import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { apiError, success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";
import { searchActivities } from "./activities.service.js";

export const activitiesRouter = Router();

activitiesRouter.use(requireAuth);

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

activitiesRouter.get("/",
  asyncRoute(async (req, res) => {
    const activities = await searchActivities({
      cityId: queryValue(req.query.cityId),
      q: queryValue(req.query.q),
      category: queryValue(req.query.category),
      limit: parseLimit(req.query.limit)
    });

    res.json(success({ activities }));
  })
);
