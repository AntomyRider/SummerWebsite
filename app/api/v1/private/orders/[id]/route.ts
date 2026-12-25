import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode, isValidUuid } from "@/lib/category";
import { serializeAdminOrder, validateOrderStatusInput } from "@/lib/order";
import { prisma } from "@/lib/prisma";

const ADMIN_ORDER_SELECT = {
  id: true,
  userId: true,
  totalPrice: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      username: true,
      discordId: true,
      avatar: true,
    },
  },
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
  ctx: RouteContext<"/api/v1/private/orders/[id]">
) {
  const auth = await requireAdminUser();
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
    const order = await prisma.order.findUnique({
      where: { id },
      select: ADMIN_ORDER_SELECT,
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({
      order: serializeAdminOrder(order),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load order." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/private/orders/[id]">
) {
  const auth = await requireAdminUser();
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = validateOrderStatusInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const order = await prisma.order.update({
      where: { id },
      data: { status: parsed.data.status },
      select: ADMIN_ORDER_SELECT,
    });

    return NextResponse.json({
      order: serializeAdminOrder(order),
    });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to update order." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/private/orders/[id]">
) {
  const auth = await requireAdminUser();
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
    await prisma.order.delete({ where: { id } });
    return NextResponse.json({ deletedId: id });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to delete order." },
      { status: 500 }
    );
  }
}
