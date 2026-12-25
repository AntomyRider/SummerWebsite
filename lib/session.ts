import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "summer_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionRole = "USER" | "ADMIN";

export type SessionPayload = {
  sub: string;
  discordId: string;
  username: string;
  avatar: string | null;
  role: SessionRole;
};

function getSessionSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set and at least 32 characters long.");
  }
  return new TextEncoder().encode(secret);
}

/** Sign a session payload into a 7-day HS256 JWT. */
export async function signSession(payload: SessionPayload): Promise<string> {
  const secret = getSessionSecret();

  return new SignJWT({
    discordId: payload.discordId,
    username: payload.username,
    avatar: payload.avatar,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret);
}

/** Verify a session JWT and return its typed payload, or null if invalid/expired. */
export async function verifySession(token: string): Promise<SessionPayload | null> {
  if (!token) return null;

  try {
    const secret = getSessionSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.discordId !== "string" ||
      typeof payload.username !== "string" ||
      (payload.avatar !== null && typeof payload.avatar !== "string") ||
      (payload.role !== "USER" && payload.role !== "ADMIN")
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      discordId: payload.discordId,
      username: payload.username,
      avatar: payload.avatar,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
