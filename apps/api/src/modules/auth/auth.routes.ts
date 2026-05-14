import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { apiError, success } from "../../shared/apiResponse.js";
import { asyncRoute } from "../../shared/asyncRoute.js";
import { hashPassword, verifyPassword } from "./password.js";
import { clearSessionCookie, setSessionCookie } from "./session.js";

export const authRouter = Router();

const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
  rememberMe: z.boolean().optional(),
  homeCity: z.string().trim().max(120).optional(),
  avatarUrl: z.string().trim().url().max(500).optional(),
  bio: z.string().trim().max(500).optional()
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().optional()
});

type SafeUserRecord = {
  id: string;
  email: string;
  displayName: string;
  createdAt: Date;
  profile: {
    homeCity: string | null;
    avatarUrl: string | null;
    bio: string | null;
    travelStyle: string | null;
  } | null;
};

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

function toSafeUser(user: SafeUserRecord) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
    profile: user.profile
  };
}

function toSessionUser(user: { id: string; email: string; displayName: string }) {
  return {
    userId: user.id,
    email: user.email,
    displayName: user.displayName
  };
}

authRouter.post("/register",
  validateBody(registerSchema),
  asyncRoute(async (req, res) => {
    const body = req.body as z.infer<typeof registerSchema>;
    const email = body.email.toLowerCase();
    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });

    if (existingUser) {
      throw apiError("CONFLICT", "An account with this email already exists.");
    }

    const displayName = `${body.firstName} ${body.lastName}`.trim();
    const user = await prisma.user.create({
      data: {
        email,
        displayName,
        passwordHash: await hashPassword(body.password),
        profile:
          body.homeCity || body.avatarUrl || body.bio
            ? {
                create: {
                  homeCity: body.homeCity,
                  avatarUrl: body.avatarUrl,
                  bio: body.bio
                }
              }
            : undefined
      },
      select: safeUserSelect
    });

    setSessionCookie(res, toSessionUser(user), body.rememberMe);
    res.status(201).json(success({ user: toSafeUser(user) }));
  })
);

authRouter.post("/login",
  validateBody(loginSchema),
  asyncRoute(async (req, res) => {
    const body = req.body as z.infer<typeof loginSchema>;
    const email = body.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        ...safeUserSelect,
        passwordHash: true
      }
    });

    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw apiError("AUTH_REQUIRED", "Invalid email or password.");
    }

    setSessionCookie(res, toSessionUser(user), body.rememberMe);
    res.json(success({ user: toSafeUser(user) }));
  })
);

authRouter.get("/me",
  requireAuth,
  asyncRoute(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: safeUserSelect
    });

    if (!user) {
      throw apiError("AUTH_REQUIRED", "Authentication is required.");
    }

    res.json(success({ user: toSafeUser(user) }));
  })
);

authRouter.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json(success({ ok: true }));
});
