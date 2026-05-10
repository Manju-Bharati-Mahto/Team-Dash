import { createHmac, timingSafeEqual } from "node:crypto";
import type { Response } from "express";
import { env } from "../../config/env.js";

export const SESSION_COOKIE_NAME = "traveloop_session";

const DEFAULT_SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const REMEMBER_SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export type SessionPayload = {
  userId: string;
  email: string;
  displayName: string;
  exp: number;
};

type SessionUser = Omit<SessionPayload, "exp">;

function base64urlEncode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64urlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(encodedPayload: string) {
  return createHmac("sha256", env.SESSION_SECRET).update(encodedPayload).digest("base64url");
}

function getSessionDuration(rememberMe?: boolean) {
  return rememberMe ? REMEMBER_SESSION_DURATION_MS : DEFAULT_SESSION_DURATION_MS;
}

export function createSessionToken(user: SessionUser, rememberMe?: boolean) {
  const exp = Date.now() + getSessionDuration(rememberMe);
  const encodedPayload = base64urlEncode(JSON.stringify({ ...user, exp }));
  const signature = signPayload(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload);
  const provided = Buffer.from(signature, "base64url");
  const expected = Buffer.from(expectedSignature, "base64url");

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64urlDecode(encodedPayload)) as Partial<SessionPayload>;

    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.displayName !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now()
    ) {
      return null;
    }

    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, user: SessionUser, rememberMe?: boolean) {
  const maxAge = getSessionDuration(rememberMe);

  res.cookie(SESSION_COOKIE_NAME, createSessionToken(user, rememberMe), {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/"
  });
}
