import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma.js";
import { apiError } from "../shared/apiResponse.js";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../modules/auth/session.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        displayName: string;
      };
    }
  }
}

function parseCookies(cookieHeader: string | undefined) {
  if (!cookieHeader) return new Map<string, string>();

  return new Map(
    cookieHeader.split(";").map((cookie) => {
      const [name, ...valueParts] = cookie.trim().split("=");
      return [name, decodeURIComponent(valueParts.join("="))] as const;
    })
  );
}

async function attachUserFromSession(req: Request) {
  const token = parseCookies(req.headers.cookie).get(SESSION_COOKIE_NAME);
  if (!token) return false;

  const session = verifySessionToken(token);
  if (!session) return false;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, displayName: true }
  });

  if (!user) return false;

  req.user = user;
  return true;
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    await attachUserFromSession(req);
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const authenticated = await attachUserFromSession(req);

    if (!authenticated) {
      next(apiError("AUTH_REQUIRED", "Authentication is required."));
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
}
