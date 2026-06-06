import { Router } from "express";
import { ActivityCategory } from "@prisma/client";
import { z, ZodError } from "zod";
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

const activitySearchQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    cityId: z.string().trim().max(120).optional(),
    category: z.nativeEnum(ActivityCategory).optional(),
    minCost: z.coerce.number().min(0).optional(),
    maxCost: z.coerce.number().min(0).optional(),
    minDuration: z.coerce.number().int().min(0).optional(),
    maxDuration: z.coerce.number().int().min(0).optional(),
    limit: z.coerce.number().int().positive().optional()
  })
  .refine((input) => input.minCost === undefined || input.maxCost === undefined || input.maxCost >= input.minCost, {
    path: ["maxCost"],
    message: "Max cost must be greater than or equal to min cost."
  })
  .refine((input) => input.minDuration === undefined || input.maxDuration === undefined || input.maxDuration >= input.minDuration, {
    path: ["maxDuration"],
    message: "Max duration must be greater than or equal to min duration."
  });

function parseActivitySearchQuery(query: Record<string, unknown>) {
  try {
    return activitySearchQuerySchema.parse({
      q: queryValue(query.q),
      cityId: queryValue(query.cityId),
      category: queryValue(query.category)?.toUpperCase(),
      minCost: queryValue(query.minCost),
      maxCost: queryValue(query.maxCost),
      minDuration: queryValue(query.minDuration),
      maxDuration: queryValue(query.maxDuration),
      limit: queryValue(query.limit)
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const details = error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
      throw apiError(
        "VALIDATION_ERROR",
        details[0]?.message ?? "Activity search filters are invalid.",
        details
      );
    }
    throw error;
  }
}

activitiesRouter.get("/",
  asyncRoute(async (req, res) => {
    const filters = parseActivitySearchQuery(req.query);
    const activities = await searchActivities({ ...filters, limit: filters.limit ?? parseLimit(req.query.limit) });

    res.json(success({ activities }));
  })
);
