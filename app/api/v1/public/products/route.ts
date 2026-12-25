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

export async function GET(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const categoryId = request.nextUrl.searchParams.get("categoryId")?.trim();

    if (categoryId && !isValidUuid(categoryId)) {
      return NextResponse.json(
        { error: "Invalid categoryId format." },
        { status: 400 }
      );
    }

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        category: {
          isActive: true,
        },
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
      products: products.map(serializePublicProduct),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load products." },
      { status: 500 }
    );
  }
}
