"use client";

import { useCallback, useEffect, useMemo } from "react";
import { ImageOff, Layers, PencilRuler, Trash2 } from "lucide-react";
import { ProductForm } from "@/components/private/products/form";
import { ProductStockForm } from "@/components/private/products/formStock";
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
  formatCurrencyTH,
  formatDateTH,
  getErrorMessage,
  useModalState,
  useTableQuery,
} from "@/lib/initial";
import type { PrivateProductDTO } from "@/lib/product";
import { useCategoryStore } from "@/stores/categoryStore";
import { useProductStore } from "@/stores/productStore";
import { toast } from "@/stores/toastStore";

const FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "true", label: "เปิดใช้งาน" },
  { value: "false", label: "ปิดใช้งาน" },
];

export function ProductsTable() {
  const {
    privateProducts,
    loading,
    mutating,
    error,
    fetchPrivateProducts,
    deleteProduct,
    clearError,
  } = useProductStore();

  const { fetchPrivateCategories } = useCategoryStore();

  const query = useTableQuery();
  const formModal = useModalState<PrivateProductDTO>();
  const stockModal = useModalState<PrivateProductDTO>();
  const deleteModal = useModalState<PrivateProductDTO>();

  const reload = useCallback(() => {
    return fetchPrivateProducts({
      search: query.debouncedSearch || undefined,
      isActive: query.isActive,
    });
  }, [fetchPrivateProducts, query.debouncedSearch, query.isActive]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    void fetchPrivateCategories();
  }, [fetchPrivateCategories]);

  const handleConfirmDelete = async () => {
    if (!deleteModal.data) return;
    deleteModal.setError(null);
    try {
      const targetName = deleteModal.data.name;
      await deleteProduct(deleteModal.data.id);
      toast.success("ลบสินค้าสำเร็จ", targetName);
      deleteModal.closeModal();
    } catch (err) {
      const msg = getErrorMessage(err, "ลบสินค้าไม่สำเร็จ");
      deleteModal.setError(msg);
      toast.error("ลบสินค้าไม่สำเร็จ", msg);
    }
  };

  const columns = useMemo<TableColumn<PrivateProductDTO>[]>(
    () => [
      {
        key: "name",
        header: "สินค้า",
        cell: (row) => (
          <div className="flex items-center gap-3">
            {row.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.image}
                alt={row.name}
                className="size-8 aspect-square shrink-0 rounded-lg border border-neutral-800 bg-neutral-900 object-cover"
              />
            ) : (
              <span className="flex size-8 aspect-square shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-500">
                <ImageOff className="size-4" aria-hidden="true" />
              </span>
            )}
            <span className="font-medium text-neutral-100">{row.name}</span>
          </div>
        ),
      },
      {
        key: "category",
        header: "หมวดหมู่",
        cell: (row) => (
          <span className="text-neutral-300">{row.category.name}</span>
        ),
      },
      {
        key: "price",
        header: "ราคา",
        cell: (row) => (
          <span className="tabular-nums text-neutral-200">
            {formatCurrencyTH(row.price)}
          </span>
        ),
      },
      {
        key: "stockCount",
        header: "สต็อก",
        cell: (row) =>
          row.stockCount === 0 ? (
            <Tooltip content="สินค้าหมด กรุณาเติมสต๊อค">
              <span className="tabular-nums text-red-400">
                x{row.stockCount}
              </span>
            </Tooltip>
          ) : (
            <span className="tabular-nums text-neutral-300">
              x{row.stockCount}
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
    (row: PrivateProductDTO): TableAction[] => [
      {
        key: "stock",
        label: "สต๊อค",
        icon: Layers,
        onClick: () => {
          clearError();
          stockModal.openModal(row);
        },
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
        disabled: mutating,
        onClick: () => {
          clearError();
          deleteModal.openModal(row);
        },
      },
    ],
    [clearError, deleteModal, formModal, mutating, stockModal]
  );

  return (
    <>
      <DataTable<PrivateProductDTO>
        ariaLabel="ตารางสินค้า"
        data={privateProducts}
        columns={columns}
        loading={loading}
        refreshing={mutating}
        error={error}
        emptyMessage="ยังไม่มีสินค้า"
        estimatedRowHeight={53}
        searchValue={query.search}
        onSearchChange={query.setSearch}
        searchPlaceholder="ค้นหาชื่อสินค้า..."
        filterOptions={FILTER_OPTIONS}
        filterValue={query.status}
        onFilterChange={query.setStatus}
        filterLabel="สถานะ"
        onRefresh={() => {
          void reload();
          void fetchPrivateCategories();
        }}
        onCreate={() => {
          clearError();
          void fetchPrivateCategories();
          formModal.openModal(null);
        }}
        createLabel="สร้างสินค้า"
        actions={getRowActions}
      />

      <ProductForm
        key={`product-form-${formModal.key}`}
        open={formModal.open}
        product={formModal.data}
        onClose={formModal.closeModal}
        onSuccess={() => void reload()}
      />

      <ProductStockForm
        key={`product-stock-${stockModal.key}`}
        open={stockModal.open}
        product={stockModal.data}
        onClose={stockModal.closeModal}
        onSuccess={() => void reload()}
      />

      <ConfirmModal
        open={deleteModal.open}
        onClose={deleteModal.closeModal}
        onConfirm={handleConfirmDelete}
        title="ยืนยันการลบสินค้า"
        description={
          <>
            ต้องการลบสินค้า{" "}
            <span className="font-medium text-neutral-100">
              {deleteModal.data?.name}
            </span>{" "}
            ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
          </>
        }
        confirmLabel="ลบสินค้า"
        variant="danger"
        loading={mutating}
        error={deleteModal.error}
      />
    </>
  );
}

export default ProductsTable;
