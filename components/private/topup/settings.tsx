"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadErrorState } from "@/components/ui/errorPopup";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toggle } from "@/components/ui/toggle";
import { Toggletip } from "@/components/ui/toolTips";
import { getErrorMessage } from "@/lib/initial";
import type { BankSettingDTO, TruemoneySettingDTO } from "@/lib/paymentSetting";
import { usePaymentSettingStore } from "@/stores/paymentSettingStore";
import { toast } from "@/stores/toastStore";

function TruemoneyBlock({ initial }: { initial: TruemoneySettingDTO }) {
  const { savingTruemoney, saveTruemoney } = usePaymentSettingStore();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [phone, setPhone] = useState(initial.phone);
  const [feePercent, setFeePercent] = useState(initial.feePercent);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await saveTruemoney({ enabled, phone, feePercent });
      toast.success("บันทึกสำเร็จ", "อัปเดตการตั้งค่า TrueMoney Wallet แล้ว");
    } catch (err) {
      const msg = getErrorMessage(err, "บันทึกการตั้งค่า TrueMoney ไม่สำเร็จ");
      setFormError(msg);
      toast.error("บันทึกไม่สำเร็จ", msg);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col rounded-3xl border border-neutral-800 bg-neutral-950 p-5"
    >
      <div className="flex items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Image
            src="/truemoney.png"
            alt="TrueMoney Wallet"
            width={48}
            height={48}
            className="size-12 shrink-0 object-contain"
          />
          <h2 className="truncate text-sm font-semibold text-neutral-100">
            TrueMoney Wallet
          </h2>
        </div>

        <Badge variant={enabled ? "success" : "neutral"}>
          {enabled ? "เปิดใช้งาน" : "ปิดใช้งาน"}
        </Badge>
      </div>

      <div className="flex-1 space-y-4 py-4">
        <div className="space-y-1.5">
          <Label htmlFor="tm-phone" required={enabled}>
            เบอร์โทรศัพท์รับเงิน (ซองอั่งเปา)
          </Label>
          <Input
            id="tm-phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            disabled={savingTruemoney}
            onChange={(e) => {
              setPhone(e.target.value.replace(/\D/g, ""));
              setFormError(null);
            }}
            placeholder="0812345678"
          />
          <p className="text-xs text-neutral-500">
            ระบุตัวเลข 10 หลักขึ้นต้นด้วย 0 สำหรับรับซองของขวัญ
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label htmlFor="tm-fee">ค่าธรรมเนียม (%)</Label>
            <Toggletip
              ariaLabel="คำอธิบายค่าธรรมเนียม TrueMoney"
              content="หักเปอร์เซ็นต์จากยอดซองก่อนเติมเข้าเครดิตผู้ใช้ ใส่ 0 หากไม่หัก"
            />
          </div>
          <Input
            id="tm-fee"
            type="number"
            min="0"
            max="99.99"
            step="0.01"
            inputMode="decimal"
            value={feePercent}
            disabled={savingTruemoney}
            onChange={(e) => {
              setFeePercent(e.target.value);
              setFormError(null);
            }}
            placeholder="0.00"
          />
          <p className="text-xs text-neutral-500">
            ใส่ 0 หากไม่หักค่าธรรมเนียม (เช่น 2.90 สำหรับหัก 2.9%)
          </p>
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {formError}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-neutral-800 pt-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-neutral-300">เปิดใช้งาน</span>
          <Toggle
            checked={enabled}
            onCheckedChange={(val) => setEnabled(val)}
            ariaLabel="เปิดปิดระบบเติมเงิน TrueMoney"
            disabled={savingTruemoney}
          />
        </div>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          loading={savingTruemoney}
        >
          บันทึก
        </Button>
      </div>
    </form>
  );
}

