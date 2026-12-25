import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [truemoney, bank] = await Promise.all([
      prisma.truemoneySetting.findFirst({
        select: { enabled: true, feePercent: true },
      }),
      prisma.bankSetting.findFirst({
        select: {
          enabled: true,
          bankName: true,
          accountName: true,
          accountNumber: true,
          promptpayId: true,
          feePercent: true,
        },
      }),
    ]);

    const bankEnabled = Boolean(bank?.enabled);

    return NextResponse.json({
      truemoney: {
        enabled: Boolean(truemoney?.enabled),
        feePercent: truemoney ? truemoney.feePercent.toFixed(2) : "0.00",
      },
      bank: bankEnabled
        ? {
            enabled: true,
            bankName: bank?.bankName ?? "",
            accountName: bank?.accountName ?? "",
            accountNumber: bank?.accountNumber ?? "",
            promptpayId: bank?.promptpayId ?? "",
            feePercent: bank ? bank.feePercent.toFixed(2) : "0.00",
          }
        : {
            enabled: false,
            bankName: "",
            accountName: "",
            accountNumber: "",
            promptpayId: "",
            feePercent: bank ? bank.feePercent.toFixed(2) : "0.00",
          },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load payment settings." },
      { status: 500 }
    );
  }
}
