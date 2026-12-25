import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import {
  DONUT_PALETTE,
  PAYMENT_METHOD_META,
  buildDateBucketsBkk,
  formatDateKeyBkk,
  isDashboardRange,
  type DashboardDonutSlice,
  type DashboardOverviewDTO,
  type DashboardRange,
} from "@/lib/dashboard";
import { formatShortOrderId, toSatang } from "@/lib/order";
import { prisma } from "@/lib/prisma";

function buildDonutSlices(
  entries: Array<{ key: string; label: string; amount: bigint; count: number; color?: string }>
): DashboardDonutSlice[] {
  const total = entries.reduce((sum, e) => sum + e.amount, BigInt(0));
  return entries
    .filter((e) => e.amount > BigInt(0) || e.count > 0)
    .sort((a, b) => (b.amount > a.amount ? 1 : b.amount < a.amount ? -1 : 0))
    .map((entry, idx) => ({
      key: entry.key,
      label: entry.label,
      amountSatang: entry.amount.toString(),
      count: entry.count,
      percent:
        total > BigInt(0)
          ? Number((entry.amount * BigInt(1000)) / total) / 10
          : 0,
      color: entry.color ?? DONUT_PALETTE[idx % DONUT_PALETTE.length],
    }));
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rawRange = request.nextUrl.searchParams.get("range")?.trim() ?? "7d";
  if (!isDashboardRange(rawRange)) {
    return NextResponse.json(
      { error: "Invalid range parameter. Use 7d or 30d." },
      { status: 400 }
    );
  }
  const range: DashboardRange = rawRange;

  try {
    const { startUtc, buckets } = buildDateBucketsBkk(range);

    const [
      completedOrdersInRange,
      successPaymentsInRange,
      totalUsers,
      recentPayments,
      recentOrders,
    ] = await Promise.all([
      prisma.order.findMany({
        where: {
          status: "COMPLETED",
          createdAt: { gte: startUtc },
        },
        select: {
          totalPrice: true,
          createdAt: true,
          items: {
            select: {
              unitPrice: true,
              quantity: true,
              product: {
                select: {
                  category: {
                    select: { id: true, name: true },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.payment.findMany({
        where: {
          status: "SUCCESS",
          createdAt: { gte: startUtc },
        },
        select: {
          amount: true,
          method: true,
          createdAt: true,
        },
      }),
      prisma.user.count(),
      prisma.payment.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          method: true,
          status: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              username: true,
              discordId: true,
              avatar: true,
            },
          },
        },
      }),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          totalPrice: true,
          status: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              username: true,
              discordId: true,
              avatar: true,
            },
          },
          items: {
            orderBy: { createdAt: "asc" },
            select: {
              productName: true,
              quantity: true,
            },
          },
        },
      }),
    ]);

    const dayAgg = new Map<
      string,
      { sales: bigint; topup: bigint; orderCount: number }
    >();
    for (const bucket of buckets) {
      dayAgg.set(bucket.dateKey, {
        sales: BigInt(0),
        topup: BigInt(0),
        orderCount: 0,
      });
    }

    let revenueSatang = BigInt(0);
    const categoryAgg = new Map<
      string,
      { label: string; amount: bigint; count: number }
    >();

    for (const order of completedOrdersInRange) {
      const orderSatang = toSatang(order.totalPrice.toFixed(2));
      revenueSatang += orderSatang;

      const key = formatDateKeyBkk(order.createdAt);
      const day = dayAgg.get(key);
      if (day) {
        day.sales += orderSatang;
        day.orderCount += 1;
      }

      for (const item of order.items) {
        const catId = item.product?.category.id ?? "other";
        const catName = item.product?.category.name ?? "อื่น ๆ";
        const lineSatang =
          toSatang(item.unitPrice.toFixed(2)) * BigInt(item.quantity);
        const existing = categoryAgg.get(catId) ?? {
          label: catName,
          amount: BigInt(0),
          count: 0,
        };
        existing.amount += lineSatang;
        existing.count += item.quantity;
        categoryAgg.set(catId, existing);
      }
    }

    let topupSatang = BigInt(0);
    const paymentAgg = new Map<
      "TRUEMONEY" | "BANKING",
      { amount: bigint; count: number }
    >([
      ["TRUEMONEY", { amount: BigInt(0), count: 0 }],
      ["BANKING", { amount: BigInt(0), count: 0 }],
    ]);

    for (const payment of successPaymentsInRange) {
      const amountSatang = toSatang(payment.amount.toFixed(2));
      topupSatang += amountSatang;

      const key = formatDateKeyBkk(payment.createdAt);
      const day = dayAgg.get(key);
      if (day) {
        day.topup += amountSatang;
      }

      const methodEntry = paymentAgg.get(payment.method);
      if (methodEntry) {
        methodEntry.amount += amountSatang;
        methodEntry.count += 1;
      }
    }

    // Limit category donut to top 4 + grouped "อื่น ๆ"
    const sortedCategories = Array.from(categoryAgg.entries()).sort((a, b) =>
      b[1].amount > a[1].amount ? 1 : b[1].amount < a[1].amount ? -1 : 0
    );
    const topCategories = sortedCategories.slice(0, 4).map(([id, data]) => ({
      key: id,
      label: data.label,
      amount: data.amount,
      count: data.count,
    }));
    if (sortedCategories.length > 4) {
      const rest = sortedCategories.slice(4).reduce(
        (acc, [, data]) => ({
          amount: acc.amount + data.amount,
          count: acc.count + data.count,
        }),
        { amount: BigInt(0), count: 0 }
      );
      topCategories.push({
        key: "others",
        label: "อื่น ๆ",
        amount: rest.amount,
        count: rest.count,
      });
    }

    const overview: DashboardOverviewDTO = {
      range,
      kpis: {
        revenueSatang: revenueSatang.toString(),
        topupSatang: topupSatang.toString(),
        completedOrders: completedOrdersInRange.length,
        totalUsers,
      },
      series: buckets.map((bucket) => {
        const agg = dayAgg.get(bucket.dateKey) ?? {
          sales: BigInt(0),
          topup: BigInt(0),
          orderCount: 0,
        };
        return {
          dateKey: bucket.dateKey,
          label: bucket.label,
          salesSatang: agg.sales.toString(),
          topupSatang: agg.topup.toString(),
          orderCount: agg.orderCount,
        };
      }),
      donuts: {
        payment: buildDonutSlices(
          (["TRUEMONEY", "BANKING"] as const).map((method) => {
            const entry = paymentAgg.get(method) ?? {
              amount: BigInt(0),
              count: 0,
            };
            return {
              key: method,
              label: PAYMENT_METHOD_META[method].label,
              amount: entry.amount,
              count: entry.count,
              color: PAYMENT_METHOD_META[method].color,
            };
          })
        ),
        category: buildDonutSlices(topCategories),
      },
      recentTopups: recentPayments.map((p) => ({
        id: p.id,
        user: p.user,
        method: p.method,
        amount: p.amount.toFixed(2),
        status: p.status,
        createdAt: p.createdAt.toISOString(),
      })),
      recentBuys: recentOrders.map((o) => {
        const firstName = o.items[0]?.productName ?? "คำสั่งซื้อ";
        const extraCount = Math.max(0, o.items.length - 1);
        const totalQuantity = o.items.reduce((sum, i) => sum + i.quantity, 0);
        return {
          id: o.id,
          shortId: formatShortOrderId(o.id),
          user: o.user,
          productSummary:
            extraCount > 0 ? `${firstName} +${extraCount} รายการ` : firstName,
          totalQuantity,
          totalPrice: o.totalPrice.toFixed(2),
          status: o.status,
          createdAt: o.createdAt.toISOString(),
        };
      }),
    };

    return NextResponse.json({ overview });
  } catch {
    return NextResponse.json(
      { error: "Failed to load dashboard overview." },
      { status: 500 }
    );
  }
}
