"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CategoriesGrid } from "@/components/public/categories/grid";
import { ProductsGrid } from "@/components/public/products/grid";
import { useCategoryStore } from "@/stores/categoryStore";

export function ShopBrowser() {
  const searchParams = useSearchParams();
  const categoryId = searchParams.get("category")?.trim() || undefined;
  const { categories, fetchPublicCategories } = useCategoryStore();

  useEffect(() => {
    if (categoryId && categories.length === 0) {
      void fetchPublicCategories();
    }
  }, [categories.length, categoryId, fetchPublicCategories]);

  if (categoryId) {
    const activeCategory = categories.find((item) => item.id === categoryId);

    return (
      <section className="space-y-5 pb-10">
        <header className="space-y-2">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 rounded-full border border-neutral-800 bg-neutral-800 px-4 py-1.5 text-xs text-white transition-colors hover:border-neutral-700 hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
          >
            <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
            <span>หมวดหมู่ทั้งหมด</span>
          </Link>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-neutral-100">
              {activeCategory?.name ?? "รายการสินค้า"}
            </h1>
            <p className="text-xs text-neutral-400">
              เลือกสินค้าที่ต้องการในหมวดหมู่นี้
            </p>
          </div>
        </header>
        <ProductsGrid categoryId={categoryId} />
      </section>
    );
  }

  return (
    <section className="space-y-5 pb-10">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-neutral-100">หมวดหมู่สินค้า</h1>
        <p className="text-xs text-neutral-400">
          เลือกหมวดหมู่ที่ต้องการเพื่อดูสินค้า
        </p>
      </header>
      <CategoriesGrid />
    </section>
  );
}

export default ShopBrowser;
