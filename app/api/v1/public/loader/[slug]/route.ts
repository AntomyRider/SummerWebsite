import { NextRequest, NextResponse } from "next/server";
import { buildBootstrapLua, normalizeBaseUrl } from "@/lib/loader";
import { prisma } from "@/lib/prisma";
import { normalizeSlug } from "@/lib/script";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/public/loader/[slug]">
) {
  const { slug: rawSlug } = await ctx.params;
  const slug = normalizeSlug(rawSlug);

  if (!slug) {
    return new NextResponse('-- Summer Hub: slug ไม่ถูกต้อง\nwarn("[Summer] ไม่พบสคริปต์ที่ระบุ")\n', {
      status: 400,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    const script = await prisma.script.findUnique({
      where: { slug },
      select: {
        slug: true,
        isActive: true,
        gzipSize: true,
        rawSize: true,
      },
    });

    if (!script) {
      return new NextResponse(
        'warn("[Summer] ไม่พบสคริปต์นี้ในระบบ")\n',
        {
          status: 404,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          },
        }
      );
    }

    if (!script.isActive) {
      return new NextResponse(
        'warn("[Summer] สคริปต์นี้ปิดปรับปรุงชั่วคราว")\n',
        {
          status: 403,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          },
        }
      );
    }

    if (script.gzipSize <= 0 && script.rawSize <= 0) {
      return new NextResponse(
        'warn("[Summer] สคริปต์นี้ยังไม่พร้อมใช้งาน (ยังไม่ Sync)")\n',
        {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const origin = normalizeBaseUrl(
      process.env.PUBLIC_APP_URL?.trim() || request.nextUrl.origin
    );
    const loadUrl = `${origin}/api/v1/public/scripts/load`;
    const heartbeatUrl = `${origin}/api/v1/public/scripts/heartbeat`;
    const lua = buildBootstrapLua(loadUrl, script.slug, heartbeatUrl);

    return new NextResponse(lua, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate, no-transform",
        Pragma: "no-cache",
        Expires: "0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(
      'warn("[Summer] เกิดข้อผิดพลาดในการสร้างตัวโหลด")\n',
      {
        status: 500,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
