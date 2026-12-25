"use client";

import { useEffect } from "react";
import { Stagger } from "@/components/animations/stagger";
import { ProductCard } from "@/components/public/products/card";
import { ProductPurchaseModal } from "@/components/public/products/purchaseModal";
import { LoadErrorState } from "@/components/ui/errorPopup";
import { useModalState } from "@/lib/initial";
import type { PublicProductDTO } from "@/lib/product";
import { useProductStore } from "@/stores/productStore";

const SKELETON_COUNT = 6;

export type ProductsGridProps = {
  categoryId?: string;
  onProductAction?: (product: PublicProductDTO) => void;
};

export function ProductsGrid({ categoryId, onProductAction }: ProductsGridProps) {
  const purchaseModal = useModalState<PublicProductDTO>();
  const { publicProducts, loading, error, fetchPublicProducts } =
    useProductStore();

  useEffect(() => {
    void fetchPublicProducts(categoryId ? { categoryId } : undefined);
  }, [categoryId, fetchPublicProducts]);

  if (loading) {
    return (
      <div
        aria-busy="true"
        aria-label="กำลังโหลดสินค้า"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5"
      >
        {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
          <div
            key={`product-skeleton-${index}`}
            className="flex flex-col gap-3 rounded-3xl border border-neutral-800 bg-neutral-950 p-3"
          >
            <div className="aspect-square w-full animate-pulse rounded-2xl bg-neutral-900" />
            <div className="flex flex-col gap-2 px-1">
              <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-900" />
              <div className="flex items-center justify-between gap-2">
                <div className="h-3.5 w-16 animate-pulse rounded bg-neutral-900" />
                <div className="h-3.5 w-8 animate-pulse rounded bg-neutral-900" />
              </div>
            </div>
            <div className="h-7 w-full animate-pulse rounded-full bg-neutral-900" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <LoadErrorState
        error={error}
        source="รายการสินค้า"
        onRetry={() =>
          void fetchPublicProducts(categoryId ? { categoryId } : undefined)
        }
        retrying={loading}
      />
    );
  }

  if (publicProducts.length === 0) {
    return (
      <div className="rounded-3xl border border-neutral-800 bg-neutral-950 px-6 py-12 text-center text-sm text-neutral-400">
        {categoryId
          ? "ยังไม่มีสินค้าในหมวดหมู่นี้"
          : "ยังไม่มีสินค้าในขณะนี้"}
      </div>
    );
  }

  return (
    <>
      <Stagger
        key={categoryId ?? "all"}
        stepMs={60}
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5"
      >
        {publicProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAction={
              onProductAction ?? ((item) => purchaseModal.openModal(item))
            }
          />
        ))}
      </Stagger>

      <ProductPurchaseModal
        key={`purchase-modal-${purchaseModal.key}`}
        open={purchaseModal.open}
        product={purchaseModal.data}
        onClose={purchaseModal.closeModal}
        onSuccess={() =>
          void fetchPublicProducts(categoryId ? { categoryId } : undefined)
        }
      />
    </>
  );
}

export default ProductsGrid;
