"use client";

import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { getErrorMessage } from "@/lib/initial";
import { useKeyStore } from "@/stores/keyStore";
import { useScriptStore } from "@/stores/scriptStore";
import { toast } from "@/stores/toastStore";

export type AssignScriptModalProps = {
  open: boolean;
  batchId: string | null;
  batchName: string;
  currentScriptId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
};

export function AssignScriptModal({
  open,
  batchId,
  batchName,
  currentScriptId,
  onClose,
  onSuccess,
}: AssignScriptModalProps) {
  const formId = useId();
  const { scripts, fetchScripts } = useScriptStore();
  const { mutating, assignBatchScript } = useKeyStore();

  const [scriptId, setScriptId] = useState(currentScriptId ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (scripts.length === 0) {
      void fetchScripts();
    }
  }, [fetchScripts, open, scripts.length]);

  const options = useMemo<SelectOption[]>(
    () =>
      scripts.map((s) => ({
        value: s.id,
        label: `${s.name} (${s.slug})`,
      })),
    [scripts]
  );

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!batchId) return;
    setError(null);

    if (!scriptId) {
      const msg = "กรุณาเลือกสคริปต์ / เกม";
      setError(msg);
      toast.warning("กรุณาเลือกข้อมูล", msg);
      return;
    }

    try {
      const updated = await assignBatchScript(batchId, scriptId);
      toast.success(
        "ผูกสคริปต์สำเร็จ",
        `${updated.name} → ${updated.script?.name ?? ""}`
      );
      onClose();
      onSuccess?.();
    } catch (err) {
      const msg = getErrorMessage(err, "ผูกสคริปต์ไม่สำเร็จ");
      setError(msg);
      toast.error("ผูกสคริปต์ไม่สำเร็จ", msg);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="ผูกสคริปต์ / เกมให้ชุดคีย์"
      size="md"
      preventClose={mutating}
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
            บันทึก
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4"
      >
        <p className="text-xs text-neutral-400">
          ชุดคีย์:{" "}
          <span className="font-medium text-neutral-100">{batchName}</span>{" "}
          (มีผลกับทุกคีย์ในชุดนี้)
        </p>

        <div className="space-y-1.5">
          <Label htmlFor="assign-script-select" required>
            สคริปต์ / เกม
          </Label>
          <Select
            id="assign-script-select"
            ariaLabel="เลือกสคริปต์ / เกม"
            options={options}
            value={scriptId}
            error={error}
            placeholder={
              options.length > 0
                ? "เลือกสคริปต์ / เกม..."
                : "ยังไม่มีสคริปต์ในระบบ"
            }
            onChange={(val) => {
              setScriptId(val);
              if (error) setError(null);
            }}
          />
        </div>
      </form>
    </Modal>
  );
}

export default AssignScriptModal;
