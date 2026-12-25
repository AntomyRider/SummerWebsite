"use client";

import { useId, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Toggle } from "@/components/ui/toggle";
import type { CategoryDTO } from "@/lib/category";
import { useFormState } from "@/lib/initial";
import { useCategoryStore } from "@/stores/categoryStore";
import { toast } from "@/stores/toastStore";

type CategoryFormState = {
  name: string;
  image: string;
  isActive: boolean;
};

export type CategoryFormProps = {
  open: boolean;
  category?: CategoryDTO | null;
  onClose: () => void;
  onSuccess?: () => void;
};

export function CategoryForm({
  open,
  category = null,
  onClose,
  onSuccess,
}: CategoryFormProps) {
  const formId = useId();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const { mutating, createCategory, updateCategory } = useCategoryStore();

  const {
    values,
    error,
    setError,
    handleChange,
    handleValue,
    handleSubmit,
  } = useFormState<CategoryFormState>({
    name: category?.name ?? "",
    image: category?.image ?? "",
    isActive: category?.isActive ?? true,
  });

  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const previewSrc = values.image.trim();
  const showPreviewImage = Boolean(previewSrc) && failedSrc !== previewSrc;

  const handleClose = () => {
    setError(null);
    setFailedSrc(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (current) => {
    const trimmedName = current.name.trim();
    if (!trimmedName) {
      throw new Error("กรุณากรอกชื่อหมวดหมู่");
    }

    const payload = {
      name: trimmedName,
      image: current.image.trim() || null,
      isActive: current.isActive,
    };

    if (category) {
      await updateCategory(category.id, payload);
      toast.success("แก้ไขหมวดหมู่สำเร็จ", trimmedName);
    } else {
      await createCategory(payload);
      toast.success("สร้างหมวดหมู่สำเร็จ", trimmedName);
    }
    onClose();
    onSuccess?.();
  }, "บันทึกหมวดหมู่ไม่สำเร็จ");

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={category ? "แก้ไขหมวดหมู่" : "สร้างหมวดหมู่ใหม่"}
      size="md"
      preventClose={mutating}
      initialFocusRef={nameInputRef}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Toggle
            checked={values.isActive}
            onCheckedChange={handleValue("isActive")}
            ariaLabel="เปิดใช้งานหมวดหมู่"
            disabled={mutating}
          />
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
              {category ? "บันทึกการแก้ไข" : "สร้างหมวดหมู่"}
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

        <div className="space-y-1.5">
          <Label htmlFor="category-name" required>
            ชื่อหมวดหมู่
          </Label>
          <Input
            ref={nameInputRef}
            id="category-name"
            type="text"
            required
            maxLength={100}
            value={values.name}
            onChange={handleChange("name")}
            placeholder="เช่น Blox Fruits"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="category-image">ลิงก์รูปภาพ</Label>
          <Input
            id="category-image"
            type="text"
            value={values.image}
            onChange={handleChange("image")}
            placeholder="https://... หรือ /images/..."
          />
        </div>

        <div className="flex aspect-[16/4] w-full items-center justify-center overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
          {showPreviewImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewSrc}
              alt="ตัวอย่างรูปภาพหมวดหมู่"
              onError={() => setFailedSrc(previewSrc)}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageOff
              className="size-6 text-neutral-500"
              aria-hidden="true"
            />
          )}
        </div>
      </form>
    </Modal>
  );
}

export default CategoryForm;
