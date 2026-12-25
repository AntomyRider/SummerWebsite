"use client";

import { useCallback, useEffect, useMemo } from "react";
import Image from "next/image";
import { Eye, Trash2 } from "lucide-react";
import { OrderDetailModal } from "@/components/private/orders/detail";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import type { FilterOption } from "@/components/ui/filter";
import { ConfirmModal } from "@/components/ui/modal";
import {
  DataTable,
  type TableAction,
  type TableColumn,
} from "@/components/ui/table";
import { Tooltip } from "@/components/ui/toolTips";
import {
  formatCurrencyTH,
  formatDateTH,
  getDiscordAvatarUrl,
  getErrorMessage,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import {
  isOrderStatus,
  type AdminOrderDTO,
  type OrderStatus,
} from "@/lib/order";
import { useOrderStore } from "@/stores/orderStore";
import { toast } from "@/stores/toastStore";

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

export function OrdersTable() {
  const {
    adminOrders,
    loading,
    mutating,
    error,
    fetchAdminOrders,
    deleteOrder,
    clearError,
  } = useOrderStore();

  const query = useTableQuery();
  const detailModal = useModalState<AdminOrderDTO>();
  const deleteModal = useModalState<AdminOrderDTO>();

  const reload = useCallback(() => {
    const status = isOrderStatus(query.status) ? query.status : undefined;
    return fetchAdminOrders({
      search: query.debouncedSearch || undefined,
      status,
    });
  }, [fetchAdminOrders, query.debouncedSearch, query.status]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleConfirmDelete = async () => {
    if (!deleteModal.data) return;
    deleteModal.setError(null);
    try {
      const targetId = deleteModal.data.shortId;
      await deleteOrder(deleteModal.data.id);
      toast.success("ลบคำสั่งซื้อสำเร็จ", targetId);
      deleteModal.closeModal();
    } catch (err) {
      const msg = getErrorMessage(err, "ลบคำสั่งซื้อไม่สำเร็จ");
      deleteModal.setError(msg);
      toast.error("ลบคำสั่งซื้อไม่สำเร็จ", msg);
    }
  };

  const columns = useMemo<TableColumn<AdminOrderDTO>[]>(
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
        key: "user",
        header: "ผู้ซื้อ",
        cell: (row) => (
          <div className="flex items-center gap-2.5">
            <Image
              src={getDiscordAvatarUrl(row.user.discordId, row.user.avatar)}
              alt={row.user.username}
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-full border border-neutral-800 bg-neutral-900 object-cover"
            />
            <span className="truncate font-medium text-neutral-200">
              {row.user.username}
            </span>
          </div>
        ),
      },
      {
        key: "items",
        header: "จำนวน",
        cell: (row) => {
          const totalQty = row.items.reduce((sum, i) => sum + i.quantity, 0);
          return <span className="tabular-nums text-neutral-300">x{totalQty}</span>;
        },
      },
      {
        key: "totalPrice",
        header: "ยอดรวม",
        cell: (row) => (
          <span className="tabular-nums text-neutral-100">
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
    (row: AdminOrderDTO): TableAction[] => [
      {
        key: "detail",
        label: "รายละเอียด",
        icon: Eye,
        onClick: () => {
          clearError();
          detailModal.openModal(row);
        },
      },
      {
        key: "delete",
        label: "ลบ",
        icon: Trash2,
        variant: "danger",
        disabled: mutating,
        onClick: () => {
          clearError();
          deleteModal.openModal(row);
        },
      },
    ],
    [clearError, deleteModal, detailModal, mutating]
  );

  return (
    <>
      <DataTable<AdminOrderDTO>
        ariaLabel="ตารางคำสั่งซื้อ"
        mobileView="compact"
        data={adminOrders}
        columns={columns}
        loading={loading}
        refreshing={mutating}
        error={error}
        emptyMessage="ยังไม่มีคำสั่งซื้อ"
        estimatedRowHeight={53}
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหาชื่อผู้ซื้อ, สินค้า, UUID..."
        filterOptions={STATUS_FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="สถานะ"
        onRefresh={() => void reload()}
        actions={getRowActions}
      />

      <OrderDetailModal
        key={`order-detail-${detailModal.key}`}
        open={detailModal.open}
        order={detailModal.data}
        onClose={detailModal.closeModal}
        onSuccess={() => void reload()}
      />

      <ConfirmModal
        open={deleteModal.open}
        onClose={deleteModal.closeModal}
        onConfirm={handleConfirmDelete}
        title="ยืนยันการลบคำสั่งซื้อ"
        description={
          <>
            ต้องการลบคำสั่งซื้อ{" "}
            <span className="font-mono font-medium text-neutral-100">
              {deleteModal.data?.shortId}
            </span>{" "}
            ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
          </>
        }
        confirmLabel="ลบคำสั่งซื้อ"
        variant="danger"
        loading={mutating}
        error={deleteModal.error}
      />
    </>
  );
}

export default OrdersTable;
