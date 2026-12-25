import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeCategory } from "@/lib/category";

const PUBLIC_CATEGORY_SELECT = {
  id: true,
  name: true,
  image: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      products: {
        where: { isActive: true },
      },
    },
  },
} as const;

export async function GET(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
        ...(search
          ? {
              name: {
                contains: search,
                mode: "insensitive",
              },
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: PUBLIC_CATEGORY_SELECT,
    });

    return NextResponse.json({
      categories: categories.map(serializeCategory),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load categories." },
      { status: 500 }
    );
  }
}
