import { NextRequest, NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import {
  fromSatang,
  serializeOrder,
  toSatang,
  validateCheckoutInput,
} from "@/lib/order";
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

class CheckoutError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function GET() {
  const auth = await requireAuthUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const orders = await prisma.order.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      select: ORDER_SELECT,
    });

    return NextResponse.json({
      orders: orders.map(serializeOrder),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load orders." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser();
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

  const parsed = validateCheckoutInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Lock user row to prevent concurrent double-spend on balance
      const lockedUsers = await tx.$queryRaw<
        Array<{ id: string; balance: { toString(): string } }>
      >`SELECT id, balance FROM "User" WHERE id = ${auth.user.id} FOR UPDATE`;

      const currentUser = lockedUsers[0];
      if (!currentUser) {
        throw new CheckoutError("User not found.", 404);
      }

      // Lock products in deterministic ID order to avoid deadlocks and double-selling stock
      const sortedItems = [...parsed.data.items].sort((a, b) =>
        a.productId.localeCompare(b.productId)
      );

      let totalSatang = BigInt(0);
      const preparedItems: Array<{
        productId: string;
        productName: string;
        unitPrice: string;
        quantity: number;
        deliveredData: string;
        remainingStock: string | null;
      }> = [];

      for (const item of sortedItems) {
        const lockedProducts = await tx.$queryRaw<
          Array<{
            id: string;
            name: string;
            price: { toString(): string };
            stock: string | null;
            isActive: boolean;
            categoryIsActive: boolean;
          }>
        >`
          SELECT p.id, p.name, p.price, p.stock, p."isActive", c."isActive" AS "categoryIsActive"
          FROM "Product" p
          INNER JOIN "Category" c ON c.id = p."categoryId"
          WHERE p.id = ${item.productId}
          FOR UPDATE OF p
        `;

        const product = lockedProducts[0];
        if (!product || !product.isActive || !product.categoryIsActive) {
          throw new CheckoutError("Product is unavailable or not found.", 404);
        }

        const stockLines = (product.stock ?? "")
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line.length > 0);

        if (stockLines.length < item.quantity) {
          throw new CheckoutError(
            `Insufficient stock for "${product.name}" (available: ${stockLines.length}).`,
            400
          );
        }

        const popped = stockLines.slice(0, item.quantity);
        const remaining = stockLines.slice(item.quantity);

        const unitSatang = toSatang(product.price.toString());
        totalSatang += unitSatang * BigInt(item.quantity);

        preparedItems.push({
          productId: product.id,
          productName: product.name,
          unitPrice: fromSatang(unitSatang),
          quantity: item.quantity,
          deliveredData: popped.join("\n"),
          remainingStock: remaining.length > 0 ? remaining.join("\n") : null,
        });
      }

      const balanceSatang = toSatang(currentUser.balance.toString());
      if (balanceSatang < totalSatang) {
        throw new CheckoutError("Insufficient balance.", 400);
      }

      const nextBalance = fromSatang(balanceSatang - totalSatang);
      const totalPrice = fromSatang(totalSatang);

      await tx.user.update({
        where: { id: auth.user.id },
        data: { balance: nextBalance },
      });

      for (const prepared of preparedItems) {
        await tx.product.update({
          where: { id: prepared.productId },
          data: { stock: prepared.remainingStock },
        });
      }

      const createdOrder = await tx.order.create({
        data: {
          userId: auth.user.id,
          totalPrice,
          status: "COMPLETED",
          items: {
            create: preparedItems.map((p) => ({
              productId: p.productId,
              productName: p.productName,
              unitPrice: p.unitPrice,
              quantity: p.quantity,
              deliveredData: p.deliveredData,
            })),
          },
        },
        select: ORDER_SELECT,
      });

      return {
        order: serializeOrder(createdOrder),
        balance: nextBalance,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to complete checkout." },
      { status: 500 }
    );
  }
}
