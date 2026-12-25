"use client";

import { useCallback, useEffect, useMemo } from "react";
import { Ban, Copy, Link2, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { AssignScriptModal } from "@/components/private/key-generator/assignScriptModal";
import { LicenseKeyForm } from "@/components/private/keys/form";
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
  formatDateTH,
  getErrorMessage,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import type {
  KeyType,
  LicenseKeyStatus,
  LicenseKeyWithBatchDTO,
} from "@/lib/keyGen";
import { useKeyStore } from "@/stores/keyStore";
import { toast } from "@/stores/toastStore";

const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "UNUSED", label: "ยังไม่ใช้" },
  { value: "ACTIVE", label: "กำลังใช้งาน" },
  { value: "EXPIRED", label: "หมดอายุ" },
  { value: "BANNED", label: "ถูกแบน" },
];

const STATUS_META: Record<
  LicenseKeyStatus,
  { label: string; variant: BadgeVariant }
> = {
  UNUSED: { label: "ยังไม่ใช้", variant: "info" },
  ACTIVE: { label: "กำลังใช้งาน", variant: "success" },
  EXPIRED: { label: "หมดอายุ", variant: "neutral" },
  BANNED: { label: "ถูกแบน", variant: "danger" },
};

export type LicenseKeysTableProps = {
  type: KeyType;
  ariaLabel?: string;
  emptyMessage?: string;
};

