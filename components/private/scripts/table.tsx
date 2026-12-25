"use client";

import { useCallback, useEffect, useMemo } from "react";
import { Copy, PencilRuler, RefreshCw, Trash2 } from "lucide-react";
import { ScriptForm } from "@/components/private/scripts/form";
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
  getErrorMessage,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import { buildLoadstringSnippet } from "@/lib/loader";
import { formatBytes, type ScriptDTO } from "@/lib/script";
import { useScriptStore } from "@/stores/scriptStore";
import { toast } from "@/stores/toastStore";

const FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "true", label: "เปิดใช้งาน" },
  { value: "false", label: "ปิดใช้งาน" },
];

export function ScriptsTable() {
  const {
    scripts,
    loading,
    mutating,
    syncingId,
    error,
    fetchScripts,
    deleteScript,
    syncScript,
    clearError,
  } = useScriptStore();

  const query = useTableQuery();
  const formModal = useModalState<ScriptDTO>();
  const deleteModal = useModalState<ScriptDTO>();

  const reload = useCallback(() => {
    return fetchScripts({
      search: query.debouncedSearch || undefined,
      isActive: query.isActive,
    });
  }, [fetchScripts, query.debouncedSearch, query.isActive]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleSync = useCallback(
    async (row: ScriptDTO) => {
      try {
        const updated = await syncScript(row.id);
        const saved =
          updated.rawSize > 0
            ? Math.round((1 - updated.gzipSize / updated.rawSize) * 100)
            : 0;
        toast.success(
          "Sync จาก GitHub สำเร็จ",
          `${row.name}: ${formatBytes(updated.rawSize)} → ${formatBytes(
            updated.gzipSize
          )} (ลด ${saved}%)`
        );
      } catch (err) {
        toast.error(
          "Sync สคริปต์ไม่สำเร็จ",
          getErrorMessage(err, "กรุณาตรวจสอบ GITHUB_TOKEN และ Path")
        );
      }
    },
    [syncScript]
  );

  const handleCopyLoader = useCallback(async (row: ScriptDTO) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const snippet = buildLoadstringSnippet(origin, row.slug);
    try {
      await navigator.clipboard.writeText(snippet);
      toast.info("คัดลอกคำสั่งโหลดแล้ว", row.name);
    } catch {
      toast.error("คัดลอกไม่สำเร็จ", "กรุณาลองใหม่อีกครั้ง");
    }
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteModal.data) return;
    deleteModal.setError(null);
    try {
      const targetName = deleteModal.data.name;
      await deleteScript(deleteModal.data.id);
      toast.success("ลบสคริปต์สำเร็จ", targetName);
      deleteModal.closeModal();
    } catch (err) {
      const msg = getErrorMessage(err, "ลบสคริปต์ไม่สำเร็จ");
      deleteModal.setError(msg);
      toast.error("ลบสคริปต์ไม่สำเร็จ", msg);
    }
  };

  const columns = useMemo<TableColumn<ScriptDTO>[]>(
    () => [
      {
        key: "name",
        header: "สคริปต์",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-neutral-100">{row.name}</p>
            <p className="truncate font-mono text-xs text-neutral-500">
              {row.slug} · v{row.version}
            </p>
          </div>
        ),
      },
      {
        key: "source",
        header: "แหล่ง GitHub (Private)",
        cell: (row) => (
          <Tooltip
            content={`${row.githubRepo}@${row.githubBranch}/${row.githubPath}`}
            focusable
            contentClassName="max-w-sm break-all font-mono"
          >
            <div className="max-w-64 min-w-0">
              <p className="truncate font-mono text-xs text-neutral-200">
                {row.githubRepo}@{row.githubBranch}
              </p>
              <p className="truncate font-mono text-xs text-neutral-500">
                {row.githubPath}
              </p>
            </div>
          </Tooltip>
        ),
      },
      {
        key: "cache",
        header: "แคช (gzip)",
        cell: (row) => {
          if (!row.hasContent) {
            return <Badge variant="warning">ยังไม่ Sync</Badge>;
          }
          const saved =
            row.rawSize > 0
              ? Math.round((1 - row.gzipSize / row.rawSize) * 100)
              : 0;
          return (
            <div className="space-y-0.5 tabular-nums">
              <p className="text-xs text-emerald-400">
                {formatBytes(row.gzipSize)}{" "}
                <span className="text-neutral-500">
                  (จาก {formatBytes(row.rawSize)}, -{saved}%)
                </span>
              </p>
              <p className="font-mono text-xs text-neutral-500">
                {row.lastCommitSha ? row.lastCommitSha.slice(0, 7) : "-"} ·{" "}
                {row.lastSyncedAt ? formatDateTH(row.lastSyncedAt) : "-"}
              </p>
            </div>
          );
        },
      },
      {
        key: "isActive",
        header: "สถานะ",
        cell: (row) =>
          row.isActive ? (
            <Badge variant="success">เปิดใช้งาน</Badge>
          ) : (
            <Badge variant="neutral">ปิดใช้งาน</Badge>
          ),
      },
      {
        key: "loadCount",
        header: "โหลด",
        cell: (row) => (
          <span className="tabular-nums text-neutral-300">
            x{row.loadCount}
          </span>
        ),
      },
    ],
    []
  );

  const getRowActions = useCallback(
    (row: ScriptDTO): TableAction[] => [
      {
        key: "copy-loader",
        label: "คัดลอกคำสั่งโหลด",
        icon: Copy,
        onClick: () => void handleCopyLoader(row),
      },
      {
        key: "sync",
        label: syncingId === row.id ? "กำลัง Sync..." : "Sync จาก GitHub",
        icon: RefreshCw,
        disabled: syncingId === row.id || mutating,
        onClick: () => void handleSync(row),
      },
      {
        key: "edit",
        label: "แก้ไข",
        icon: PencilRuler,
        onClick: () => {
          clearError();
          formModal.openModal(row);
        },
      },
      {
        key: "delete",
        label: "ลบ",
        icon: Trash2,
        variant: "danger",
        disabled: mutating || syncingId === row.id,
        onClick: () => {
          clearError();
          deleteModal.openModal(row);
        },
      },
    ],
    [
      clearError,
      deleteModal,
      formModal,
      handleCopyLoader,
      handleSync,
      mutating,
      syncingId,
    ]
  );

  return (
    <>
      <DataTable<ScriptDTO>
        ariaLabel="ตารางรายการสคริปต์"
        data={scripts}
        columns={columns}
        loading={loading}
        refreshing={mutating || syncingId !== null}
        error={error}
        emptyMessage="ยังไม่มีสคริปต์ กดเพิ่มสคริปต์เพื่อเชื่อม Private GitHub"
        estimatedRowHeight={53}
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหาชื่อ, slug, repo, path..."
        filterOptions={FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="สถานะ"
        onRefresh={() => void reload()}
        onCreate={() => {
          clearError();
          formModal.openModal(null);
        }}
        createLabel="เพิ่มสคริปต์"
        actions={getRowActions}
      />

      <ScriptForm
        key={`script-form-${formModal.key}`}
        open={formModal.open}
        script={formModal.data}
        onClose={formModal.closeModal}
      />

      <ConfirmModal
        open={deleteModal.open}
        onClose={deleteModal.closeModal}
        onConfirm={handleConfirmDelete}
        title="ยืนยันการลบสคริปต์"
        description={
          <>
            ต้องการลบสคริปต์{" "}
            <span className="font-medium text-neutral-100">
              {deleteModal.data?.name}
            </span>{" "}
            และไฟล์แคชออกจากระบบใช่หรือไม่?
          </>
        }
        confirmLabel="ลบสคริปต์"
        variant="danger"
        loading={mutating}
        error={deleteModal.error}
      />
    </>
  );
}

export default ScriptsTable;
