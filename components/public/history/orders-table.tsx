"use client";

import { useCallback, useEffect, useMemo } from "react";
import Link from "next/link";
import { Eye, ReceiptText } from "lucide-react";
import { OrderHistoryDetailModal } from "@/components/public/history/order-detail-modal";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { DiscordIcon } from "@/components/ui/discordIcon";
import type { FilterOption } from "@/components/ui/filter";
import {
  DataTable,
  type TableAction,
  type TableColumn,
} from "@/components/ui/table";
import { Tooltip } from "@/components/ui/toolTips";
import {
  formatCurrencyTH,
  formatDateTH,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import type { OrderDTO, OrderStatus } from "@/lib/order";
import { useOrderStore } from "@/stores/orderStore";

const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "COMPLETED", label: "สำเร็จ" },
  { value: "PENDING", label: "รอดำเนินการ" },
  { value: "CANCELLED", label: "ยกเลิก" },
  { value: "REFUNDED", label: "คืนเงิน" },
];

const STATUS_META: Record<
  OrderStatus,
  { label: string; variant: BadgeVariant }
> = {
  COMPLETED: { label: "สำเร็จ", variant: "success" },
  PENDING: { label: "รอดำเนินการ", variant: "warning" },
  CANCELLED: { label: "ยกเลิก", variant: "neutral" },
  REFUNDED: { label: "คืนเงิน", variant: "danger" },
};

export function HistoryOrdersTable() {
  const { myOrders, loading, error, fetchMyOrders } = useOrderStore();
  const query = useTableQuery();
  const detailModal = useModalState<OrderDTO>();

  useEffect(() => {
    void fetchMyOrders();
  }, [fetchMyOrders]);

  const filteredOrders = useMemo(() => {
    const keyword = query.debouncedSearch.trim().toLowerCase();
    return myOrders.filter((order) => {
      if (query.status !== "all" && order.status !== query.status) {
        return false;
      }
      if (!keyword) return true;
      const inId =
        order.shortId.toLowerCase().includes(keyword) ||
        order.id.toLowerCase().includes(keyword);
      const inItems = order.items.some((item) =>
        item.productName.toLowerCase().includes(keyword)
      );
      return inId || inItems;
    });
  }, [myOrders, query.debouncedSearch, query.status]);

  const columns = useMemo<TableColumn<OrderDTO>[]>(
    () => [
      {
        key: "shortId",
        header: "รหัสออเดอร์",
        cell: (row) => (
          <Tooltip content={row.id} focusable contentClassName="max-w-xs break-all font-mono">
            <span className="font-mono text-xs font-medium text-neutral-100">
              {row.shortId}
            </span>
          </Tooltip>
        ),
      },
      {
        key: "items",
        header: "รายการสินค้า",
        cell: (row) => {
          const first = row.items[0]?.productName ?? "-";
          const extra = row.items.length > 1 ? ` +${row.items.length - 1}` : "";
          const totalQty = row.items.reduce((sum, i) => sum + i.quantity, 0);
          const summary = (
            <div className="flex min-w-0 items-center gap-2">
              <span className="max-w-56 truncate text-neutral-200">
                {first}
                {extra}
              </span>
              <span className="shrink-0 tabular-nums text-neutral-500">
                x{totalQty}
              </span>
            </div>
          );
          if (row.items.length <= 1) return summary;
          return (
            <Tooltip
              focusable
              contentClassName="max-w-xs"
              content={
                <ul className="space-y-0.5">
                  {row.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span className="truncate">{item.productName}</span>
                      <span className="shrink-0 tabular-nums text-neutral-400">
                        x{item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              }
            >
              {summary}
            </Tooltip>
          );
        },
      },
      {
        key: "totalPrice",
        header: "ยอดรวม",
        cell: (row) => (
          <span className="tabular-nums text-orange-400">
            {formatCurrencyTH(row.totalPrice)}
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
        header: "วันที่สั่งซื้อ",
        cell: (row) => (
          <span className="tabular-nums text-neutral-400">
            {formatDateTH(row.createdAt)}
          </span>
        ),
      },
    ],
    []
  );

  const getRowActions = useCallback(
    (row: OrderDTO): TableAction[] => [
      {
        key: "detail",
        label: "ดูรายละเอียด",
        icon: Eye,
        onClick: () => detailModal.openModal(row),
      },
    ],
    [detailModal]
  );

  if (error === "Unauthorized") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-neutral-800 bg-neutral-950 px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-400">
          <ReceiptText className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-neutral-100">
            กรุณาเข้าสู่ระบบก่อนดูประวัติการสั่งซื้อ
          </h2>
          <p className="text-xs text-neutral-400">
            เข้าสู่ระบบด้วย Discord เพื่อตรวจสอบคำสั่งซื้อและข้อมูลสินค้าที่ได้รับ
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
    <>
      <DataTable<OrderDTO>
        ariaLabel="ตารางประวัติการสั่งซื้อ"
        mobileView="compact"
        data={filteredOrders}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="ยังไม่มีประวัติการสั่งซื้อ"
        autoPageSize={false}
        pageSize={10}
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหารหัสออเดอร์, ชื่อสินค้า..."
        filterOptions={STATUS_FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="สถานะ"
        onRefresh={() => void fetchMyOrders()}
        actions={getRowActions}
      />

      <OrderHistoryDetailModal
        key={`history-order-${detailModal.key}`}
        open={detailModal.open}
        order={detailModal.data}
        onClose={detailModal.closeModal}
      />
    </>
  );
}

export default HistoryOrdersTable;
