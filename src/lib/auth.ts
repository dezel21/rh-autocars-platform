import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const SESSION_COOKIE_NAME = "rh_session";
export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionRole = "ADMIN" | "SALES";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: SessionRole;
  referralCode: string;
}

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "JWT_SECRET environment variable must be configured with at least 16 characters."
    );
  }
  return new TextEncoder().encode(secret);
}

export function getSessionCookieOptions(maxAge = SESSION_COOKIE_MAX_AGE_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  const secretKey = getJwtSecretKey();

  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    referralCode: payload.referralCode,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_COOKIE_MAX_AGE_SECONDS}s`)
    .sign(secretKey);
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  if (!token) return null;

  try {
    const secretKey = getJwtSecretKey();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });

    const userId = typeof payload.userId === "string" ? payload.userId : null;
    const email = typeof payload.email === "string" ? payload.email : null;
    const name = typeof payload.name === "string" ? payload.name : null;
    const role =
      payload.role === "ADMIN" || payload.role === "SALES"
        ? payload.role
        : null;
    const referralCode =
      typeof payload.referralCode === "string" ? payload.referralCode : null;

    if (!userId || !email || !name || !role || !referralCode) {
      return null;
    }

    return {
      userId,
      email,
      name,
      role,
      referralCode,
    };
  } catch {
    return null;
  }
}
