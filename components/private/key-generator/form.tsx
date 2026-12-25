"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { useFormState } from "@/lib/initial";
import type { KeyBatchDetailDTO, KeyType } from "@/lib/keyGen";
import { useKeyStore } from "@/stores/keyStore";
import { useScriptStore } from "@/stores/scriptStore";
import { toast } from "@/stores/toastStore";

type KeyGenFormState = {
  name: string;
  prefix: string;
  type: KeyType;
  scriptId: string;
  durationDays: string;
  count: string;
};

const KEY_TYPE_OPTIONS: SelectOption[] = [
  { value: "SCRIPT", label: "สคริปต์" },
  { value: "PROGRAM", label: "โปรแกรม" },
];

export type KeyGeneratorFormProps = {
  open: boolean;
  onClose: () => void;
  onGenerated?: (batch: KeyBatchDetailDTO) => void;
};

function previewPrefix(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "SUMMER";
}

export function KeyGeneratorForm({
  open,
  onClose,
  onGenerated,
}: KeyGeneratorFormProps) {
  const formId = useId();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const { mutating, generateKeys } = useKeyStore();
  const { scripts, fetchScripts } = useScriptStore();

  useEffect(() => {
    if (!open) return;
    if (scripts.length === 0) {
      void fetchScripts();
    }
  }, [fetchScripts, open, scripts.length]);

  const scriptOptions = useMemo<SelectOption[]>(
    () =>
      scripts.map((s) => ({
        value: s.id,
        label: `${s.name} (${s.slug})`,
      })),
    [scripts]
  );

  const { values, error, setError, handleChange, handleValue, handleSubmit } =
    useFormState<KeyGenFormState>({
      name: "",
      prefix: "",
      type: "SCRIPT",
      scriptId: "",
      durationDays: "30",
      count: "5",
    });

  const resolvedPrefix = previewPrefix(values.prefix);

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (current) => {
    const name = current.name.trim();
    if (!name) {
      throw new Error("กรุณากรอกชื่อคีย์ / รหัส");
    }

    if (current.type === "SCRIPT" && !current.scriptId) {
      throw new Error("กรุณาเลือกสคริปต์ / เกมสำหรับคีย์นี้");
    }

    const durationDays = Number(current.durationDays);
    if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 3650) {
      throw new Error("จำนวนวันต้องเป็นจำนวนเต็มระหว่าง 1–3650");
    }

    const count = Number(current.count);
    if (!Number.isInteger(count) || count < 1 || count > 500) {
      throw new Error("จำนวนคีย์ต้องเป็นจำนวนเต็มระหว่าง 1–500");
    }

    const created = await generateKeys({
      name,
      prefix: current.prefix.trim() || undefined,
      type: current.type,
      scriptId: current.type === "SCRIPT" ? current.scriptId : null,
      durationDays,
      count,
    });
    toast.success("เจนคีย์สำเร็จ", `${created.name} (x${created.count})`);
    onClose();
    onGenerated?.(created);
  }, "เจนคีย์ไม่สำเร็จ");

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="เจนคีย์ใหม่"
      size="md"
      preventClose={mutating}
      initialFocusRef={nameInputRef}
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
            เจนคีย์
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="keygen-name" required>
            ชื่อคีย์ / รหัส
          </Label>
          <Input
            ref={nameInputRef}
            id="keygen-name"
            type="text"
            required
            maxLength={80}
            value={values.name}
            onChange={handleChange("name")}
            placeholder="เช่น Hertz Manager, BloxFruits, Anime Adventure"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="keygen-type" required>
            ประเภทคีย์
          </Label>
          <Select
            id="keygen-type"
            ariaLabel="เลือกประเภทคีย์"
            options={KEY_TYPE_OPTIONS}
            value={values.type}
            onChange={(val) => handleValue("type")(val as KeyType)}
          />
        </div>

        {values.type === "SCRIPT" && (
          <div className="space-y-1.5">
            <Label htmlFor="keygen-script" required>
              สคริปต์ / เกม (ล็อกสิทธิ์เฉพาะเกม)
            </Label>
            <Select
              id="keygen-script"
              ariaLabel="เลือกสคริปต์ / เกม"
              options={scriptOptions}
              value={values.scriptId}
              placeholder={
                scriptOptions.length > 0
                  ? "เลือกสคริปต์ / เกม..."
                  : "ยังไม่มีสคริปต์ กรุณาเพิ่มที่หน้าจัดการสคริปต์"
              }
              onChange={(val) => handleValue("scriptId")(val)}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="keygen-prefix">
            ชื่อขึ้นต้น (Prefix) — เว้นว่างใช้ SUMMER
          </Label>
          <Input
            id="keygen-prefix"
            type="text"
            maxLength={16}
            value={values.prefix}
            onChange={handleChange("prefix")}
            placeholder="SUMMER"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="keygen-days" required>
              จำนวนวัน
            </Label>
            <Input
              id="keygen-days"
              type="number"
              min={1}
              max={3650}
              required
              value={values.durationDays}
              onChange={handleChange("durationDays")}
              placeholder="30"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="keygen-count" required>
              จำนวนคีย์
            </Label>
            <Input
              id="keygen-count"
              type="number"
              min={1}
              max={500}
              required
              value={values.count}
              onChange={handleChange("count")}
              placeholder="5"
            />
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 px-3.5 py-2.5 text-xs">
          <span className="text-neutral-500">ตัวอย่างรูปแบบคีย์: </span>
          <span className="font-mono font-medium text-neutral-100">
            {resolvedPrefix}-A8K2-P9M4-X3Q7
          </span>
        </div>
      </form>
    </Modal>
  );
}

export default KeyGeneratorForm;
