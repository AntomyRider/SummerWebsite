"use client";

import { useEffect } from "react";
import { Stagger } from "@/components/animations/stagger";
import { CategoryCard } from "@/components/public/categories/card";
import { LoadErrorState } from "@/components/ui/errorPopup";
import { useCategoryStore } from "@/stores/categoryStore";

const SKELETON_COUNT = 6;

export function CategoriesGrid() {
  const { categories, loading, error, fetchPublicCategories } =
    useCategoryStore();

  useEffect(() => {
    void fetchPublicCategories();
  }, [fetchPublicCategories]);

  if (loading && categories.length === 0) {
    return (
      <div
        aria-busy="true"
        aria-label="กำลังโหลดหมวดหมู่สินค้า"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
          <div
            key={`category-skeleton-${index}`}
            className="flex flex-col gap-3 rounded-3xl border border-neutral-800 bg-neutral-950 p-3"
          >
            <div className="aspect-[16/4] w-full animate-pulse rounded-2xl bg-neutral-900" />
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="h-4 w-32 animate-pulse rounded bg-neutral-900" />
              <div className="h-3.5 w-14 animate-pulse rounded bg-neutral-900" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <LoadErrorState
        error={error}
        source="หมวดหมู่สินค้า"
        onRetry={() => void fetchPublicCategories()}
        retrying={loading}
      />
    );
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-3xl border border-neutral-800 bg-neutral-950 px-6 py-12 text-center text-sm text-neutral-400">
        ยังไม่มีหมวดหมู่สินค้าในขณะนี้
      </div>
    );
  }

  return (
    <Stagger
      stepMs={75}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {categories.map((category) => (
        <CategoryCard
          key={category.id}
          category={category}
          href={`/shop?category=${category.id}`}
        />
      ))}
    </Stagger>
  );
}

export default CategoriesGrid;
