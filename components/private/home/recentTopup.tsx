"use client";

import Image from "next/image";
import { Wallet } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Recent } from "@/components/ui/recent";
import { PAYMENT_METHOD_META, type RecentTopupDTO } from "@/lib/dashboard";
import { formatCurrencyTH, getDiscordAvatarUrl } from "@/lib/initial";

export type RecentTopupProps = {
  items: RecentTopupDTO[];
  loading?: boolean;
};

const TOPUP_STATUS_META: Record<
  RecentTopupDTO["status"],
  { label: string; variant: BadgeVariant }
> = {
  SUCCESS: { label: "สำเร็จ", variant: "success" },
  PENDING: { label: "รอตรวจสอบ", variant: "warning" },
  REJECTED: { label: "ไม่สำเร็จ", variant: "danger" },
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

export function RecentTopup({ items, loading = false }: RecentTopupProps) {
  return (
    <Recent<RecentTopupDTO>
      title="เติมเงินล่าสุด"
      ariaLabel="รายการเติมเงินล่าสุด"
      items={items}
      maxItems={10}
      loading={loading}
      skeletonRows={4}
      href="/private/topup"
      linkLabel="จัดการ"
      emptyIcon={Wallet}
      emptyTitle="ยังไม่มีรายการเติมเงิน"
      emptyDescription="รายการเติมเงินล่าสุดจะแสดงที่นี่"
      renderItem={(item) => {
        const statusMeta = TOPUP_STATUS_META[item.status];
        const methodMeta = PAYMENT_METHOD_META[item.method];
        const isTrueMoney = item.method === "TRUEMONEY";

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
                  {item.user.username}
                </p>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-500">
                  <span
                    className={
                      isTrueMoney ? "text-orange-400" : "text-emerald-400"
                    }
                  >
                    {methodMeta.short}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {formatTimeTH(item.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <span className="min-w-20 text-right text-xs font-semibold tabular-nums text-emerald-400">
                +{formatCurrencyTH(item.amount)}
              </span>
            </div>
          </>
        );
      }}
    />
  );
}

export default RecentTopup;
