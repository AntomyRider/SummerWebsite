import { NextRequest, NextResponse } from "next/server";
import { isValidUuid } from "@/lib/category";
import { prisma } from "@/lib/prisma";
import { serializePublicProduct } from "@/lib/product";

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

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/public/products/[id]">
) {
  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid product ID format." },
      { status: 400 }
    );
  }

  try {
    const product = await prisma.product.findFirst({
      where: {
        id,
        isActive: true,
        category: {
          isActive: true,
        },
      },
      select: PRODUCT_SELECT,
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      product: serializePublicProduct(product),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load product." },
      { status: 500 }
    );
  }
}