function BankBlock({ initial }: { initial: BankSettingDTO }) {
  const { savingBank, saveBank } = usePaymentSettingStore();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [bankName, setBankName] = useState(initial.bankName);
  const [accountName, setAccountName] = useState(initial.accountName);
  const [accountNumber, setAccountNumber] = useState(initial.accountNumber);
  const [promptpayId, setPromptpayId] = useState(initial.promptpayId);
  const [feePercent, setFeePercent] = useState(initial.feePercent);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await saveBank({
        enabled,
        bankName,
        accountName,
        accountNumber,
        promptpayId,
        feePercent,
      });
      toast.success("บันทึกสำเร็จ", "อัปเดตการตั้งค่าธนาคารเรียบร้อยแล้ว");
    } catch (err) {
      const msg = getErrorMessage(err, "บันทึกการตั้งค่าธนาคารไม่สำเร็จ");
      setFormError(msg);
      toast.error("บันทึกไม่สำเร็จ", msg);
    }
  };

  const resetMessages = () => {
    setFormError(null);
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col rounded-3xl border border-neutral-800 bg-neutral-950 p-5"
    >
      <div className="flex items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Image
            src="/bank.png"
            alt="ธนาคารและพร้อมเพย์"
            width={48}
            height={48}
            className="size-12 shrink-0 object-contain"
          />
          <h2 className="truncate text-sm font-semibold text-neutral-100">
            ธนาคาร &amp; พร้อมเพย์
          </h2>
        </div>

        <Badge variant={enabled ? "success" : "neutral"}>
          {enabled ? "เปิดใช้งาน" : "ปิดใช้งาน"}
        </Badge>
      </div>

      <div className="flex-1 space-y-4 py-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="bank-name">ชื่อธนาคาร</Label>
            <Input
              id="bank-name"
              type="text"
              value={bankName}
              disabled={savingBank}
              onChange={(e) => {
                setBankName(e.target.value);
                resetMessages();
              }}
              placeholder="เช่น กสิกรไทย (KBANK)"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bank-account-name">ชื่อบัญชี</Label>
            <Input
              id="bank-account-name"
              type="text"
              value={accountName}
              disabled={savingBank}
              onChange={(e) => {
                setAccountName(e.target.value);
                resetMessages();
              }}
              placeholder="ชื่อ-นามสกุล เจ้าของบัญชี"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bank-account-number">เลขที่บัญชี</Label>
            <Input
              id="bank-account-number"
              type="text"
              value={accountNumber}
              disabled={savingBank}
              onChange={(e) => {
                setAccountNumber(e.target.value);
                resetMessages();
              }}
              placeholder="เช่น 123-4-56789-0"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bank-promptpay">PromptPay ID</Label>
            <Input
              id="bank-promptpay"
              type="text"
              value={promptpayId}
              disabled={savingBank}
              onChange={(e) => {
                setPromptpayId(e.target.value);
                resetMessages();
              }}
              placeholder="เบอร์โทรหรือเลขบัตรประชาชน"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="bank-fee">ค่าธรรมเนียม (%)</Label>
              <Toggletip
                ariaLabel="คำอธิบายค่าธรรมเนียมธนาคาร"
                content="หักเปอร์เซ็นต์จากยอดโอนก่อนเติมเข้าเครดิตผู้ใช้ ใส่ 0 หากไม่หัก"
              />
            </div>
            <Input
              id="bank-fee"
              type="number"
              min="0"
              max="99.99"
              step="0.01"
              inputMode="decimal"
              value={feePercent}
              disabled={savingBank}
              onChange={(e) => {
                setFeePercent(e.target.value);
                resetMessages();
              }}
              placeholder="0.00"
            />
          </div>
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {formError}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-neutral-800 pt-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-neutral-300">เปิดใช้งาน</span>
          <Toggle
            checked={enabled}
            onCheckedChange={(val) => setEnabled(val)}
            ariaLabel="เปิดปิดระบบเติมเงินธนาคาร"
            disabled={savingBank}
          />
        </div>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          loading={savingBank}
        >
          บันทึก
        </Button>
      </div>
    </form>
  );
}

export function TopupSettings() {
  const { truemoney, bank, loading, error, fetchSettings } =
    usePaymentSettingStore();

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  if (loading && (!truemoney || !bank)) {
    return (
      <div
        aria-busy="true"
        aria-label="กำลังโหลดตั้งค่าระบบเติมเงิน"
        className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        <div className="h-72 animate-pulse rounded-3xl border border-neutral-800 bg-neutral-950" />
        <div className="h-72 animate-pulse rounded-3xl border border-neutral-800 bg-neutral-950" />
      </div>
    );
  }

  if (error && (!truemoney || !bank)) {
    return (
      <LoadErrorState
        error={error}
        source="ตั้งค่าระบบเติมเงิน"
        onRetry={() => void fetchSettings()}
        retrying={loading}
      />
    );
  }

  if (!truemoney || !bank) return null;

  return (
    <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
      <TruemoneyBlock
        key={`truemoney-${truemoney.updatedAt}`}
        initial={truemoney}
      />
      <BankBlock key={`bank-${bank.updatedAt}`} initial={bank} />
    </div>
  );
}

export default TopupSettings;
