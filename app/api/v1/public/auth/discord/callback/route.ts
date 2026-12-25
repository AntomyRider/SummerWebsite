import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPublicOrigin } from "@/lib/seo";
import {
  buildDiscordAvatarUrl,
  exchangeDiscordCode,
  fetchDiscordUser,
  isAdminDiscordId,
  OAUTH_STATE_COOKIE_NAME,
  sanitizeNextPath,
  timingSafeEqualHex,
} from "@/lib/discord";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSession,
} from "@/lib/session";

type StoredOAuthState = {
  state: string;
  codeVerifier: string;
  next: string;
};

function clearOAuthStateCookie(response: NextResponse) {
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    path: "/",
  });
}

function errorResponse(message: string, status: number): NextResponse {
  const res = NextResponse.json({ error: message }, { status });
  clearOAuthStateCookie(res);
  return res;
}

export async function GET(request: NextRequest) {
  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return errorResponse("Discord authorization was cancelled or denied.", 400);
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const rawStateCookie = request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  if (!code || !state || !rawStateCookie) {
    return errorResponse("Invalid or expired OAuth state.", 400);
  }

  let stored: StoredOAuthState;
  try {
    stored = JSON.parse(rawStateCookie) as StoredOAuthState;
  } catch {
    return errorResponse("Invalid OAuth state payload.", 400);
  }

  if (
    !stored.state ||
    !stored.codeVerifier ||
    !timingSafeEqualHex(state, stored.state)
  ) {
    return errorResponse("OAuth state verification failed.", 400);
  }

  let discordUser;
  try {
    const tokenData = await exchangeDiscordCode(code, stored.codeVerifier);
    discordUser = await fetchDiscordUser(tokenData.access_token);
  } catch {
    return errorResponse("Failed to communicate with Discord OAuth API.", 502);
  }

  const avatarUrl = buildDiscordAvatarUrl(discordUser);
  const displayName = discordUser.global_name || discordUser.username;
  const shouldBeAdmin = isAdminDiscordId(discordUser.id);

  try {
    const user = await prisma.user.upsert({
      where: { discordId: discordUser.id },
      create: {
        discordId: discordUser.id,
        username: displayName,
        email: discordUser.email ?? null,
        avatar: avatarUrl,
        role: shouldBeAdmin ? Role.ADMIN : Role.USER,
      },
      update: {
        username: displayName,
        email: discordUser.email ?? null,
        avatar: avatarUrl,
        ...(shouldBeAdmin ? { role: Role.ADMIN } : {}),
      },
    });

    const jwt = await signSession({
      sub: user.id,
      discordId: user.discordId,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
    });

    const redirectTarget = new URL(
      sanitizeNextPath(stored.next),
      getPublicOrigin(request)
    );
    const response = NextResponse.redirect(redirectTarget);
    clearOAuthStateCookie(response);
    response.cookies.set(SESSION_COOKIE_NAME, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_TTL_SECONDS,
      path: "/",
    });

    return response;
  } catch {
    return errorResponse("Failed to persist user session.", 500);
  }
}
