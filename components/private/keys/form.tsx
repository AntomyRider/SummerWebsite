"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { getErrorMessage } from "@/lib/initial";
import type { KeyType, LicenseKeyStatus } from "@/lib/keyGen";
import { useKeyStore } from "@/stores/keyStore";
import { useScriptStore } from "@/stores/scriptStore";
import { toast } from "@/stores/toastStore";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "UNUSED", label: "ยังไม่ใช้" },
  { value: "ACTIVE", label: "กำลังใช้งาน" },
  { value: "EXPIRED", label: "หมดอายุ" },
  { value: "BANNED", label: "ถูกแบน" },
];

export type LicenseKeyFormProps = {
  open: boolean;
  type: KeyType;
  onClose: () => void;
  onSuccess?: () => void;
};

export function LicenseKeyForm({
  open,
  type,
  onClose,
  onSuccess,
}: LicenseKeyFormProps) {
  const formId = useId();
  const keyInputRef = useRef<HTMLInputElement | null>(null);
  const { mutating, createManualLicenseKey } = useKeyStore();
  const { scripts, fetchScripts } = useScriptStore();

  const [keyValue, setKeyValue] = useState("");
  const [name, setName] = useState("ย้ายจากเว็บเก่า");
  const [scriptId, setScriptId] = useState("");
  const [status, setStatus] = useState<LicenseKeyStatus>("ACTIVE");
  const [expiresAt, setExpiresAt] = useState("");
  const [remainingHint, setRemainingHint] = useState<string>(
    "เว้นว่างไว้หากคีย์ยังไม่เริ่มนับเวลา"
  );

  const [keyError, setKeyError] = useState<string | null>(null);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || type !== "SCRIPT") return;
    if (scripts.length === 0) {
      void fetchScripts();
    }
  }, [fetchScripts, open, scripts.length, type]);

  const scriptOptions = useMemo<SelectOption[]>(
    () =>
      scripts.map((s) => ({
        value: s.id,
        label: `${s.name} (${s.slug})`,
      })),
    [scripts]
  );

  const title = type === "PROGRAM" ? "เพิ่มคีย์โปรแกรม" : "เพิ่มคีย์สคริปต์";

  const handleClose = () => {
    setKeyError(null);
    setScriptError(null);
    setSubmitError(null);
    onClose();
  };

  const handleExpiresChange = (val: string) => {
    setExpiresAt(val);
    if (!val) {
      setRemainingHint("เว้นว่างไว้หากคีย์ยังไม่เริ่มนับเวลา");
      return;
    }
    const target = new Date(val);
    if (Number.isNaN(target.getTime())) return;
    const diffMs = target.getTime() - Date.now();
    if (diffMs > 0) {
      const days = Math.min(3650, Math.max(1, Math.ceil(diffMs / 86400000)));
      setRemainingHint(`เหลือประมาณ ${days} วัน`);
      if (status === "UNUSED" || status === "EXPIRED") setStatus("ACTIVE");
    } else {
      setRemainingHint("เลยวันหมดอายุแล้ว");
      if (status === "UNUSED" || status === "ACTIVE") setStatus("EXPIRED");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setKeyError(null);
    setScriptError(null);
    setSubmitError(null);

    const trimmedKey = keyValue.trim();
    if (!trimmedKey) {
      const msg = "กรุณาระบุรหัสคีย์";
      setKeyError(msg);
      toast.warning("กรุณากรอกข้อมูล", msg);
      return;
    }
    if (/\s/.test(trimmedKey)) {
      const msg = "รหัสคีย์ต้องไม่มีช่องว่าง";
      setKeyError(msg);
      toast.warning("รูปแบบคีย์ไม่ถูกต้อง", msg);
      return;
    }
    if (type === "SCRIPT" && !scriptId) {
      const msg = "กรุณาเลือกสคริปต์ / เกมสำหรับคีย์นี้";
      setScriptError(msg);
      toast.warning("กรุณาเลือกข้อมูล", msg);
      return;
    }

    let isoExpires: string | null = null;
    let derivedDays = 1;
    if (expiresAt.trim()) {
      const parsed = new Date(expiresAt);
      if (Number.isNaN(parsed.getTime())) {
        const msg = "วันหมดอายุไม่ถูกต้อง";
        setSubmitError(msg);
        toast.error(title + "ไม่สำเร็จ", msg);
        return;
      }
      isoExpires = parsed.toISOString();
      const diffMs = parsed.getTime() - Date.now();
      derivedDays =
        diffMs > 0 ? Math.min(3650, Math.max(1, Math.ceil(diffMs / 86400000))) : 1;
    }

    try {
      await createManualLicenseKey({
        key: trimmedKey,
        name: name.trim() || "ย้ายจากเว็บเก่า",
        type,
        scriptId: type === "SCRIPT" ? scriptId : null,
        durationDays: derivedDays,
        status,
        expiresAt: isoExpires,
      });
      toast.success(`${title}สำเร็จ`, trimmedKey);
      onClose();
      onSuccess?.();
    } catch (err) {
      const msg = getErrorMessage(err, "เพิ่มคีย์ไม่สำเร็จ");
      setSubmitError(msg);
      toast.error(`${title}ไม่สำเร็จ`, msg);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      size="md"
      preventClose={mutating}
      initialFocusRef={keyInputRef}
      footer={
        <>
          <Button
            variant="outline"
            size="md"
            disabled={mutating}
            onClick={handleClose}
          >
            ยกเลิก
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            loading={mutating}
          >
            เพิ่มคีย์
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4"
      >
        {submitError && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {submitError}
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="manual-key-value" required>
            รหัสคีย์ (กำหนดเอง)
          </Label>
          <Input
            ref={keyInputRef}
            id="manual-key-value"
            type="text"
            maxLength={120}
            value={keyValue}
            error={keyError}
            disabled={mutating}
            onChange={(e) => {
              setKeyValue(e.target.value);
              if (keyError) setKeyError(null);
            }}
            placeholder="เช่น HERTZ-OLD1-OLD2-OLD3"
            className="font-mono"
          />
        </div>

        {type === "SCRIPT" && (
          <div className="space-y-1.5">
            <Label htmlFor="manual-key-script" required>
              สคริปต์ / เกม (ล็อกสิทธิ์เฉพาะเกม)
            </Label>
            <Select
              id="manual-key-script"
              ariaLabel="เลือกสคริปต์ / เกม"
              options={scriptOptions}
              value={scriptId}
              error={scriptError}
              placeholder={
                scriptOptions.length > 0
                  ? "เลือกสคริปต์ / เกม..."
                  : "ยังไม่มีสคริปต์ในระบบ"
              }
              onChange={(val) => {
                setScriptId(val);
                if (scriptError) setScriptError(null);
              }}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="manual-key-name">ชื่อรหัส / ชุดคีย์</Label>
            <Input
              id="manual-key-name"
              type="text"
              maxLength={80}
              value={name}
              disabled={mutating}
              onChange={(e) => setName(e.target.value)}
              placeholder="ย้ายจากเว็บเก่า"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="manual-key-status">สถานะ</Label>
            <Select
              id="manual-key-status"
              ariaLabel="เลือกสถานะคีย์"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(val) => setStatus(val as LicenseKeyStatus)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="manual-key-expires">วันหมดอายุ (ไม่บังคับ)</Label>
          <DatePicker
            id="manual-key-expires"
            ariaLabel="เลือกวันหมดอายุ"
            value={expiresAt}
            includeTime
            disabled={mutating}
            onChange={handleExpiresChange}
            placeholder="เลือกวันหมดอายุ..."
          />
          <p className="px-2 text-[10px] text-neutral-500">{remainingHint}</p>
        </div>
      </form>
    </Modal>
  );
}

export default LicenseKeyForm;
