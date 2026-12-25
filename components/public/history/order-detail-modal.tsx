"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatCurrencyTH, formatDateTH } from "@/lib/initial";
import type { OrderDTO, OrderStatus } from "@/lib/order";
import { toast } from "@/stores/toastStore";

const STATUS_META: Record<
  OrderStatus,
  { label: string; variant: BadgeVariant }
> = {
  COMPLETED: { label: "สำเร็จ", variant: "success" },
  PENDING: { label: "รอดำเนินการ", variant: "warning" },
  CANCELLED: { label: "ยกเลิก", variant: "neutral" },
  REFUNDED: { label: "คืนเงิน", variant: "danger" },
};

export type OrderHistoryDetailModalProps = {
  open: boolean;
  order: OrderDTO | null;
  onClose: () => void;
};

export function OrderHistoryDetailModal({
  open,
  order,
  onClose,
}: OrderHistoryDetailModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (itemId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(itemId);
      toast.info("คัดลอกแล้ว", "คัดลอกข้อมูลสินค้าเรียบร้อย");
      setTimeout(() => {
        setCopiedId((prev) => (prev === itemId ? null : prev));
      }, 1500);
    } catch {
      toast.error("คัดลอกไม่สำเร็จ", "กรุณาคัดลอกข้อมูลด้วยตนเอง");
    }
  };

  const statusMeta = order ? STATUS_META[order.status] : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={order ? `รายละเอียดคำสั่งซื้อ ${order.shortId}` : "รายละเอียดคำสั่งซื้อ"}
      size="lg"
      footer={
        <Button variant="outline" size="md" onClick={onClose}>
          ปิด
        </Button>
      }
    >
      {order && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-3 text-xs">
            <div className="space-y-1">
              <p className="text-neutral-400">
                วันที่สั่งซื้อ:{" "}
                <span className="tabular-nums text-neutral-200">
                  {formatDateTH(order.createdAt)}
                </span>
              </p>
              <p className="text-neutral-400">
                ยอดรวม:{" "}
                <span className="font-semibold tabular-nums text-orange-400">
                  {formatCurrencyTH(order.totalPrice)}
                </span>
              </p>
            </div>
            {statusMeta && (
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            )}
          </div>

          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="space-y-2 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-3 text-xs"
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
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-neutral-400">ข้อมูลสินค้าที่ได้รับ</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void handleCopy(item.id, item.deliveredData ?? "")
                        }
                      >
                        {copiedId === item.id ? (
                          <Check
                            className="size-3.5 text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="size-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copiedId === item.id ? "คัดลอกแล้ว" : "คัดลอก"}
                        </span>
                      </Button>
                    </div>
                    <pre className="max-h-48 overflow-auto rounded-xl border border-neutral-800 bg-neutral-950 p-2.5 font-mono text-xs text-neutral-200">
                      {item.deliveredData}
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default OrderHistoryDetailModal;
