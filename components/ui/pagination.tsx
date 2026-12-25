"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Tooltip } from "./toolTips";

export type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
};

type PageItem = number | "ellipsis-left" | "ellipsis-right";

function buildPageItems(page: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items: PageItem[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) {
    items.push("ellipsis-left");
  }

  for (let i = start; i <= end; i++) {
    items.push(i);
  }

  if (end < totalPages - 1) {
    items.push("ellipsis-right");
  }

  items.push(totalPages);
  return items;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  className = "",
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const pageItems = buildPageItems(safePage, safeTotalPages);

  const hasRange =
    typeof totalItems === "number" && typeof pageSize === "number" && pageSize > 0;
  const startItem = hasRange && totalItems > 0 ? (safePage - 1) * pageSize + 1 : 0;
  const endItem =
    hasRange && totalItems > 0 ? Math.min(safePage * pageSize, totalItems) : 0;

  return (
    <nav
      aria-label="การแบ่งหน้า"
      className={`flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 ${className}`}
    >
      <span className="tabular-nums">
        {hasRange
          ? totalItems === 0
            ? "ไม่มีรายการ"
            : `แสดง ${startItem}–${endItem} จาก ${totalItems} รายการ`
          : `หน้า ${safePage} / ${safeTotalPages}`}
      </span>

      <div className="flex items-center gap-1">
        <Tooltip content="หน้าก่อนหน้า" side="top" disabled={safePage <= 1}>
          <button
            type="button"
            disabled={safePage <= 1}
            aria-label="หน้าก่อนหน้า"
            onClick={() => onPageChange(safePage - 1)}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-800 text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
          </button>
        </Tooltip>

        {pageItems.map((item) => {
          if (typeof item !== "number") {
            return (
              <span
                key={item}
                aria-hidden="true"
                className="inline-flex size-7 items-center justify-center text-neutral-500"
              >
                …
              </span>
            );
          }

          const active = item === safePage;
          return (
            <button
              key={item}
              type="button"
              aria-current={active ? "page" : undefined}
              aria-label={`หน้า ${item}`}
              onClick={() => onPageChange(item)}
              className={`inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 ${
                active
                  ? "bg-orange-700 font-medium text-white hover:bg-orange-600"
                  : "border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              {item}
            </button>
          );
        })}

        <Tooltip
          content="หน้าถัดไป"
          side="top"
          disabled={safePage >= safeTotalPages}
        >
          <button
            type="button"
            disabled={safePage >= safeTotalPages}
            aria-label="หน้าถัดไป"
            onClick={() => onPageChange(safePage + 1)}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-800 text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
    </nav>
  );
}

export default Pagination;
