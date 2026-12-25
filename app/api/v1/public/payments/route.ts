import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireAuthUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const payments = await prisma.payment.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        amount: true,
        method: true,
        status: true,
        note: true,
        createdAt: true,
        truemoney: {
          select: {
            voucherCode: true,
            senderName: true,
            redeemedAt: true,
          },
        },
        bank: {
          select: {
            transRef: true,
            senderBank: true,
            senderName: true,
            verifiedAt: true,
          },
        },
      },
    });

    return NextResponse.json({
      payments: payments.map((p) => ({
        id: p.id,
        amount: p.amount.toFixed(2),
        method: p.method,
        status: p.status,
        note: p.note,
        createdAt: p.createdAt.toISOString(),
        truemoney: p.truemoney
          ? {
              voucherCode: p.truemoney.voucherCode,
              senderName: p.truemoney.senderName,
              redeemedAt: p.truemoney.redeemedAt.toISOString(),
            }
          : null,
        bank: p.bank
          ? {
              transRef: p.bank.transRef,
              senderBank: p.bank.senderBank,
              senderName: p.bank.senderName,
              verifiedAt: p.bank.verifiedAt
                ? p.bank.verifiedAt.toISOString()
                : null,
            }
          : null,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load payment history." },
      { status: 500 }
    );
  }
}
