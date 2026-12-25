import { NextRequest, NextResponse } from "next/server";
import {
  buildDiscordAuthorizeUrl,
  createCodeChallenge,
  generateCodeVerifier,
  generateOAuthState,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_TTL_SECONDS,
  sanitizeNextPath,
} from "@/lib/discord";

export async function GET(request: NextRequest) {
  if (!process.env.DISCORD_CLIENT_ID || !process.env.DISCORD_REDIRECT_URI) {
    return NextResponse.json(
      { error: "Discord OAuth is not configured on the server." },
      { status: 500 }
    );
  }

  const nextPath = sanitizeNextPath(request.nextUrl.searchParams.get("next"));
  const state = generateOAuthState();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = createCodeChallenge(codeVerifier);

  const authorizeUrl = buildDiscordAuthorizeUrl({
    state,
    codeChallenge,
  });

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(
    OAUTH_STATE_COOKIE_NAME,
    JSON.stringify({ state, codeVerifier, next: nextPath }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: OAUTH_STATE_TTL_SECONDS,
      path: "/",
    }
  );

  return response;
}
