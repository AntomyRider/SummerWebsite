"use client";

import { Action, type TableAction } from "../action";
import { Empty } from "../empty";
import type { TableColumn } from "../table";

export type MobileTableCardProps<T extends { id: string }> = {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  skeletonRows?: number;
  emptyMessage?: string;
  actions?: (row: T) => TableAction[];
};

export function MobileTableCard<T extends { id: string }>({
  data,
  columns,
  loading = false,
  skeletonRows = 4,
  emptyMessage = "ไม่พบข้อมูล",
  actions,
}: MobileTableCardProps<T>) {
  if (loading) {
    return (
      <div className="space-y-2.5 p-3" aria-busy="true">
        {Array.from({ length: skeletonRows }).map((_, idx) => (
          <div
            key={`mobile-card-skel-${idx}`}
            className="space-y-2.5 rounded-2xl border border-neutral-800/80 bg-neutral-900/35 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-800/80" />
              <div className="h-5 w-16 animate-pulse rounded-full bg-neutral-800/80" />
            </div>
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-neutral-800/60" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-neutral-800/60" />
          </div>
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex min-h-48 items-center justify-center p-4">
        <Empty title={emptyMessage} />
      </div>
    );
  }

  const [primaryCol, ...detailCols] = columns;

  return (
    <div className="space-y-2.5 p-3">
      {data.map((row) => {
        const rowActions = actions ? actions(row) : [];
        return (
          <article
            key={row.id}
            data-row="true"
            className="rounded-2xl border border-neutral-800/80 bg-neutral-900/35 p-3 text-xs"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1 font-medium text-neutral-100">
                {primaryCol ? primaryCol.cell(row) : row.id}
              </div>
              {actions && (
                <div className="shrink-0">
                  <Action
                    actions={rowActions}
                    label={`จัดการรายการ ${row.id}`}
                  />
                </div>
              )}
            </div>

            {detailCols.length > 0 && (
              <dl className="mt-2.5 space-y-2 border-t border-neutral-800/70 pt-2.5">
                {detailCols.map((col) => (
                  <div
                    key={col.key}
                    className="flex items-center justify-between gap-3"
                  >
                    <dt className="shrink-0 text-[11px] text-neutral-500">
                      {col.header}
                    </dt>
                    <dd className="min-w-0 text-right text-neutral-200">
                      {col.cell(row)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default MobileTableCard;
