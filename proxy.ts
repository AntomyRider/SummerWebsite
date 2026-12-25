import { NextRequest, NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/seo";
import { SESSION_COOKIE_NAME, verifySession } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySession(token) : null;
  const isApiRoute = request.nextUrl.pathname.startsWith("/api/");

  if (!session) {
    if (isApiRoute) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const origin = getPublicOrigin(request);
    const loginUrl = new URL("/api/v1/public/auth/discord", origin);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session.role !== "ADMIN") {
    if (isApiRoute) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/", getPublicOrigin(request)));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/private/:path*", "/api/v1/private/:path*"],
};
