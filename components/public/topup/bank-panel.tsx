"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/toolTips";
import { toast } from "@/stores/toastStore";
import type { PublicPaymentSettings } from "@/stores/paymentStore";

export type BankPanelProps = {
  bank: PublicPaymentSettings["bank"];
  onSwitchToTrueMoney: () => void;
};

export function BankPanel({ bank, onSwitchToTrueMoney }: BankPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, value: string, label?: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.info("คัดลอกแล้ว", label ? `คัดลอก${label}เรียบร้อย` : value);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      toast.error("คัดลอกไม่สำเร็จ", "กรุณาคัดลอกข้อมูลด้วยตนเอง");
    }
  };

  if (!bank.enabled) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/60 px-5 py-10 text-center">
        <Image
          src="/bank.png"
          alt="ธนาคารและพร้อมเพย์"
          width={56}
          height={56}
          className="size-14 shrink-0 object-contain"
        />
        <Badge variant="info">เร็วๆ นี้</Badge>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-neutral-100">
            ระบบโอนเงินผ่านธนาคาร &amp; พร้อมเพย์
          </h3>
          <p className="max-w-sm text-xs leading-relaxed text-neutral-400">
            ช่องทางนี้ยังไม่เปิดใช้งานในขณะนี้ สามารถเติมเงินผ่าน TrueMoney Wallet ได้ทันที
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onSwitchToTrueMoney}>
          <span>ไปที่ TrueMoney</span>
          <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
        </Button>
      </div>
    );
  }

  const numericFee = Number(bank.feePercent);
  const hasFee = Number.isFinite(numericFee) && numericFee > 0;

  const rows = [
    { key: "bankName", label: "ธนาคาร", value: bank.bankName, copyable: false },
    {
      key: "accountName",
      label: "ชื่อบัญชี",
      value: bank.accountName,
      copyable: false,
    },
    {
      key: "accountNumber",
      label: "เลขที่บัญชี",
      value: bank.accountNumber,
      copyable: true,
    },
    {
      key: "promptpayId",
      label: "PromptPay ID",
      value: bank.promptpayId,
      copyable: true,
    },
    {
      key: "feePercent",
      label: "ค่าธรรมเนียม",
      value: hasFee ? `${bank.feePercent}%` : "ฟรี 0%",
      copyable: false,
    },
  ].filter((row) => Boolean(row.value));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-neutral-100">
            ข้อมูลบัญชีสำหรับโอนเงิน
          </h3>
          <Badge variant="warning">ยังไม่รองรับตรวจสลิปอัตโนมัติ</Badge>
        </div>

        <dl className="divide-y divide-neutral-800/80 text-xs">
          {rows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <dt className="text-neutral-400">{row.label}</dt>
              <dd className="flex items-center gap-2 font-medium text-neutral-100">
                <span className={row.copyable ? "font-mono tabular-nums" : ""}>
                  {row.value}
                </span>
                {row.copyable && (
                  <Tooltip
                    content={
                      copiedKey === row.key
                        ? "คัดลอกแล้ว"
                        : `คัดลอก ${row.label}`
                    }
                  >
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`คัดลอก ${row.label}`}
                      onClick={() =>
                        void handleCopy(row.key, row.value, row.label)
                      }
                    >
                      {copiedKey === row.key ? (
                        <Check
                          className="size-3 text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="size-3" aria-hidden="true" />
                      )}
                    </Button>
                  </Tooltip>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="text-xs text-neutral-500">
        หลังโอนเงินแล้วกรุณาติดต่อแอดมินพร้อมสลิปเพื่อปรับยอด หรือใช้ TrueMoney Wallet เพื่อเติมอัตโนมัติทันที
      </p>
    </div>
  );
}

export default BankPanel;
