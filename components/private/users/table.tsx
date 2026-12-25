"use client";

import { useCallback, useEffect, useMemo } from "react";
import Image from "next/image";
import { PencilRuler } from "lucide-react";
import { UserForm } from "@/components/private/users/form";
import { Badge } from "@/components/ui/badge";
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
  getDiscordAvatarUrl,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import type { AdminUserDTO, UserRole } from "@/lib/user";
import { useUserStore } from "@/stores/userStore";

const ROLE_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "USER", label: "USER" },
  { value: "ADMIN", label: "ADMIN" },
];

export function UsersTable() {
  const { users, loading, mutating, error, fetchUsers, clearError } =
    useUserStore();

  const query = useTableQuery();
  const editModal = useModalState<AdminUserDTO>();

  const reload = useCallback(() => {
    const role =
      query.status === "USER" || query.status === "ADMIN"
        ? (query.status as UserRole)
        : undefined;
    return fetchUsers({
      search: query.debouncedSearch || undefined,
      role,
    });
  }, [fetchUsers, query.debouncedSearch, query.status]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const columns = useMemo<TableColumn<AdminUserDTO>[]>(
    () => [
      {
        key: "username",
        header: "ผู้ใช้งาน",
        cell: (row) => (
          <div className="flex items-center gap-3">
            <Image
              src={getDiscordAvatarUrl(row.discordId, row.avatar)}
              alt={row.username}
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-full border border-neutral-800 bg-neutral-900 object-cover"
            />
            <span className="font-medium text-neutral-100">{row.username}</span>
          </div>
        ),
      },
      {
        key: "discordId",
        header: "Discord ID",
        cell: (row) => (
          <Tooltip content={row.email ? `${row.username} (${row.email})` : row.discordId}>
            <span className="font-mono text-xs tabular-nums text-neutral-400">
              {row.discordId}
            </span>
          </Tooltip>
        ),
      },
      {
        key: "balance",
        header: "ยอดเงิน",
        cell: (row) => (
          <span className="tabular-nums text-neutral-200">
            {formatCurrencyTH(row.balance)}
          </span>
        ),
      },
      {
        key: "orderCount",
        header: "คำสั่งซื้อ",
        cell: (row) => (
          <span className="tabular-nums text-neutral-300">
            x{row.orderCount}
          </span>
        ),
      },
      {
        key: "role",
        header: "สิทธิ์",
        cell: (row) =>
          row.role === "ADMIN" ? (
            <Badge variant="orange">ADMIN</Badge>
          ) : (
            <Badge variant="neutral" className="text-neutral-300">
              USER
            </Badge>
          ),
      },
      {
        key: "createdAt",
        header: "สมัครเมื่อ",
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
    (row: AdminUserDTO): TableAction[] => [
      {
        key: "edit",
        label: "แก้ไข",
        icon: PencilRuler,
        onClick: () => {
          clearError();
          editModal.openModal(row);
        },
      },
    ],
    [clearError, editModal]
  );

  return (
    <>
      <DataTable<AdminUserDTO>
        ariaLabel="ตารางผู้ใช้งาน"
        mobileView="compact"
        data={users}
        columns={columns}
        loading={loading}
        refreshing={mutating}
        error={error}
        emptyMessage="ยังไม่มีผู้ใช้งาน"
        estimatedRowHeight={53}
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหาชื่อ, Email, Discord ID..."
        filterOptions={ROLE_FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="สิทธิ์"
        onRefresh={() => void reload()}
        actions={getRowActions}
      />

      <UserForm
        key={`user-form-${editModal.key}`}
        open={editModal.open}
        user={editModal.data}
        onClose={editModal.closeModal}
        onSuccess={() => void reload()}
      />
    </>
  );
}

export default UsersTable;
