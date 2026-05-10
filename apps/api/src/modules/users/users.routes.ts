import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { apiError, success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";

export const usersRouter = Router();

const safeUserSelect = {
  id: true,
  email: true,
  displayName: true,
  createdAt: true,
  profile: {
    select: {
      homeCity: true,
      avatarUrl: true,
      bio: true,
      travelStyle: true
    }
  }
} as const;

usersRouter.get("/me",
  requireAuth,
  asyncRoute(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: safeUserSelect
    });

    if (!user) {
      throw apiError("AUTH_REQUIRED", "Authentication is required.");
    }

    res.json(success({ user }));
  })
);
