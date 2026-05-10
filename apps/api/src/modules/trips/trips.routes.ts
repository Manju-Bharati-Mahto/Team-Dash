import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { apiError, success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";
import {
  createTrip,
  deleteOwnedTrip,
  getDashboard,
  getOwnedTrip,
  listTrips,
  updateOwnedTrip
} from "./trip.service.js";
import { createTripSchema, listTripsQuerySchema, updateTripSchema } from "./trip.schemas.js";

export const tripsRouter = Router();

function tripIdParam(value: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

tripsRouter.use(requireAuth);

tripsRouter.get("/dashboard",
  asyncRoute(async (req, res) => {
    const dashboard = await getDashboard(req.user!.id);
    res.json(success(dashboard));
  })
);

tripsRouter.get("/",
  asyncRoute(async (req, res) => {
    const parsedQuery = listTripsQuerySchema.safeParse(req.query);

    if (!parsedQuery.success) {
      throw apiError(
        "VALIDATION_ERROR",
        "Request validation failed",
        parsedQuery.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message
        }))
      );
    }

    const trips = await listTrips(req.user!.id, parsedQuery.data);
    res.json(success({ trips }));
  })
);

tripsRouter.post("/",
  validateBody(createTripSchema),
  asyncRoute(async (req, res) => {
    const trip = await createTrip(req.user!.id, req.body);
    res.status(201).json(success({ trip }));
  })
);

tripsRouter.get("/:tripId",
  asyncRoute(async (req, res) => {
    const trip = await getOwnedTrip(req.user!.id, tripIdParam(req.params.tripId));
    res.json(success({ trip }));
  })
);

tripsRouter.patch("/:tripId",
  validateBody(updateTripSchema),
  asyncRoute(async (req, res) => {
    const trip = await updateOwnedTrip(req.user!.id, tripIdParam(req.params.tripId), req.body);
    res.json(success({ trip }));
  })
);

tripsRouter.delete("/:tripId",
  asyncRoute(async (req, res) => {
    const result = await deleteOwnedTrip(req.user!.id, tripIdParam(req.params.tripId));
    res.json(success(result));
  })
);
