import "server-only";
import { cookies } from "next/headers";
import type { User } from "@prisma/client";
import { prisma } from "./prisma";
import {
  SESSION_COOKIE_NAME,
  verifySession,
  type SessionPayload,
} from "./session";

export type AuthCheckResult =
  | { ok: true; user: User }
  | { ok: false; status: 401 | 403; error: string };

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  if (!session) return null;

  return prisma.user.findUnique({
    where: { id: session.sub },
  });
}

export async function requireAuthUser(): Promise<AuthCheckResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true, user };
}

export async function requireAdminUser(): Promise<AuthCheckResult> {
  const auth = await requireAuthUser();
  if (!auth.ok) return auth;

  if (auth.user.role !== "ADMIN") {
    return { ok: false, status: 403, error: "Forbidden" };
  }
  return auth;
}
