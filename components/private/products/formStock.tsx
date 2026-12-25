"use client";

import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { TextArea } from "@/components/ui/textArea";
import { useFormState } from "@/lib/initial";
import { countStockLines, type PrivateProductDTO } from "@/lib/product";
import { useProductStore } from "@/stores/productStore";
import { toast } from "@/stores/toastStore";

type StockFormState = {
  stock: string;
};

export type ProductStockFormProps = {
  open: boolean;
  product?: PrivateProductDTO | null;
  onClose: () => void;
  onSuccess?: () => void;
};

export function ProductStockForm({
  open,
  product = null,
  onClose,
  onSuccess,
}: ProductStockFormProps) {
  const formId = useId();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { mutating, updateProduct } = useProductStore();

  const { values, error, setError, handleChange, handleSubmit } =
    useFormState<StockFormState>({
      stock: product?.stock ?? "",
    });

  const stockCount = countStockLines(values.stock);

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (current) => {
    if (!product) return;

    const normalized = current.stock
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join("\n");

    await updateProduct(product.id, {
      stock: normalized || null,
    });
    toast.success(
      "อัปเดตสต๊อคสำเร็จ",
      `${product.name} (${countStockLines(normalized)} ชิ้น)`
    );
    onClose();
    onSuccess?.();
  }, "บันทึกสต๊อคไม่สำเร็จ");

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={product ? `จัดการสต๊อค: ${product.name}` : "จัดการสต๊อค"}
      size="xl"
      bodyClassName="flex min-h-[22rem] flex-col"
      preventClose={mutating}
      initialFocusRef={textareaRef}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-xs tabular-nums text-neutral-400">
            ทั้งหมด {stockCount} ชิ้น
          </span>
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
              บันทึกสต๊อค
            </Button>
          </div>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={onSubmit}
        className="flex flex-1 flex-col gap-2"
      >
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </p>
        )}

        <Label htmlFor="product-stock-input">รายการสต๊อค (1 บรรทัด = 1 ชิ้น)</Label>
        <TextArea
          ref={textareaRef}
          id="product-stock-input"
          wrapperClassName="flex min-h-0 flex-1 flex-col"
          value={values.stock}
          onChange={handleChange("stock")}
          placeholder={"KEY-XXXX-0001\nKEY-XXXX-0002"}
          className="min-h-56 flex-1 resize-none font-mono leading-relaxed"
        />
      </form>
    </Modal>
  );
}

export default ProductStockForm;
