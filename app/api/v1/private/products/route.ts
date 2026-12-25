import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode, isValidUuid } from "@/lib/category";
import { prisma } from "@/lib/prisma";
import { serializePrivateProduct, validateProductInput } from "@/lib/product";

const PRODUCT_SELECT = {
  id: true,
  name: true,
  description: true,
  image: true,
  price: true,
  stock: true,
  isActive: true,
  categoryId: true,
  category: {
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  },
  createdAt: true,
  updatedAt: true,
} as const;

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const categoryId = request.nextUrl.searchParams.get("categoryId")?.trim();
    const isActiveParam = request.nextUrl.searchParams.get("isActive");

    if (categoryId && !isValidUuid(categoryId)) {
      return NextResponse.json(
        { error: "Invalid categoryId format." },
        { status: 400 }
      );
    }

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

    const products = await prisma.product.findMany({
      where: {
        ...(isActiveFilter !== undefined ? { isActive: isActiveFilter } : {}),
        ...(categoryId ? { categoryId } : {}),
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
      select: PRODUCT_SELECT,
    });

    return NextResponse.json({
      products: products.map(serializePrivateProduct),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load products." },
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

  const parsed = validateProductInput(body, "create");
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id: parsed.data.categoryId },
      select: { id: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 400 }
      );
    }

    const product = await prisma.product.create({
      data: parsed.data,
      select: PRODUCT_SELECT,
    });

    return NextResponse.json(
      { product: serializePrivateProduct(product) },
      { status: 201 }
    );
  } catch (error) {
    const code = getPrismaErrorCode(error);
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Product name already exists." },
        { status: 409 }
      );
    }
    if (code === "P2003") {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}
