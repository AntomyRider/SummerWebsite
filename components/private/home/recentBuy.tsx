"use client";

import Image from "next/image";
import { ReceiptText } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Recent } from "@/components/ui/recent";
import type { RecentBuyDTO } from "@/lib/dashboard";
import { formatCurrencyTH, getDiscordAvatarUrl } from "@/lib/initial";

export type RecentBuyProps = {
  items: RecentBuyDTO[];
  loading?: boolean;
};

const ORDER_STATUS_META: Record<
  RecentBuyDTO["status"],
  { label: string; variant: BadgeVariant }
> = {
  COMPLETED: { label: "สำเร็จ", variant: "success" },
  PENDING: { label: "รอดำเนินการ", variant: "warning" },
  CANCELLED: { label: "ยกเลิก", variant: "neutral" },
  REFUNDED: { label: "คืนเงิน", variant: "danger" },
};

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function formatTimeTH(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return DATE_TIME_FORMATTER.format(d);
}

export function RecentBuy({ items, loading = false }: RecentBuyProps) {
  return (
    <Recent<RecentBuyDTO>
      title="คำสั่งซื้อล่าสุด"
      ariaLabel="รายการสั่งซื้อล่าสุด"
      items={items}
      maxItems={10}
      loading={loading}
      skeletonRows={5}
      href="/private/orders"
      linkLabel="ดูทั้งหมด"
      emptyIcon={ReceiptText}
      emptyTitle="ยังไม่มีคำสั่งซื้อ"
      emptyDescription="คำสั่งซื้อล่าสุดจะแสดงที่นี่"
      renderItem={(item) => {
        const statusMeta = ORDER_STATUS_META[item.status];

        return (
          <>
            <div className="flex min-w-0 items-center gap-2.5">
              <Image
                src={getDiscordAvatarUrl(item.user.discordId, item.user.avatar)}
                alt={item.user.username}
                width={32}
                height={32}
                className="size-8 shrink-0 rounded-full border border-neutral-800 bg-neutral-900 object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-neutral-100">
                  {item.productSummary}
                </p>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-500">
                  <span className="font-mono text-neutral-400">
                    {item.shortId}
                  </span>
                  <span className="truncate">{item.user.username}</span>
                  <span className="shrink-0 tabular-nums">
                    x{item.totalQuantity}
                  </span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums">
                    {formatTimeTH(item.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <span className="min-w-20 text-right text-xs font-semibold tabular-nums text-neutral-100">
                {formatCurrencyTH(item.totalPrice)}
              </span>
            </div>
          </>
        );
      }}
    />
  );
}

export default RecentBuy;
