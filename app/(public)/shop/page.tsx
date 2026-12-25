import { Suspense } from "react";
import { ShopBrowser } from "@/components/public/shop/browser";
import { ShopBackground } from "@/components/public/shop/shop-background";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "ร้านค้า",
  description: "เลือกซื้อสคริปต์และโปรแกรมจัดการอัตโนมัติจาก Summer Hub",
  path: "/shop",
});

function ShopFallback() {
  return (
    <section className="space-y-5 pb-10">
      <div className="space-y-1">
        <div className="h-7 w-40 animate-pulse rounded bg-neutral-900" />
        <div className="h-4 w-56 animate-pulse rounded bg-neutral-900" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={`shop-fallback-${index}`}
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
    </section>
  );
}

export default function ShopPage() {
  return (
    <>
      <ShopBackground />
      <div className="relative z-10">
        <Suspense fallback={<ShopFallback />}>
          <ShopBrowser />
        </Suspense>
      </div>
    </>
  );
}
