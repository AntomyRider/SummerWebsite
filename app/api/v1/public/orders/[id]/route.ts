import { NextRequest, NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import { isValidUuid } from "@/lib/category";
import { serializeOrder } from "@/lib/order";
import { prisma } from "@/lib/prisma";

const ORDER_SELECT = {
  id: true,
  userId: true,
  totalPrice: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  items: {
    orderBy: { createdAt: "asc" as const },
    select: {
      id: true,
      orderId: true,
      productId: true,
      productName: true,
      unitPrice: true,
      quantity: true,
      deliveredData: true,
      createdAt: true,
    },
  },
} as const;

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/public/orders/[id]">
) {
  const auth = await requireAuthUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid order ID format." },
      { status: 400 }
    );
  }

  try {
    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: auth.user.id,
      },
      select: ORDER_SELECT,
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({
      order: serializeOrder(order),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load order." },
      { status: 500 }
    );
  }
}
