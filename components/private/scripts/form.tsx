"use client";

import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { TextArea } from "@/components/ui/textArea";
import { Toggle } from "@/components/ui/toggle";
import { useFormState } from "@/lib/initial";
import { normalizeSlug, type ScriptDTO } from "@/lib/script";
import { useScriptStore } from "@/stores/scriptStore";
import { toast } from "@/stores/toastStore";

type ScriptFormState = {
  name: string;
  slug: string;
  version: string;
  githubRepo: string;
  githubBranch: string;
  githubPath: string;
  description: string;
  requireKey: boolean;
  requireHwid: boolean;
  isActive: boolean;
};

export type ScriptFormProps = {
  open: boolean;
  script?: ScriptDTO | null;
  onClose: () => void;
  onSuccess?: () => void;
};

export function ScriptForm({
  open,
  script = null,
  onClose,
  onSuccess,
}: ScriptFormProps) {
  const formId = useId();
  const nameRef = useRef<HTMLInputElement | null>(null);
  const { mutating, createScript, updateScript } = useScriptStore();

  const {
    values,
    error,
    setError,
    handleChange,
    handleValue,
    handleSubmit,
  } = useFormState<ScriptFormState>({
    name: script?.name ?? "",
    slug: script?.slug ?? "",
    version: script?.version ?? "1.0.0",
    githubRepo: script?.githubRepo ?? "",
    githubBranch: script?.githubBranch ?? "main",
    githubPath: script?.githubPath ?? "",
    description: script?.description ?? "",
    requireKey: script?.requireKey ?? true,
    requireHwid: script?.requireHwid ?? true,
    isActive: script?.isActive ?? true,
  });

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (current) => {
    const name = current.name.trim();
    if (!name) throw new Error("กรุณากรอกชื่อสคริปต์");

    const slug = normalizeSlug(current.slug || name);
    if (!slug) {
      throw new Error("slug ต้องเป็นตัวอักษรภาษาอังกฤษ ตัวเลข หรือขีด (-)");
    }

    const githubRepo = current.githubRepo.trim();
    if (!githubRepo) throw new Error("กรุณาระบุ GitHub Repo (owner/repo)");

    const githubPath = current.githubPath.trim();
    if (!githubPath) throw new Error("กรุณาระบุ Path ไฟล์บน GitHub");

    const payload = {
      name,
      slug,
      version: current.version.trim() || "1.0.0",
      githubRepo,
      githubBranch: current.githubBranch.trim() || "main",
      githubPath,
      description: current.description.trim() || null,
      requireKey: current.requireKey,
      requireHwid: current.requireHwid,
      isActive: current.isActive,
    };

    if (script) {
      await updateScript(script.id, payload);
      toast.success("แก้ไขสคริปต์สำเร็จ", name);
    } else {
      await createScript(payload);
      toast.success("เพิ่มสคริปต์สำเร็จ", `${name} (กด Sync เพื่อดึงไฟล์จาก GitHub)`);
    }
    onClose();
    onSuccess?.();
  }, "บันทึกสคริปต์ไม่สำเร็จ");

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={script ? "แก้ไขสคริปต์" : "เพิ่มสคริปต์ใหม่"}
      size="xl"
      preventClose={mutating}
      initialFocusRef={nameRef}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-300">เปิดใช้งาน</span>
            <Toggle
              checked={values.isActive}
              onCheckedChange={handleValue("isActive")}
              ariaLabel="เปิดใช้งานสคริปต์"
              disabled={mutating}
            />
          </div>
          <div className="flex items-center gap-2">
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
              {script ? "บันทึกการแก้ไข" : "เพิ่มสคริปต์"}
            </Button>
          </div>
        </div>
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="script-name" required>
              ชื่อสคริปต์
            </Label>
            <Input
              ref={nameRef}
              id="script-name"
              type="text"
              maxLength={100}
              value={values.name}
              onChange={handleChange("name")}
              placeholder="เช่น Anime Adventures"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="script-version">เวอร์ชัน</Label>
            <Input
              id="script-version"
              type="text"
              maxLength={32}
              value={values.version}
              onChange={handleChange("version")}
              placeholder="1.0.0"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="script-slug" required>
            Slug (รหัสอ้างอิงสคริปต์)
          </Label>
          <Input
            id="script-slug"
            type="text"
            maxLength={64}
            value={values.slug}
            onChange={handleChange("slug")}
            placeholder="anime-adventures"
            className="font-mono"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="script-repo" required>
              Private GitHub Repo
            </Label>
            <Input
              id="script-repo"
              type="text"
              maxLength={140}
              value={values.githubRepo}
              onChange={handleChange("githubRepo")}
              placeholder="owner/repo"
              className="font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="script-branch">Branch</Label>
            <Input
              id="script-branch"
              type="text"
              maxLength={100}
              value={values.githubBranch}
              onChange={handleChange("githubBranch")}
              placeholder="main"
              className="font-mono"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="script-path" required>
            Path ไฟล์ใน Repo
          </Label>
          <Input
            id="script-path"
            type="text"
            maxLength={400}
            value={values.githubPath}
            onChange={handleChange("githubPath")}
            placeholder="Anime Adventures/normal/dist/AnimeAdventures.obf.lua"
            className="font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="script-desc">รายละเอียด (ไม่บังคับ)</Label>
          <TextArea
            id="script-desc"
            rows={2}
            maxLength={1000}
            value={values.description}
            onChange={handleChange("description")}
            placeholder="หมายเหตุเกี่ยวกับสคริปต์..."
          />
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/50 p-3.5 sm:grid-cols-2">
          <Toggle
            checked={values.requireKey}
            onCheckedChange={handleValue("requireKey")}
            label="ต้องใช้คีย์"
            description="ตรวจ LicenseKey ก่อนส่งสคริปต์"
            disabled={mutating}
          />
          <Toggle
            checked={values.requireHwid}
            onCheckedChange={handleValue("requireHwid")}
            label="ล็อก HWID"
            description="ผูกคีย์กับเครื่องที่ใช้งานครั้งแรก"
            disabled={mutating}
          />
        </div>
      </form>
    </Modal>
  );
}

export default ScriptForm;
