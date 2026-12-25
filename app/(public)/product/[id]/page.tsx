import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductDetail } from "@/components/public/products/detail";
import { prisma } from "@/lib/prisma";
import { createMetadata } from "@/lib/seo";

type ProductDetailPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const product = await prisma.product.findFirst({
      where: {
        id,
        isActive: true,
        category: { isActive: true },
      },
      select: {
        name: true,
        description: true,
        image: true,
        price: true,
        category: { select: { name: true } },
      },
    });

    if (!product) {
      return createMetadata({
        title: "ไม่พบสินค้า",
        noIndex: true,
      });
    }

    const priceText = `฿${Number(product.price).toLocaleString("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
    const rawDesc = product.description?.replace(/\s+/g, " ").trim();
    const shortDesc = rawDesc
      ? rawDesc.length > 130
        ? `${rawDesc.slice(0, 130)}…`
        : rawDesc
      : `หมวดหมู่ ${product.category.name}`;

    return createMetadata({
      title: product.name,
      description: `${priceText} · ${shortDesc}`,
      path: `/product/${id}`,
      image: product.image,
    });
  } catch {
    return createMetadata({
      title: "รายละเอียดสินค้า",
      path: `/product/${id}`,
    });
  }
}

function ProductDetailFallback() {
  return (
    <section className="space-y-5 pb-10">
      <div className="h-7 w-32 animate-pulse rounded-full bg-neutral-900" />
      <div className="grid grid-cols-1 gap-6 rounded-3xl border border-neutral-800 bg-neutral-950 p-4 sm:p-6 md:grid-cols-2">
        <div className="aspect-square w-full animate-pulse rounded-2xl bg-neutral-900" />
        <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 sm:p-5">
          <div className="h-8 w-2/3 animate-pulse rounded bg-neutral-800" />
          <div className="h-6 w-28 animate-pulse rounded bg-neutral-800" />
          <div className="h-24 w-full animate-pulse rounded-2xl bg-neutral-800" />
        </div>
      </div>
    </section>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<ProductDetailFallback />}>
      <ProductDetail />
    </Suspense>
  );
}
