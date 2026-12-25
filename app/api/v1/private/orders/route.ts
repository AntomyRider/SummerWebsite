import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { isValidUuid } from "@/lib/category";
import { isOrderStatus, serializeAdminOrder } from "@/lib/order";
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

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const statusParam = request.nextUrl.searchParams.get("status")?.trim();
    const userIdParam = request.nextUrl.searchParams.get("userId")?.trim();
    const search = request.nextUrl.searchParams.get("search")?.trim();

    if (statusParam && !isOrderStatus(statusParam)) {
      return NextResponse.json(
        { error: "Invalid status filter." },
        { status: 400 }
      );
    }

    if (userIdParam && !isValidUuid(userIdParam)) {
      return NextResponse.json(
        { error: "Invalid userId format." },
        { status: 400 }
      );
    }

    const orders = await prisma.order.findMany({
      where: {
        ...(statusParam && isOrderStatus(statusParam)
          ? { status: statusParam }
          : {}),
        ...(userIdParam ? { userId: userIdParam } : {}),
        ...(search
          ? {
              OR: [
                ...(isValidUuid(search) ? [{ id: search }] : []),
                {
                  user: {
                    username: {
                      contains: search,
                      mode: "insensitive",
                    },
                  },
                },
                {
                  items: {
                    some: {
                      productName: {
                        contains: search,
                        mode: "insensitive",
                      },
                    },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: ADMIN_ORDER_SELECT,
    });

    return NextResponse.json({
      orders: orders.map(serializeAdminOrder),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load orders." },
      { status: 500 }
    );
  }
}
