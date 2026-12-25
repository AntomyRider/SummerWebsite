"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getErrorMessage } from "@/lib/initial";
import { usePaymentStore } from "@/stores/paymentStore";
import { toast } from "@/stores/toastStore";

function extractClientVoucherCode(input: string): string | null {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/[?&]v=([a-zA-Z0-9]+)/);
  const code = urlMatch ? urlMatch[1] : trimmed;
  return /^[a-zA-Z0-9]{35}$/.test(code) ? code : null;
}

export type TrueMoneyFormProps = {
  enabled: boolean;
  feePercent?: string;
};

export function TrueMoneyForm({
  enabled,
  feePercent = "0.00",
}: TrueMoneyFormProps) {
  const numericFee = Number(feePercent);
  const hasFee = Number.isFinite(numericFee) && numericFee > 0;
  const { submitting, redeemTrueMoney } = usePaymentStore();
  const [voucherUrl, setVoucherUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!enabled || submitting) return;

    const trimmed = voucherUrl.trim();
    if (!trimmed) {
      const msg = "กรุณากรอกหรือวางลิงก์ซองของขวัญ TrueMoney";
      setFormError(msg);
      toast.warning("กรุณากรอกข้อมูล", msg);
      return;
    }

    if (!extractClientVoucherCode(trimmed)) {
      const msg = "รหัสซองอั่งเปาต้องมีความยาว 35 ตัวอักษร กรุณาตรวจสอบลิงก์อีกครั้ง";
      setFormError(msg);
      toast.warning("ลิงก์ไม่ถูกต้อง", msg);
      return;
    }

    setFormError(null);

    try {
      const result = await redeemTrueMoney(trimmed);
      setVoucherUrl("");
      window.dispatchEvent(
        new CustomEvent("balance:updated", {
          detail: { balance: result.balance },
        })
      );
      toast.topup({
        amount: result.amount,
        grossAmount: result.grossAmount,
        feePercent: result.feePercent,
        feeAmount: result.feeAmount,
        senderName: result.senderName,
        balance: result.balance,
        channel: "TrueMoney Wallet",
      });
    } catch (err) {
      const msg = getErrorMessage(err, "แลกรับซองของขวัญไม่สำเร็จ");
      setFormError(msg);
      toast.error("เติมเงินไม่สำเร็จ", msg);
    }
  };

  if (!enabled) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/60 px-5 py-10 text-center">
        <Image
          src="/truemoney.png"
          alt="TrueMoney Wallet"
          width={56}
          height={56}
          className="size-14 shrink-0 object-contain"
        />
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-neutral-200">
            ปิดรับเติมเงิน TrueMoney ชั่วคราว
          </h3>
          <p className="text-xs text-neutral-500">
            แอดมินปิดช่องทางนี้อยู่ในขณะนี้ กรุณาเลือกช่องทางอื่นหรือลองใหม่ภายหลัง
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="truemoney-voucher-input" required>
            ลิงก์ซองของขวัญ TrueMoney
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <Input
              id="truemoney-voucher-input"
              type="text"
              value={voucherUrl}
              disabled={submitting}
              error={formError}
              onChange={(e) => {
                setVoucherUrl(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="https://gift.truemoney.com/campaign/?v=..."
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={submitting}
              disabled={!voucherUrl.trim()}
              className="shrink-0"
            >
              เติมเงิน
            </Button>
          </div>
          <p className="text-xs text-neutral-500">
            {hasFee
              ? `ค่าธรรมเนียม ${feePercent}% หักจากยอดซองอัตโนมัติก่อนเพิ่มเข้ากระเป๋า`
              : "ไม่มีค่าธรรมเนียม ยอดเงินเข้ากระเป๋าเต็มจำนวนทันที"}
          </p>
        </div>
      </form>

      <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4">
        <h3 className="text-xs font-medium text-neutral-100">
          วิธีสร้างซองของขวัญเพื่อเติมเงิน
        </h3>
        <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-neutral-400">
          {[
            "เปิดแอป TrueMoney ไปที่เมนู โอนเงิน แล้วเลือก ส่งซองของขวัญ",
            "ใส่จำนวนเงินที่ต้องการเติม และเลือกประเภท แบ่งจำนวนเงินเท่ากัน",
            "กำหนดจำนวนผู้รับซองเป็น 1 คน",
            "ยืนยันสร้างซอง แล้วคัดลอกลิงก์มาวางในช่องด้านบน",
          ].map((step, index) => (
            <li key={step} className="flex items-start gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-xs tabular-nums text-neutral-300">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export default TrueMoneyForm;
