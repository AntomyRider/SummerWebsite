"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Eye, Link2, Trash2 } from "lucide-react";
import { AssignScriptModal } from "@/components/private/key-generator/assignScriptModal";
import { KeyGeneratorForm } from "@/components/private/key-generator/form";
import { ViewKeysModal } from "@/components/private/key-generator/viewModal";
import { Badge } from "@/components/ui/badge";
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
  getDiscordAvatarUrl,
  getErrorMessage,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import type { KeyBatchDTO, KeyBatchDetailDTO, KeyType } from "@/lib/keyGen";
import { useKeyStore } from "@/stores/keyStore";
import { toast } from "@/stores/toastStore";

const TYPE_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "PROGRAM", label: "โปรแกรม" },
  { value: "SCRIPT", label: "สคริปต์" },
];

export function KeyGeneratorTable() {
  const {
    batches,
    loading,
    loadingDetail,
    mutating,
    error,
    fetchBatches,
    fetchBatchDetail,
    deleteBatch,
    clearError,
  } = useKeyStore();

  const query = useTableQuery();
  const genModal = useModalState();
  const assignModal = useModalState<KeyBatchDTO>();
  const deleteModal = useModalState<KeyBatchDTO>();

  const [viewOpen, setViewOpen] = useState(false);
  const [viewBatch, setViewBatch] = useState<KeyBatchDetailDTO | null>(null);

  const reload = useCallback(() => {
    const type =
      query.status === "PROGRAM" || query.status === "SCRIPT"
        ? (query.status as KeyType)
        : undefined;
    return fetchBatches({
      search: query.debouncedSearch || undefined,
      type,
    });
  }, [fetchBatches, query.debouncedSearch, query.status]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleOpenView = useCallback(
    async (batch: KeyBatchDTO) => {
      clearError();
      setViewBatch(null);
      setViewOpen(true);
      try {
        const detail = await fetchBatchDetail(batch.id);
        setViewBatch(detail);
      } catch {
        setViewOpen(false);
      }
    },
    [clearError, fetchBatchDetail]
  );

  const handleGenerated = useCallback((created: KeyBatchDetailDTO) => {
    setViewBatch(created);
    setViewOpen(true);
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteModal.data) return;
    deleteModal.setError(null);
    try {
      const targetName = deleteModal.data.name;
      await deleteBatch(deleteModal.data.id);
      toast.success("ลบชุดคีย์สำเร็จ", targetName);
      deleteModal.closeModal();
    } catch (err) {
      const msg = getErrorMessage(err, "ลบประวัติการเจนไม่สำเร็จ");
      deleteModal.setError(msg);
      toast.error("ลบชุดคีย์ไม่สำเร็จ", msg);
    }
  };

  const columns = useMemo<TableColumn<KeyBatchDTO>[]>(
    () => [
      {
        key: "name",
        header: "ชื่อคีย์ / รหัส",
        cell: (row) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-neutral-100">{row.name}</span>
            <Tooltip content={`Prefix: ${row.prefix}`}>
              <span className="rounded-full border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-mono text-xs text-neutral-400">
                {row.prefix}
              </span>
            </Tooltip>
          </div>
        ),
      },
      {
        key: "type",
        header: "ประเภท",
        cell: (row) =>
          row.type === "PROGRAM" ? (
            <Badge variant="orange">โปรแกรม</Badge>
          ) : (
            <Badge variant="info">สคริปต์</Badge>
          ),
      },
      {
        key: "script",
        header: "สคริปต์ / เกม",
        cell: (row) => {
          if (row.type !== "SCRIPT") {
            return <span className="text-neutral-600">-</span>;
          }
          if (!row.script) {
            return <Badge variant="warning">ยังไม่ผูกเกม</Badge>;
          }
          return (
            <span className="truncate text-xs text-neutral-200">
              {row.script.name}
            </span>
          );
        },
      },
      {
        key: "durationDays",
        header: "จำนวนวัน",
        cell: (row) => (
          <span className="tabular-nums text-neutral-300">
            {row.durationDays} วัน
          </span>
        ),
      },
      {
        key: "count",
        header: "จำนวนคีย์",
        cell: (row) => (
          <span className="tabular-nums text-neutral-100">x{row.count}</span>
        ),
      },
      {
        key: "createdBy",
        header: "ผู้เจน",
        cell: (row) => (
          <div className="flex items-center gap-2.5">
            <Image
              src={getDiscordAvatarUrl(
                row.createdBy.discordId,
                row.createdBy.avatar
              )}
              alt={row.createdBy.username}
              width={28}
              height={28}
              className="size-7 shrink-0 rounded-full border border-neutral-800 bg-neutral-900 object-cover"
            />
            <span className="truncate text-neutral-200">
              {row.createdBy.username}
            </span>
          </div>
        ),
      },
      {
        key: "createdAt",
        header: "วันที่เจน",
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
    (row: KeyBatchDTO): TableAction[] => [
      {
        key: "view",
        label: "ดูคีย์ทั้งหมด",
        icon: Eye,
        onClick: () => void handleOpenView(row),
      },
      ...(row.type === "SCRIPT"
        ? [
            {
              key: "assign-script",
              label: row.script ? "เปลี่ยนสคริปต์" : "ผูกสคริปต์",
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
    [assignModal, clearError, deleteModal, handleOpenView, mutating]
  );

  return (
    <>
      <DataTable<KeyBatchDTO>
        ariaLabel="ตารางประวัติการเจนคีย์"
        data={batches}
        columns={columns}
        loading={loading}
        refreshing={mutating}
        error={error}
        emptyMessage="ยังไม่มีประวัติการเจนคีย์"
        estimatedRowHeight={49}
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหาชื่อคีย์, prefix, ผู้เจน..."
        filterOptions={TYPE_FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="ประเภท"
        onRefresh={() => void reload()}
        onCreate={() => {
          clearError();
          genModal.openModal(null);
        }}
        createLabel="เจนคีย์"
        actions={getRowActions}
      />

      <KeyGeneratorForm
        key={`keygen-form-${genModal.key}`}
        open={genModal.open}
        onClose={genModal.closeModal}
        onGenerated={handleGenerated}
      />

      <AssignScriptModal
        key={`assign-script-${assignModal.key}`}
        open={assignModal.open}
        batchId={assignModal.data?.id ?? null}
        batchName={assignModal.data?.name ?? ""}
        currentScriptId={assignModal.data?.scriptId ?? null}
        onClose={assignModal.closeModal}
      />

      <ViewKeysModal
        open={viewOpen}
        batch={viewBatch}
        loading={loadingDetail}
        onClose={() => {
          setViewOpen(false);
          setViewBatch(null);
        }}
      />

      <ConfirmModal
        open={deleteModal.open}
        onClose={deleteModal.closeModal}
        onConfirm={handleConfirmDelete}
        title="ยืนยันการลบประวัติการเจนคีย์"
        description={
          <>
            ต้องการลบชุดคีย์{" "}
            <span className="font-medium text-neutral-100">
              {deleteModal.data?.name} (x{deleteModal.data?.count})
            </span>{" "}
            และคีย์ทั้งหมดในชุดนี้ใช่หรือไม่?
          </>
        }
        confirmLabel="ลบชุดคีย์"
        variant="danger"
        loading={mutating}
        error={deleteModal.error}
      />
    </>
  );
}

export default KeyGeneratorTable;
