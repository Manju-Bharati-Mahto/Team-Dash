import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";
import { assignStopActivity, createStop, deleteStop, getItinerary, removeStopActivity, reorderStop, updateStop } from "./itinerary.service.js";
import { assignStopActivitySchema, createStopSchema, reorderStopSchema, updateStopSchema } from "./itinerary.schemas.js";

export const itineraryRouter = Router();

function routeParam(value: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

itineraryRouter.use(requireAuth);

itineraryRouter.get("/trips/:tripId",
  asyncRoute(async (req, res) => {
    const itinerary = await getItinerary(req.user!.id, routeParam(req.params.tripId));
    res.json(success(itinerary));
  })
);

itineraryRouter.post("/trips/:tripId/stops",
  validateBody(createStopSchema),
  asyncRoute(async (req, res) => {
    const stop = await createStop(req.user!.id, routeParam(req.params.tripId), req.body);
    res.status(201).json(success({ stop }));
  })
);

itineraryRouter.patch("/trips/:tripId/stops/:stopId",
  validateBody(updateStopSchema),
  asyncRoute(async (req, res) => {
    const stop = await updateStop(
      req.user!.id,
      routeParam(req.params.tripId),
      routeParam(req.params.stopId),
      req.body
    );
    res.json(success({ stop }));
  })
);

itineraryRouter.patch("/trips/:tripId/stops/:stopId/reorder",
  validateBody(reorderStopSchema),
  asyncRoute(async (req, res) => {
    const result = await reorderStop(
      req.user!.id,
      routeParam(req.params.tripId),
      routeParam(req.params.stopId),
      req.body
    );
    res.json(success(result));
  })
);

itineraryRouter.delete("/trips/:tripId/stops/:stopId",
  asyncRoute(async (req, res) => {
    const result = await deleteStop(req.user!.id, routeParam(req.params.tripId), routeParam(req.params.stopId));
    res.json(success(result));
  })
);

itineraryRouter.post("/trips/:tripId/stops/:stopId/activities",
  validateBody(assignStopActivitySchema),
  asyncRoute(async (req, res) => {
    const assignment = await assignStopActivity(
      req.user!.id,
      routeParam(req.params.tripId),
      routeParam(req.params.stopId),
      req.body
    );
    res.status(201).json(success({ assignment }));
  })
);

itineraryRouter.delete("/trips/:tripId/stops/:stopId/activities/:assignmentId",
  asyncRoute(async (req, res) => {
    const result = await removeStopActivity(
      req.user!.id,
      routeParam(req.params.tripId),
      routeParam(req.params.stopId),
      routeParam(req.params.assignmentId)
    );
    res.json(success(result));
  })
);
