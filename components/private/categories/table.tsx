"use client";

import { useCallback, useEffect, useMemo } from "react";
import { ImageOff, PencilRuler, Trash2 } from "lucide-react";
import { CategoryForm } from "@/components/private/categories/form";
import { Badge } from "@/components/ui/badge";
import { ConfirmModal } from "@/components/ui/modal";
import { DataTable, type TableAction, type TableColumn } from "@/components/ui/table";
import { Tooltip } from "@/components/ui/toolTips";
import type { FilterOption } from "@/components/ui/filter";
import type { CategoryDTO } from "@/lib/category";
import {
  formatDateTH,
  getErrorMessage,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import { useCategoryStore } from "@/stores/categoryStore";
import { toast } from "@/stores/toastStore";

const FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "true", label: "เปิดใช้งาน" },
  { value: "false", label: "ปิดใช้งาน" },
];

export function CategoriesTable() {
  const {
    categories,
    loading,
    mutating,
    error,
    fetchPrivateCategories,
    deleteCategory,
    clearError,
  } = useCategoryStore();

  const query = useTableQuery();
  const formModal = useModalState<CategoryDTO>();
  const deleteModal = useModalState<CategoryDTO>();

  const reload = useCallback(() => {
    return fetchPrivateCategories({
      search: query.debouncedSearch || undefined,
      isActive: query.isActive,
    });
  }, [fetchPrivateCategories, query.debouncedSearch, query.isActive]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleConfirmDelete = async () => {
    if (!deleteModal.data) return;
    deleteModal.setError(null);
    try {
      const targetName = deleteModal.data.name;
      await deleteCategory(deleteModal.data.id);
      toast.success("ลบหมวดหมู่สำเร็จ", targetName);
      deleteModal.closeModal();
    } catch (err) {
      const msg = getErrorMessage(err, "ลบหมวดหมู่ไม่สำเร็จ");
      deleteModal.setError(msg);
      toast.error("ลบหมวดหมู่ไม่สำเร็จ", msg);
    }
  };

  const columns = useMemo<TableColumn<CategoryDTO>[]>(
    () => [
      {
        key: "name",
        header: "หมวดหมู่",
        cell: (row) => (
          <div className="flex items-center gap-3">
            {row.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.image}
                alt={row.name}
                className="h-8 aspect-[16/4] shrink-0 rounded-lg border border-neutral-800 bg-neutral-900 object-cover"
              />
            ) : (
              <span className="flex h-8 aspect-[16/4] shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-400">
                <ImageOff className="size-4" aria-hidden="true" />
              </span>
            )}
            <span className="font-medium text-neutral-100">{row.name}</span>
          </div>
        ),
      },
      {
        key: "productCount",
        header: "จำนวนสินค้า",
        cell: (row) =>
          row.productCount > 0 ? (
            <Tooltip content="มีสินค้าในหมวดหมู่นี้ ไม่สามารถลบได้">
              <span className="tabular-nums text-neutral-300">
                x{row.productCount}
              </span>
            </Tooltip>
          ) : (
            <span className="tabular-nums text-neutral-300">
              x{row.productCount}
            </span>
          ),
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
        key: "updatedAt",
        header: "อัปเดตล่าสุด",
        cell: (row) => (
          <span className="tabular-nums text-neutral-400">
            {formatDateTH(row.updatedAt)}
          </span>
        ),
      },
    ],
    []
  );

  const getRowActions = useCallback(
    (row: CategoryDTO): TableAction[] => [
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
        disabled: row.productCount > 0 || mutating,
        onClick: () => {
          clearError();
          deleteModal.openModal(row);
        },
      },
    ],
    [clearError, deleteModal, formModal, mutating]
  );

  return (
    <>
      <DataTable<CategoryDTO>
        ariaLabel="ตารางหมวดหมู่สินค้า"
        data={categories}
        columns={columns}
        loading={loading}
        refreshing={mutating}
        error={error}
        emptyMessage="ยังไม่มีหมวดหมู่สินค้า"
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหาชื่อหมวดหมู่..."
        filterOptions={FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="สถานะ"
        onRefresh={() => void reload()}
        onCreate={() => {
          clearError();
          formModal.openModal(null);
        }}
        createLabel="สร้างหมวดหมู่"
        actions={getRowActions}
      />

      <CategoryForm
        key={formModal.key}
        open={formModal.open}
        category={formModal.data}
        onClose={formModal.closeModal}
        onSuccess={() => void reload()}
      />

      <ConfirmModal
        open={deleteModal.open}
        onClose={deleteModal.closeModal}
        onConfirm={handleConfirmDelete}
        title="ยืนยันการลบหมวดหมู่"
        description={
          <>
            ต้องการลบหมวดหมู่{" "}
            <span className="font-medium text-neutral-100">
              {deleteModal.data?.name}
            </span>{" "}
            ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
          </>
        }
        confirmLabel="ลบหมวดหมู่"
        variant="danger"
        loading={mutating}
        error={deleteModal.error}
      />
    </>
  );
}

export default CategoriesTable;
