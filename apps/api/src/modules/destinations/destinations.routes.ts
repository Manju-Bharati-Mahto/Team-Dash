import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";

export const destinationsRouter = Router();

destinationsRouter.get("/recommended",
  requireAuth,
  asyncRoute(async (_req, res) => {
    const destinations = await prisma.city.findMany({
      orderBy: [{ popularityScore: "desc" }, { name: "asc" }],
      take: 6,
      select: {
        id: true,
        name: true,
        country: true,
        region: true,
        costIndex: true,
        popularityScore: true,
        imageUrl: true,
        imageAlt: true
      }
    });

    res.json(success({ destinations }));
  })
);
