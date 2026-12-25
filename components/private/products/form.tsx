"use client";

import { useId, useMemo, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textArea";
import { Toggle } from "@/components/ui/toggle";
import { useFormState } from "@/lib/initial";
import type { PrivateProductDTO } from "@/lib/product";
import { useCategoryStore } from "@/stores/categoryStore";
import { useProductStore } from "@/stores/productStore";
import { toast } from "@/stores/toastStore";

type ProductFormState = {
  name: string;
  description: string;
  image: string;
  price: string;
  categoryId: string;
  isActive: boolean;
};

export type ProductFormProps = {
  open: boolean;
  product?: PrivateProductDTO | null;
  onClose: () => void;
  onSuccess?: () => void;
};

export function ProductForm({
  open,
  product = null,
  onClose,
  onSuccess,
}: ProductFormProps) {
  const formId = useId();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const { mutating, createProduct, updateProduct } = useProductStore();
  const { categories } = useCategoryStore();

  const {
    values,
    error,
    setError,
    handleChange,
    handleValue,
    handleSubmit,
  } = useFormState<ProductFormState>({
    name: product?.name ?? "",
    description: product?.description ?? "",
    image: product?.image ?? "",
    price: product?.price ?? "",
    categoryId: product?.categoryId ?? "",
    isActive: product?.isActive ?? true,
  });

  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const previewSrc = values.image.trim();
  const showPreviewImage = Boolean(previewSrc) && failedSrc !== previewSrc;

  const categoryOptions = useMemo<SelectOption[]>(
    () =>
      categories.map((cat) => ({
        value: cat.id,
        label: cat.isActive ? cat.name : `${cat.name} (ปิดใช้งาน)`,
      })),
    [categories]
  );

  const handleClose = () => {
    setError(null);
    setFailedSrc(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (current) => {
    const trimmedName = current.name.trim();
    if (!trimmedName) {
      throw new Error("กรุณากรอกชื่อสินค้า");
    }

    const trimmedPrice = current.price.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(trimmedPrice)) {
      throw new Error("ราคาต้องเป็นตัวเลขไม่ติดลบ (ทศนิยมไม่เกิน 2 ตำแหน่ง)");
    }

    if (!current.categoryId) {
      throw new Error("กรุณาเลือกหมวดหมู่สินค้า");
    }

    const payload = {
      name: trimmedName,
      description: current.description.trim() || null,
      image: current.image.trim() || null,
      price: trimmedPrice,
      categoryId: current.categoryId,
      isActive: current.isActive,
    };

    if (product) {
      await updateProduct(product.id, payload);
      toast.success("แก้ไขสินค้าสำเร็จ", trimmedName);
    } else {
      await createProduct(payload);
      toast.success("สร้างสินค้าสำเร็จ", trimmedName);
    }
    onClose();
    onSuccess?.();
  }, "บันทึกสินค้าไม่สำเร็จ");

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={product ? "แก้ไขสินค้า" : "สร้างสินค้าใหม่"}
      size="xl"
      bodyClassName="flex min-h-[22rem] flex-col"
      preventClose={mutating}
      initialFocusRef={nameInputRef}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-300">เปิดใช้งาน</span>
            <Toggle
              checked={values.isActive}
              onCheckedChange={handleValue("isActive")}
              ariaLabel="เปิดใช้งานสินค้า"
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
              {product ? "บันทึกการแก้ไข" : "สร้างสินค้า"}
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-1 flex-col space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </p>
        )}

        <div className="grid flex-1 grid-cols-1 gap-5 sm:grid-cols-[12rem_1fr]">
          {/* Left column: preview image + input image */}
          <div className="space-y-3">
            <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
              {showPreviewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewSrc}
                  alt="ตัวอย่างรูปภาพสินค้า"
                  onError={() => setFailedSrc(previewSrc)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageOff
                  className="size-7 text-neutral-500"
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-image">ลิงก์รูปภาพ</Label>
              <Input
                id="product-image"
                type="text"
                value={values.image}
                onChange={handleChange("image")}
                placeholder="https://... หรือ /images/..."
              />
            </div>
          </div>

          {/* Right column: name, description, categoryId + price */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="product-name" required>
                ชื่อสินค้า
              </Label>
              <Input
                ref={nameInputRef}
                id="product-name"
                type="text"
                required
                maxLength={120}
                value={values.name}
                onChange={handleChange("name")}
                placeholder="เช่น Blox Fruits Script VIP"
              />
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-1.5">
              <Label htmlFor="product-description">รายละเอียด</Label>
              <TextArea
                id="product-description"
                wrapperClassName="flex min-h-0 flex-1 flex-col"
                maxLength={2000}
                value={values.description}
                onChange={handleChange("description")}
                placeholder="รายละเอียดสินค้า (ไม่บังคับ)"
                className="min-h-24 flex-1 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="product-category" required>
                  หมวดหมู่
                </Label>
                <Select
                  id="product-category"
                  ariaLabel="เลือกหมวดหมู่"
                  options={categoryOptions}
                  value={values.categoryId}
                  onChange={handleValue("categoryId")}
                  placeholder="เลือกหมวดหมู่..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="product-price" required>
                  ราคา (บาท)
                </Label>
                <Input
                  id="product-price"
                  type="text"
                  inputMode="decimal"
                  required
                  value={values.price}
                  onChange={handleChange("price")}
                  placeholder="199.00"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default ProductForm;
