"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import {
  formatCurrencyTH,
  formatDateTH,
  getDiscordAvatarUrl,
  getErrorMessage,
} from "@/lib/initial";
import type { AdminOrderDTO, OrderStatus } from "@/lib/order";
import { useOrderStore } from "@/stores/orderStore";
import { toast } from "@/stores/toastStore";

export type OrderDetailModalProps = {
  open: boolean;
  order?: AdminOrderDTO | null;
  onClose: () => void;
  onSuccess?: () => void;
};

const STATUS_OPTIONS: SelectOption[] = [
  { value: "PENDING", label: "รอดำเนินการ (PENDING)" },
  { value: "COMPLETED", label: "สำเร็จ (COMPLETED)" },
  { value: "CANCELLED", label: "ยกเลิก (CANCELLED)" },
  { value: "REFUNDED", label: "คืนเงิน (REFUNDED)" },
];

export function OrderDetailModal({
  open,
  order = null,
  onClose,
  onSuccess,
}: OrderDetailModalProps) {
  const { mutating, updateOrderStatus } = useOrderStore();
  const [status, setStatus] = useState<OrderStatus>(
    order?.status ?? "COMPLETED"
  );
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleSaveStatus = async () => {
    if (!order) return;
    setError(null);
    try {
      await updateOrderStatus(order.id, status);
      toast.success("อัปเดตสถานะสำเร็จ", `${order.shortId} → ${status}`);
      onClose();
      onSuccess?.();
    } catch (err) {
      const msg = getErrorMessage(err, "อัปเดตสถานะไม่สำเร็จ");
      setError(msg);
      toast.error("อัปเดตสถานะไม่สำเร็จ", msg);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={order ? `รายละเอียดคำสั่งซื้อ ${order.shortId}` : "รายละเอียดคำสั่งซื้อ"}
      size="xl"
      preventClose={mutating}
      footer={
        <>
          <Button
            variant="outline"
            size="md"
            disabled={mutating}
            onClick={handleClose}
          >
            ปิด
          </Button>
          {order && status !== order.status && (
            <Button
              variant="primary"
              size="sm"
              loading={mutating}
              onClick={() => void handleSaveStatus()}
            >
              บันทึกสถานะ
            </Button>
          )}
        </>
      }
    >
      {order && (
        <div className="space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </p>
          )}

          {/* Customer & Order Meta */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-3">
              <Image
                src={getDiscordAvatarUrl(order.user.discordId, order.user.avatar)}
                alt={order.user.username}
                width={36}
                height={36}
                className="size-9 shrink-0 rounded-full border border-neutral-800 object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-neutral-100">
                  {order.user.username}
                </p>
                <p className="truncate text-xs text-neutral-500">
                  {formatDateTH(order.createdAt)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-neutral-800 bg-neutral-900/50 p-3">
              <Label htmlFor="order-status-select">สถานะคำสั่งซื้อ</Label>
              <Select
                id="order-status-select"
                ariaLabel="สถานะคำสั่งซื้อ"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(val) => setStatus(val as OrderStatus)}
              />
            </div>
          </div>

          {/* Items list */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span>รายการสินค้า ({order.items.length})</span>
              <span className="font-medium tabular-nums text-neutral-100">
                รวม {formatCurrencyTH(order.totalPrice)}
              </span>
            </div>

            <div className="space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-neutral-100">
                      {item.productName}
                    </span>
                    <span className="tabular-nums text-neutral-300">
                      {formatCurrencyTH(item.unitPrice)} × {item.quantity}
                    </span>
                  </div>

                  {item.deliveredData && (
                    <pre className="max-h-32 overflow-auto rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 font-mono text-xs text-neutral-300">
                      {item.deliveredData}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default OrderDetailModal;
