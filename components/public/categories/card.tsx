import Link from "next/link";
import { ImageOff } from "lucide-react";
import type { CategoryDTO } from "@/lib/category";

export type CategoryCardProps = {
  category: Pick<CategoryDTO, "id" | "name" | "image" | "productCount">;
  href?: string;
  className?: string;
};

export function CategoryCard({
  category,
  href,
  className = "",
}: CategoryCardProps) {
  const card = (
    <article
      className={`group flex flex-col gap-3 rounded-3xl border border-neutral-800 bg-neutral-950 p-3 transition-colors ${
        href ? "hover:border-neutral-700 hover:bg-neutral-900/60" : ""
      } ${className}`}
    >
      {category.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={category.image}
          alt={category.name}
          className="aspect-[16/4] w-full rounded-2xl border border-neutral-800 bg-neutral-900 object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex aspect-[16/4] w-full items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-500"
        >
          <ImageOff className="size-6" />
        </div>
      )}

      <div className="flex items-baseline justify-between gap-2 px-1">
        <h3 className="min-w-0 truncate text-sm font-medium text-neutral-100">
          {category.name}
        </h3>
        <p className="shrink-0 text-xs tabular-nums text-neutral-400">
          {category.productCount} สินค้า
        </p>
      </div>
    </article>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
      >
        {card}
      </Link>
    );
  }

  return card;
}

export default CategoryCard;
