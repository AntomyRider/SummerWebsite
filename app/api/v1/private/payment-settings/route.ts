import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import {
  serializeBankSetting,
  serializeTruemoneySetting,
  validateBankSettingInput,
  validateTruemoneySettingInput,
} from "@/lib/paymentSetting";
import { prisma } from "@/lib/prisma";

async function ensureTruemoneySetting() {
  const existing = await prisma.truemoneySetting.findFirst();
  if (existing) return existing;
  return prisma.truemoneySetting.create({
    data: { enabled: false, phone: null },
  });
}

async function ensureBankSetting() {
  const existing = await prisma.bankSetting.findFirst();
  if (existing) return existing;
  return prisma.bankSetting.create({
    data: {
      enabled: false,
      bankName: null,
      accountName: null,
      accountNumber: null,
      promptpayId: null,
    },
  });
}

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [truemoney, bank] = await Promise.all([
      ensureTruemoneySetting(),
      ensureBankSetting(),
    ]);

    return NextResponse.json({
      truemoney: serializeTruemoneySetting(truemoney),
      bank: serializeBankSetting(bank),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load payment settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const hasTruemoney = Object.prototype.hasOwnProperty.call(record, "truemoney");
  const hasBank = Object.prototype.hasOwnProperty.call(record, "bank");

  if (!hasTruemoney && !hasBank) {
    return NextResponse.json(
      { error: "At least one of 'truemoney' or 'bank' must be provided." },
      { status: 400 }
    );
  }

  try {
    let nextTruemoney = null;
    let nextBank = null;

    if (hasTruemoney) {
      const parsed = validateTruemoneySettingInput(record.truemoney);
      if (!parsed.ok) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }
      const existing = await ensureTruemoneySetting();
      nextTruemoney = await prisma.truemoneySetting.update({
        where: { id: existing.id },
        data: parsed.data,
      });
    } else {
      nextTruemoney = await ensureTruemoneySetting();
    }

    if (hasBank) {
      const parsed = validateBankSettingInput(record.bank);
      if (!parsed.ok) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }
      const existing = await ensureBankSetting();
      nextBank = await prisma.bankSetting.update({
        where: { id: existing.id },
        data: parsed.data,
      });
    } else {
      nextBank = await ensureBankSetting();
    }

    return NextResponse.json({
      truemoney: serializeTruemoneySetting(nextTruemoney),
      bank: serializeBankSetting(nextBank),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save payment settings." },
      { status: 500 }
    );
  }
}
