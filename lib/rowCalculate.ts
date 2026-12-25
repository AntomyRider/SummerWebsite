"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type RowCalculateParams = {
  viewportHeight: number;
  bodyTop: number;
  bottomInset: number;
  paginationHeight: number;
  rowHeight: number;
  minRows?: number;
  maxRows?: number;
};

/**
 * Pure formula: how many table rows fit cleanly inside the remaining viewport height.
 * Accounts for `divide-y` borders (N rows have N - 1 dividers).
 * No upper row cap is applied unless `maxRows` is explicitly passed.
 */
export function calculateRowCount({
  viewportHeight,
  bodyTop,
  bottomInset,
  paginationHeight,
  rowHeight,
  minRows = 1,
  maxRows,
}: RowCalculateParams): number {
  if (
    rowHeight <= 0 ||
    !Number.isFinite(viewportHeight) ||
    !Number.isFinite(bodyTop)
  ) {
    return minRows;
  }

  const available = viewportHeight - bodyTop - paginationHeight - bottomInset;
  if (available <= 0) {
    return minRows;
  }

  // N rows separated by (N - 1) 1px dividers take: N * rowHeight - 1
  const count = Math.max(minRows, Math.floor((available + 1) / rowHeight));
  return maxRows !== undefined && Number.isFinite(maxRows)
    ? Math.min(maxRows, count)
    : count;
}

/**
 * Sums paddingBottom and borderBottomWidth from the element up to document.body
 * so the table never clips beneath outer layout cards/padding.
 */
export function getAncestorBottomInset(element: HTMLElement | null): number {
  if (!element || typeof window === "undefined") return 0;

  let total = 0;
  let current: HTMLElement | null = element;

  while (current && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const padBottom = Number.parseFloat(style.paddingBottom);
    const borderBottom = Number.parseFloat(style.borderBottomWidth);

    if (Number.isFinite(padBottom)) total += padBottom;
    if (Number.isFinite(borderBottom)) total += borderBottom;

    if (current === document.body) break;
    current = current.parentElement;
  }

  return total;
}

export type UseAutoRowCountOptions = {
  enabled?: boolean;
  defaultRows?: number;
  estimatedRowHeight?: number;
  minRows?: number;
  maxRows?: number;
  dataLength?: number;
};

export type AutoRowCountRefs = {
  cardRef: RefObject<HTMLDivElement | null>;
  tbodyRef: RefObject<HTMLTableSectionElement | null>;
  paginationRef: RefObject<HTMLDivElement | null>;
};

/**
 * Measures real rendered DOM geometry (tbody top, ancestor bottom insets, pagination height,
 * and first data row height) to compute the exact number of rows that fit the viewport.
 */
export function useAutoRowCount(
  refs: AutoRowCountRefs,
  options: UseAutoRowCountOptions = {}
): number {
  const {
    enabled = true,
    defaultRows = 12,
    estimatedRowHeight = 53,
    minRows = 1,
    maxRows,
    dataLength = 0,
  } = options;

  const [rowCount, setRowCount] = useState(defaultRows);

  useIsomorphicLayoutEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let cancelled = false;

    const measure = () => {
      if (cancelled) return;
      const card = refs.cardRef.current;
      const tbody = refs.tbodyRef.current;
      if (!card || !tbody) return;

      const table = tbody.closest("table");
      const prevTableHeight = table ? table.style.height : "";
      if (table) {
        table.style.height = "auto";
      }

      const bodyTop = tbody.getBoundingClientRect().top;
      const bottomInset = getAncestorBottomInset(card);
      const paginationHeight =
        refs.paginationRef.current?.getBoundingClientRect().height ?? 0;

      const dataRows = tbody.querySelectorAll<HTMLTableRowElement>(
        "tr[data-row='true']"
      );
      let rowHeight = estimatedRowHeight;
      if (dataRows.length >= 2) {
        const measured = dataRows[0].getBoundingClientRect().height;
        if (measured > 0) rowHeight = measured;
      } else if (dataRows.length === 1) {
        const measured = dataRows[0].getBoundingClientRect().height;
        if (measured > 0) rowHeight = measured + 1;
      }

      if (table) {
        table.style.height = prevTableHeight;
      }

      const next = calculateRowCount({
        viewportHeight: window.innerHeight,
        bodyTop,
        bottomInset,
        paginationHeight,
        rowHeight,
        minRows,
        maxRows,
      });

      setRowCount((prev) => (prev === next ? prev : next));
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
      if (refs.cardRef.current) {
        observer.observe(refs.cardRef.current);
        if (refs.cardRef.current.parentElement) {
          observer.observe(refs.cardRef.current.parentElement);
        }
      }
      if (refs.tbodyRef.current) observer.observe(refs.tbodyRef.current);
      if (refs.paginationRef.current) {
        observer.observe(refs.paginationRef.current);
      }
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [
    enabled,
    estimatedRowHeight,
    minRows,
    maxRows,
    dataLength,
    refs.cardRef,
    refs.tbodyRef,
    refs.paginationRef,
  ]);

  return rowCount;
}
