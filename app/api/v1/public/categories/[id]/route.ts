import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidUuid, serializeCategory } from "@/lib/category";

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

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/public/categories/[id]">
) {
  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid category ID format." },
      { status: 400 }
    );
  }

  try {
    const category = await prisma.category.findFirst({
      where: { id, isActive: true },
      select: PUBLIC_CATEGORY_SELECT,
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      category: serializeCategory(category),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load category." },
      { status: 500 }
    );
  }
}
