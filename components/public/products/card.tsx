import Link from "next/link";
import { ImageOff, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrencyTH } from "@/lib/initial";
import type { PublicProductDTO } from "@/lib/product";

export type ProductCardProps = {
  product: PublicProductDTO;
  href?: string;
  onAction?: (product: PublicProductDTO) => void;
  actionLabel?: string;
  loading?: boolean;
  className?: string;
};

export function ProductCard({
  product,
  href,
  onAction,
  actionLabel,
  loading = false,
  className = "",
}: ProductCardProps) {
  const outOfStock = !product.inStock || product.stockCount <= 0;
  const label = actionLabel ?? (outOfStock ? "สินค้าหมด" : "ซื้อสินค้า");

  const media = product.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={product.image}
      alt={product.name}
      className="aspect-square w-full rounded-2xl border border-neutral-800 bg-neutral-900 object-cover"
    />
  ) : (
    <div
      aria-hidden="true"
      className="flex aspect-square w-full items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-500"
    >
      <ImageOff className="size-8" />
    </div>
  );

  return (
    <article
      className={`flex flex-col gap-2.5 rounded-3xl border border-neutral-800 bg-neutral-950 p-2.5 transition-colors hover:border-neutral-700 sm:gap-3 sm:p-3 ${className}`}
    >
      {href ? (
        <Link
          href={href}
          className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
        >
          {media}
        </Link>
      ) : onAction ? (
        <button
          type="button"
          onClick={() => onAction(product)}
          className="block w-full cursor-pointer rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
        >
          {media}
        </button>
      ) : (
        media
      )}

      <div className="flex flex-1 flex-col gap-2 px-1">
        <h3 className="truncate text-sm font-medium text-neutral-100">
          {href ? (
            <Link
              href={href}
              className="rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
            >
              {product.name}
            </Link>
          ) : onAction ? (
            <button
              type="button"
              onClick={() => onAction(product)}
              className="max-w-full cursor-pointer truncate rounded-sm text-left hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
            >
              {product.name}
            </button>
          ) : (
            product.name
          )}
        </h3>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium tabular-nums text-orange-400">
            {formatCurrencyTH(product.price)}
          </span>
          <span
            className={`tabular-nums ${
              outOfStock ? "text-red-400" : "text-neutral-400"
            }`}
          >
            x{product.stockCount}
          </span>
        </div>
      </div>

      <Button
        variant="primary"
        size="md"
        disabled={outOfStock}
        loading={loading}
        onClick={onAction ? () => onAction(product) : undefined}
        className="w-full"
      >
        {!loading && <ShoppingCart className="size-3.5 shrink-0" aria-hidden="true" />}
        <span>{label}</span>
      </Button>
    </article>
  );
}

export default ProductCard;
