import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";
import { createStop, getItinerary, updateStop } from "./itinerary.service.js";
import { createStopSchema, updateStopSchema } from "./itinerary.schemas.js";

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
