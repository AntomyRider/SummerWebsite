"use client";

import { useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { DiscordIcon } from "@/components/ui/discordIcon";
import type { FilterOption } from "@/components/ui/filter";
import { DataTable, type TableColumn } from "@/components/ui/table";
import { Tooltip } from "@/components/ui/toolTips";
import { formatCurrencyTH, formatDateTH, useTableQuery } from "@/lib/initial";
import {
  usePaymentStore,
  type MyPaymentDTO,
  type PaymentStatus,
} from "@/stores/paymentStore";

const METHOD_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "TRUEMONEY", label: "TrueMoney" },
  { value: "BANKING", label: "ธนาคาร" },
];

const STATUS_META: Record<
  PaymentStatus,
  { label: string; variant: BadgeVariant }
> = {
  SUCCESS: { label: "สำเร็จ", variant: "success" },
  PENDING: { label: "รอดำเนินการ", variant: "warning" },
  REJECTED: { label: "ไม่สำเร็จ", variant: "danger" },
};

export function HistoryPaymentsTable() {
  const { myPayments, loadingPayments, paymentsError, fetchMyPayments } =
    usePaymentStore();
  const query = useTableQuery();

  useEffect(() => {
    void fetchMyPayments();
  }, [fetchMyPayments]);

  const filteredPayments = useMemo(() => {
    const keyword = query.debouncedSearch.trim().toLowerCase();
    return myPayments.filter((item) => {
      if (query.status !== "all" && item.method !== query.status) {
        return false;
      }
      if (!keyword) return true;
      const hay = [
        item.id,
        item.note ?? "",
        item.truemoney?.senderName ?? "",
        item.truemoney?.voucherCode ?? "",
        item.bank?.senderName ?? "",
        item.bank?.senderBank ?? "",
        item.bank?.transRef ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(keyword);
    });
  }, [myPayments, query.debouncedSearch, query.status]);

  const columns = useMemo<TableColumn<MyPaymentDTO>[]>(
    () => [
      {
        key: "method",
        header: "ช่องทาง",
        cell: (row) => (
          <div className="flex items-center gap-2.5">
            <Image
              src={
                row.method === "TRUEMONEY" ? "/truemoney.png" : "/bank.png"
              }
              alt={row.method === "TRUEMONEY" ? "TrueMoney" : "ธนาคาร"}
              width={24}
              height={24}
              className="size-6 shrink-0 object-contain"
            />
            <span className="font-medium text-neutral-100">
              {row.method === "TRUEMONEY"
                ? "TrueMoney Wallet"
                : "ธนาคาร & พร้อมเพย์"}
            </span>
          </div>
        ),
      },
      {
        key: "detail",
        header: "รายละเอียด",
        cell: (row) => {
          const sender =
            row.truemoney?.senderName ?? row.bank?.senderName ?? null;
          const fullRef =
            row.truemoney?.voucherCode ?? row.bank?.transRef ?? null;
          const ref = row.truemoney?.voucherCode
            ? `${row.truemoney.voucherCode.slice(0, 8)}...`
            : (row.bank?.transRef ?? null);
          return (
            <div className="min-w-0 max-w-64">
              <p className="truncate text-neutral-200">
                {sender ? `ผู้ส่ง: ${sender}` : (row.note ?? "-")}
              </p>
              {ref && fullRef && (
                <Tooltip
                  content={fullRef}
                  focusable
                  contentClassName="max-w-xs break-all font-mono"
                >
                  <p className="max-w-full truncate font-mono text-xs text-neutral-500">
                    {ref}
                  </p>
                </Tooltip>
              )}
            </div>
          );
        },
      },
      {
        key: "amount",
        header: "จำนวนเงิน",
        cell: (row) => (
          <span className="font-medium tabular-nums text-emerald-400">
            +{formatCurrencyTH(row.amount)}
          </span>
        ),
      },
      {
        key: "status",
        header: "สถานะ",
        cell: (row) => {
          const meta = STATUS_META[row.status];
          return <Badge variant={meta.variant}>{meta.label}</Badge>;
        },
      },
      {
        key: "createdAt",
        header: "วันที่เติม",
        cell: (row) => (
          <span className="tabular-nums text-neutral-400">
            {formatDateTH(row.createdAt)}
          </span>
        ),
      },
    ],
    []
  );

  if (paymentsError === "Unauthorized") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-neutral-800 bg-neutral-950 px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-400">
          <Wallet className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-neutral-100">
            กรุณาเข้าสู่ระบบก่อนดูประวัติการเติมเงิน
          </h2>
          <p className="text-xs text-neutral-400">
            เข้าสู่ระบบด้วย Discord เพื่อตรวจสอบประวัติการเติมเงินทั้งหมดของคุณ
          </p>
        </div>
        <Link
          href="/api/v1/public/auth/discord"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#5865F2] px-4 py-1.5 text-xs text-white transition-colors hover:bg-[#4752C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
        >
          <DiscordIcon className="size-3.5" />
          <span>ลงชื่อเข้าใช้งาน</span>
        </Link>
      </div>
    );
  }

  return (
    <DataTable<MyPaymentDTO>
      ariaLabel="ตารางประวัติการเติมเงิน"
      mobileView="compact"
      data={filteredPayments}
      columns={columns}
      loading={loadingPayments}
      error={paymentsError}
      emptyMessage="ยังไม่มีประวัติการเติมเงิน"
      autoPageSize={false}
      pageSize={10}
      searchValue={query.search}
      onSearchChange={query.setSearch}
      searchPlaceholder="ค้นหาผู้ส่ง, รหัสซอง, อ้างอิง..."
      filterOptions={METHOD_FILTER_OPTIONS}
      filterValue={query.status}
      onFilterChange={query.setStatus}
      filterLabel="ช่องทาง"
      onRefresh={() => void fetchMyPayments()}
    />
  );
}

export default HistoryPaymentsTable;