export function LicenseKeysTable({
  type,
  ariaLabel = type === "PROGRAM" ? "ตารางคีย์โปรแกรม" : "ตารางคีย์สคริปต์",
  emptyMessage = type === "PROGRAM" ? "ยังไม่มีคีย์โปรแกรม" : "ยังไม่มีคีย์สคริปต์",
}: LicenseKeysTableProps) {
  const {
    licenseKeys,
    loading,
    mutating,
    error,
    fetchLicenseKeys,
    updateLicenseKey,
    deleteLicenseKey,
    clearError,
  } = useKeyStore();

  const query = useTableQuery();
  const addModal = useModalState();
  const assignModal = useModalState<LicenseKeyWithBatchDTO>();
  const deleteModal = useModalState<LicenseKeyWithBatchDTO>();

  const reload = useCallback(() => {
    const status =
      query.status === "UNUSED" ||
      query.status === "ACTIVE" ||
      query.status === "EXPIRED" ||
      query.status === "BANNED"
        ? (query.status as LicenseKeyStatus)
        : undefined;
    return fetchLicenseKeys({
      type,
      search: query.debouncedSearch || undefined,
      status,
    });
  }, [fetchLicenseKeys, query.debouncedSearch, query.status, type]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleCopyKey = useCallback(async (row: LicenseKeyWithBatchDTO) => {
    try {
      await navigator.clipboard.writeText(row.key);
      toast.info("คัดลอกคีย์แล้ว", row.key);
    } catch {
      toast.error("คัดลอกไม่สำเร็จ", "กรุณาคัดลอกคีย์ด้วยตนเอง");
    }
  }, []);

  const handleResetHwid = useCallback(
    async (row: LicenseKeyWithBatchDTO) => {
      try {
        await updateLicenseKey(row.id, { hwid: null });
        toast.success("รีเซ็ต HWID สำเร็จ", row.key);
      } catch (err) {
        toast.error(
          "รีเซ็ต HWID ไม่สำเร็จ",
          getErrorMessage(err, "กรุณาลองใหม่อีกครั้ง")
        );
      }
    },
    [updateLicenseKey]
  );

  const handleToggleBan = useCallback(
    async (row: LicenseKeyWithBatchDTO) => {
      const nextStatus: LicenseKeyStatus =
        row.status === "BANNED"
          ? row.redeemedAt
            ? "ACTIVE"
            : "UNUSED"
          : "BANNED";
      try {
        await updateLicenseKey(row.id, { status: nextStatus });
        toast.success(
          nextStatus === "BANNED" ? "แบนคีย์สำเร็จ" : "ปลดแบนคีย์สำเร็จ",
          row.key
        );
        if (query.status !== "all" && query.status !== nextStatus) {
          void reload();
        }
      } catch (err) {
        toast.error(
          nextStatus === "BANNED" ? "แบนคีย์ไม่สำเร็จ" : "ปลดแบนคีย์ไม่สำเร็จ",
          getErrorMessage(err, "กรุณาลองใหม่อีกครั้ง")
        );
      }
    },
    [query.status, reload, updateLicenseKey]
  );

  const handleConfirmDelete = async () => {
    if (!deleteModal.data) return;
    deleteModal.setError(null);
    try {
      const targetKey = deleteModal.data.key;
      await deleteLicenseKey(deleteModal.data.id);
      toast.success("ลบคีย์สำเร็จ", targetKey);
      deleteModal.closeModal();
    } catch (err) {
      const msg = getErrorMessage(err, "ลบคีย์ไม่สำเร็จ");
      deleteModal.setError(msg);
      toast.error("ลบคีย์ไม่สำเร็จ", msg);
    }
  };

  const columns = useMemo<TableColumn<LicenseKeyWithBatchDTO>[]>(
    () => [
      {
        key: "key",
        header: "คีย์",
        cell: (row) => (
          <span className="font-mono text-xs font-medium text-neutral-100">
            {row.key}
          </span>
        ),
      },
      {
        key: "batch",
        header: "ชื่อรหัส",
        cell: (row) => (
          <span className="text-neutral-300">{row.batch.name}</span>
        ),
      },
      ...(type === "SCRIPT"
        ? [
            {
              key: "script",
              header: "สคริปต์ / เกม",
              cell: (row: LicenseKeyWithBatchDTO) =>
                row.batch.script ? (
                  <span className="truncate text-xs text-neutral-200">
                    {row.batch.script.name}
                  </span>
                ) : (
                  <Badge variant="warning">ยังไม่ผูกเกม</Badge>
                ),
            },
          ]
        : []),
      {
        key: "durationDays",
        header: "อายุ",
        cell: (row) => (
          <span className="tabular-nums text-neutral-300">
            {row.durationDays} วัน
          </span>
        ),
      },
      {
        key: "hwid",
        header: "HWID",
        cell: (row) =>
          row.hwid ? (
            <Tooltip
              content={row.hwid}
              focusable
              contentClassName="max-w-xs break-all font-mono"
            >
              <span className="block max-w-36 truncate font-mono text-xs text-neutral-400">
                {row.hwid}
              </span>
            </Tooltip>
          ) : (
            <span className="font-mono text-xs text-neutral-600">-</span>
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
        key: "expiresAt",
        header: "หมดอายุ",
        cell: (row) => (
          <span className="tabular-nums text-neutral-400">
            {row.expiresAt ? formatDateTH(row.expiresAt) : "ยังไม่เริ่มนับ"}
          </span>
        ),
      },
    ],
    [type]
  );

  const getRowActions = useCallback(
    (row: LicenseKeyWithBatchDTO): TableAction[] => [
      {
        key: "copy",
        label: "คัดลอกคีย์",
        icon: Copy,
        onClick: () => void handleCopyKey(row),
      },
      ...(type === "SCRIPT"
        ? [
            {
              key: "assign-script",
              label: row.batch.script ? "เปลี่ยนสคริปต์ (ทั้งชุด)" : "ผูกสคริปต์ (ทั้งชุด)",
              icon: Link2,
              disabled: mutating,
              onClick: () => {
                clearError();
                assignModal.openModal(row);
              },
            },
          ]
        : []),
      {
        key: "reset-hwid",
        label: "รีเซ็ต HWID",
        icon: RotateCcw,
        disabled: !row.hwid || mutating,
        onClick: () => void handleResetHwid(row),
      },
      {
        key: "ban",
        label: row.status === "BANNED" ? "ปลดแบน" : "แบนคีย์",
        icon: row.status === "BANNED" ? ShieldCheck : Ban,
        disabled: mutating,
        onClick: () => void handleToggleBan(row),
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
    [
      assignModal,
      clearError,
      deleteModal,
      handleCopyKey,
      handleResetHwid,
      handleToggleBan,
      mutating,
      type,
    ]
  );

  return (
    <>
      <DataTable<LicenseKeyWithBatchDTO>
        ariaLabel={ariaLabel}
        data={licenseKeys}
        columns={columns}
        loading={loading}
        refreshing={mutating}
        error={error}
        emptyMessage={emptyMessage}
        estimatedRowHeight={49}
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหาคีย์, HWID, ชื่อรหัส..."
        filterOptions={STATUS_FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="สถานะ"
        onRefresh={() => void reload()}
        onCreate={() => {
          clearError();
          addModal.openModal(null);
        }}
        createLabel={type === "PROGRAM" ? "เพิ่มคีย์โปรแกรม" : "เพิ่มคีย์สคริปต์"}
        actions={getRowActions}
      />

      <LicenseKeyForm
        key={`license-key-add-${type}-${addModal.key}`}
        open={addModal.open}
        type={type}
        onClose={addModal.closeModal}
      />

      <AssignScriptModal
        key={`license-key-assign-${assignModal.key}`}
        open={assignModal.open}
        batchId={assignModal.data?.batch.id ?? null}
        batchName={assignModal.data?.batch.name ?? ""}
        currentScriptId={assignModal.data?.batch.scriptId ?? null}
        onClose={assignModal.closeModal}
      />

      <ConfirmModal
        open={deleteModal.open}
        onClose={deleteModal.closeModal}
        onConfirm={handleConfirmDelete}
        title="ยืนยันการลบคีย์"
        description={
          <>
            ต้องการลบคีย์{" "}
            <span className="font-mono font-medium text-neutral-100">
              {deleteModal.data?.key}
            </span>{" "}
            ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
          </>
        }
        confirmLabel="ลบคีย์"
        variant="danger"
        loading={mutating}
        error={deleteModal.error}
      />
    </>
  );
}

export default LicenseKeysTable;
