import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPrismaErrorCode,
  isValidUuid,
  serializeCategory,
  validateCategoryInput,
} from "@/lib/category";

const CATEGORY_SELECT = {
  id: true,
  name: true,
  image: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      products: true,
    },
  },
} as const;

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/categories/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid category ID format." },
      { status: 400 }
    );
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id },
      select: CATEGORY_SELECT,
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

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/private/categories/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid category ID format." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = validateCategoryInput(body, "update");
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const category = await prisma.category.update({
      where: { id },
      data: parsed.data,
      select: CATEGORY_SELECT,
    });

    return NextResponse.json({
      category: serializeCategory(category),
    });
  } catch (error) {
    const code = getPrismaErrorCode(error);
    if (code === "P2025") {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Category name already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update category." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/categories/[id]">
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid category ID format." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    if (existing._count.products > 0) {
      return NextResponse.json(
        { error: "Cannot delete category that still has products." },
        { status: 409 }
      );
    }

    await prisma.category.delete({ where: { id } });

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    const code = getPrismaErrorCode(error);
    if (code === "P2025") {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }
    if (code === "P2003") {
      return NextResponse.json(
        { error: "Cannot delete category that still has products." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to delete category." },
      { status: 500 }
    );
  }
}
