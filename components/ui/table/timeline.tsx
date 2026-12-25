"use client";

import { Action, type TableAction } from "../action";
import { Empty } from "../empty";
import type { TableColumn } from "../table";

export type MobileTableTimelineProps<T extends { id: string }> = {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  skeletonRows?: number;
  emptyMessage?: string;
  actions?: (row: T) => TableAction[];
  dotClassName?: (row: T) => string;
};

export function MobileTableTimeline<T extends { id: string }>({
  data,
  columns,
  loading = false,
  skeletonRows = 5,
  emptyMessage = "ไม่พบข้อมูล",
  actions,
  dotClassName,
}: MobileTableTimelineProps<T>) {
  if (loading) {
    return (
      <div className="p-3.5" aria-busy="true">
        <div className="space-y-4 border-l border-neutral-800 pl-4">
          {Array.from({ length: skeletonRows }).map((_, idx) => (
            <div key={`mobile-timeline-skel-${idx}`} className="relative space-y-1.5">
              <span className="absolute -left-[21px] top-1 size-2 rounded-full bg-neutral-700" />
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-neutral-800/80" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-neutral-800/60" />
            </div>
          ))}
        </div>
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

  const headCol = columns[0];
  const tailCol = columns.length >= 2 ? columns[columns.length - 1] : undefined;
  const middleCols = columns.length > 2 ? columns.slice(1, -1) : [];

  return (
    <div className="p-3.5">
      <ul className="relative space-y-3.5 pl-5 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-neutral-800 before:content-['']">
        {data.map((row) => {
          const dotColor = dotClassName ? dotClassName(row) : "bg-neutral-500";
          const rowActions = actions ? actions(row) : [];
          return (
            <li
              key={row.id}
              data-row="true"
              className="relative space-y-1.5 text-xs"
            >
              <span
                aria-hidden="true"
                className={`absolute top-1.5 -left-5 size-2.5 rounded-full ring-2 ring-neutral-950 ${dotColor}`}
              />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 text-neutral-100">
                  {headCol ? headCol.cell(row) : row.id}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {tailCol && (
                    <div className="text-right text-[11px] text-neutral-400">
                      {tailCol.cell(row)}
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

              {middleCols.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800/60 bg-neutral-900/35 px-2.5 py-1.5">
                  {middleCols.map((col) => (
                    <div key={col.key} className="min-w-0">
                      {col.cell(row)}
                    </div>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default MobileTableTimeline;
