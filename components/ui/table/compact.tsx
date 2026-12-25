"use client";

import { Action, type TableAction } from "../action";
import { Empty } from "../empty";
import type { TableColumn } from "../table";

export type MobileTableCompactProps<T extends { id: string }> = {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  skeletonRows?: number;
  emptyMessage?: string;
  actions?: (row: T) => TableAction[];
};

export function MobileTableCompact<T extends { id: string }>({
  data,
  columns,
  loading = false,
  skeletonRows = 5,
  emptyMessage = "ไม่พบข้อมูล",
  actions,
}: MobileTableCompactProps<T>) {
  if (loading) {
    return (
      <div className="divide-y divide-neutral-800/70" aria-busy="true">
        {Array.from({ length: skeletonRows }).map((_, idx) => (
          <div
            key={`mobile-compact-skel-${idx}`}
            className="flex items-center justify-between gap-3 px-3.5 py-3"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-neutral-800/80" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-neutral-800/60" />
            </div>
            <div className="space-y-1.5 text-right">
              <div className="ml-auto h-3.5 w-16 animate-pulse rounded bg-neutral-800/80" />
              <div className="ml-auto h-3 w-12 animate-pulse rounded bg-neutral-800/60" />
            </div>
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

  const leftTopCol = columns[0];
  const rightTopCol =
    columns.length >= 2 ? columns[columns.length - 1] : undefined;
  const leftSubCol = columns.length >= 3 ? columns[1] : undefined;
  const rightSubCol =
    columns.length >= 4 ? columns[columns.length - 2] : undefined;
  const extraCols = columns.length > 4 ? columns.slice(2, -2) : [];

  return (
    <div className="divide-y divide-neutral-800/70">
      {data.map((row) => {
        const rowActions = actions ? actions(row) : [];
        return (
          <div
            key={row.id}
            data-row="true"
            className="px-3.5 py-2.5 text-xs transition-colors hover:bg-neutral-900/50"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="min-w-0 font-medium text-neutral-100">
                  {leftTopCol ? leftTopCol.cell(row) : row.id}
                </div>
                {leftSubCol && (
                  <div className="min-w-0 text-[11px] text-neutral-400">
                    {leftSubCol.cell(row)}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {(rightTopCol || rightSubCol) && (
                  <div className="space-y-0.5 text-right">
                    {rightTopCol && (
                      <div className="flex justify-end text-neutral-100">
                        {rightTopCol.cell(row)}
                      </div>
                    )}
                    {rightSubCol && (
                      <div className="flex justify-end text-[11px] text-neutral-400">
                        {rightSubCol.cell(row)}
                      </div>
                    )}
                  </div>
                )}

                {actions && (
                  <Action
                    actions={rowActions}
                    label={`จัดการรายการ ${row.id}`}
                  />
                )}
              </div>
            </div>

            {extraCols.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500">
                {extraCols.map((col) => (
                  <span key={col.key} className="inline-flex items-center gap-1">
                    <span>{col.header}:</span>
                    <span className="text-neutral-300">{col.cell(row)}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default MobileTableCompact;
