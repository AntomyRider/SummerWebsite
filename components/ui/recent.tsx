"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { getAncestorBottomInset } from "@/lib/rowCalculate";
import { Empty } from "./empty";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type RecentProps<T extends { id: string }> = {
  title: ReactNode;
  ariaLabel: string;
  items: T[];
  renderItem: (item: T) => ReactNode;
  maxItems?: number;
  loading?: boolean;
  skeletonRows?: number;
  href?: string;
  linkLabel?: string;
  emptyIcon?: LucideIcon;
  emptyTitle: ReactNode;
  emptyDescription?: ReactNode;
  fitViewport?: boolean;
  minHeight?: number;
  className?: string;
};

/**
 * Viewport-fitted scrollable feed card displaying up to the latest N items (default 10).
 * Matches DataTable geometry without toolbar, search, filter, or pagination.
 */
export function Recent<T extends { id: string }>({
  title,
  ariaLabel,
  items,
  renderItem,
  maxItems = 10,
  loading = false,
  skeletonRows = 5,
  href,
  linkLabel = "ดูทั้งหมด",
  emptyIcon,
  emptyTitle,
  emptyDescription,
  fitViewport = true,
  minHeight = 260,
  className = "",
}: RecentProps<T>) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [heightPx, setHeightPx] = useState<number | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!fitViewport || typeof window === "undefined") return;
    let cancelled = false;

    const measure = () => {
      if (cancelled) return;
      const card = cardRef.current;
      if (!card) return;

      const topInDoc = card.getBoundingClientRect().top + window.scrollY;
      const bottomInset = getAncestorBottomInset(card);
      const available = Math.floor(window.innerHeight - topInDoc - bottomInset);
      const next = Math.max(minHeight, available);

      setHeightPx((prev) => (prev === next ? prev : next));
    };

    measure();
    const rafId = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(measure);
    }

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      const parent = cardRef.current?.parentElement?.parentElement;
      if (parent) observer.observe(parent);
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [fitViewport, minHeight]);

  const visibleItems = items.slice(0, maxItems);

  return (
    <section
      ref={cardRef}
      aria-label={ariaLabel}
      style={fitViewport && heightPx !== null ? { height: `${heightPx}px` } : undefined}
      className={`flex min-h-0 flex-col overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-950 ${
        fitViewport ? "" : "h-full"
      } ${className}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-800 px-4 py-3">
        <h2 className="truncate text-xs font-medium text-neutral-200">
          {title}
        </h2>
        {href && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-[11px] text-neutral-400 transition-colors hover:text-neutral-100 focus-visible:outline-2 focus-visible:outline-neutral-300"
          >
            <span>{linkLabel}</span>
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        {loading && visibleItems.length === 0 ? (
          <div className="space-y-2 p-3" aria-busy="true">
            {Array.from({ length: skeletonRows }).map((_, idx) => (
              <div
                key={`recent-skel-${idx}`}
                className="h-14 animate-pulse rounded-xl bg-neutral-900/70"
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <Empty
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDescription}
          />
        ) : (
          <ul className="divide-y divide-neutral-800/70">
            {visibleItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-neutral-900/50"
              >
                {renderItem(item)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default Recent;
