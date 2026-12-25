import { NextRequest, NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import { getPrismaErrorCode } from "@/lib/category";
import { fromSatang, toSatang } from "@/lib/order";
import {
  calculateNetAmountSatang,
  normalizeDigits,
} from "@/lib/paymentSetting";
import { prisma } from "@/lib/prisma";
import {
  extractVoucherCode,
  redeemTruemoneyVoucher,
} from "@/lib/truemoney";

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser();
  if (!auth.ok) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบด้วย Discord ก่อนทำรายการเติมเงิน" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "ข้อมูลคำขอไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const voucherUrl =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>).voucherUrl
      : undefined;

  if (typeof voucherUrl !== "string" || !voucherUrl.trim()) {
    return NextResponse.json(
      { error: "กรุณาระบุลิงก์ซองของขวัญ TrueMoney" },
      { status: 400 }
    );
  }

  const voucherCode = extractVoucherCode(voucherUrl);
  if (!voucherCode) {
    return NextResponse.json(
      {
        error:
          "รหัสซองอั่งเปาต้องมีความยาว 35 ตัวอักษร กรุณาตรวจสอบลิงก์ซองของขวัญอีกครั้ง",
      },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.truemoneyTransaction.findUnique({
      where: { voucherCode },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "ซองของขวัญนี้ถูกใช้งานในระบบไปแล้ว" },
        { status: 400 }
      );
    }

    const setting = await prisma.truemoneySetting.findFirst({
      select: { enabled: true, phone: true, feePercent: true },
    });

    if (!setting || !setting.enabled || !setting.phone) {
      return NextResponse.json(
        {
          error:
            "ระบบ TrueMoney ยังไม่เปิดใช้งานหรือยังไม่ได้ตั้งค่าเบอร์รับเงิน กรุณาติดต่อแอดมิน",
        },
        { status: 400 }
      );
    }

    const cleanPhone = normalizeDigits(setting.phone);
    if (!/^0[0-9]{9}$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: "เบอร์โทรศัพท์ผู้รับในระบบไม่ถูกต้อง กรุณาติดต่อแอดมิน" },
        { status: 400 }
      );
    }

    const redeemed = await redeemTruemoneyVoucher(cleanPhone, voucherCode);
    if (!redeemed.ok) {
      return NextResponse.json({ error: redeemed.error }, { status: 400 });
    }

    const feePercent = setting.feePercent.toFixed(2);
    const { feeSatang, netSatang } = calculateNetAmountSatang(
      redeemed.amountSatang,
      feePercent
    );
    const feeAmount = fromSatang(feeSatang);
    const netAmount = fromSatang(netSatang);
    const hasFee = feeSatang > BigInt(0);

    const noteParts = [
      `เติมเงินผ่านซองของขวัญ TrueMoney${
        redeemed.senderName ? ` (ผู้ส่ง: ${redeemed.senderName})` : ""
      }`,
      ...(hasFee
        ? [`ยอดซอง ฿${redeemed.amount} ค่าธรรมเนียม ${feePercent}% (-฿${feeAmount})`]
        : []),
    ];

    const result = await prisma.$transaction(async (tx) => {
      const lockedUsers = await tx.$queryRaw<
        Array<{ id: string; balance: { toString(): string } }>
      >`SELECT id, balance FROM "User" WHERE id = ${auth.user.id} FOR UPDATE`;

      const currentUser = lockedUsers[0];
      if (!currentUser) {
        throw new Error("USER_NOT_FOUND");
      }

      const nextBalance = fromSatang(
        toSatang(currentUser.balance.toString()) + netSatang
      );

      await tx.user.update({
        where: { id: auth.user.id },
        data: { balance: nextBalance },
      });

      const payment = await tx.payment.create({
        data: {
          userId: auth.user.id,
          amount: netAmount,
          method: "TRUEMONEY",
          status: "SUCCESS",
          note: noteParts.join(" · "),
          truemoney: {
            create: {
              voucherCode,
              receiverPhone: cleanPhone,
              senderName: redeemed.senderName,
            },
          },
        },
        select: { id: true },
      });

      return {
        paymentId: payment.id,
        balance: nextBalance,
      };
    });

    return NextResponse.json(
      {
        paymentId: result.paymentId,
        amount: netAmount,
        grossAmount: redeemed.amount,
        feePercent,
        feeAmount,
        senderName: redeemed.senderName,
        balance: result.balance,
      },
      { status: 201 }
    );
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return NextResponse.json(
        { error: "ซองของขวัญนี้ถูกใช้งานในระบบไปแล้ว" },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "USER_NOT_FOUND") {
      return NextResponse.json({ error: "ไม่พบบัญชีผู้ใช้" }, { status: 404 });
    }
    console.error("TrueMoney redeem error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการประมวลผลการเติมเงิน" },
      { status: 500 }
    );
  }
}
