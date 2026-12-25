import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPrismaErrorCode,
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

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const isActiveParam = request.nextUrl.searchParams.get("isActive");
    const isActiveFilter =
      isActiveParam === "true"
        ? true
        : isActiveParam === "false"
          ? false
          : undefined;

    if (isActiveParam !== null && isActiveFilter === undefined) {
      return NextResponse.json(
        { error: "isActive query param must be 'true' or 'false'." },
        { status: 400 }
      );
    }

    const categories = await prisma.category.findMany({
      where: {
        ...(isActiveFilter !== undefined ? { isActive: isActiveFilter } : {}),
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
      select: CATEGORY_SELECT,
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

export async function POST(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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

  const parsed = validateCategoryInput(body, "create");
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        image: parsed.data.image,
        isActive: parsed.data.isActive,
      },
      select: CATEGORY_SELECT,
    });

    return NextResponse.json(
      { category: serializeCategory(category) },
      { status: 201 }
    );
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return NextResponse.json(
        { error: "Category name already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create category." },
      { status: 500 }
    );
  }
}
