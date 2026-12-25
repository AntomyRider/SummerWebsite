"use client";

import { useRef, useState, type ReactNode } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { useAutoRowCount } from "@/lib/rowCalculate";
import { Action, type TableAction } from "./action";
import { Button } from "./button";
import { Empty } from "./empty";
import { ErrorPopup } from "./errorPopup";
import { Filter, type FilterOption } from "./filter";
import { Pagination } from "./pagination";
import { Search } from "./search";
import { MobileTableCard } from "./table/card";
import { MobileTableCompact } from "./table/compact";
import { MobileTableTimeline } from "./table/timeline";

export type { TableAction };
export type MobileTableView = "card" | "compact" | "timeline";

export type TableColumn<T> = {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  className?: string;
  cell: (row: T) => ReactNode;
};

export type DataTableProps<T extends { id: string }> = {
  data: T[];
  columns: TableColumn<T>[];
  ariaLabel: string;
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  emptyMessage?: string;
  skeletonRows?: number;

  // Toolbar: Search
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;

  // Toolbar: Filter
  filterOptions?: FilterOption[];
  filterValue?: string;
  onFilterChange?: (value: string) => void;
  filterLabel?: string;
  filterDefaultValue?: string;

  // Toolbar: Actions
  onRefresh?: () => void;
  refreshLabel?: string;
  onCreate?: () => void;
  createLabel?: string;

  // Row Actions (1 inline, > 1 collapsed into "..." dropdown)
  actions?: (row: T) => TableAction[];
  actionsHeader?: string;

  // Mobile layout variant (< md breakpoint)
  mobileView?: MobileTableView;
  mobileDotClassName?: (row: T) => string;

  // Pagination (auto-calculates rows to fit viewport when pageSize is omitted)
  showPagination?: boolean;
  page?: number;
  pageSize?: number;
  autoPageSize?: boolean;
  estimatedRowHeight?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;

  className?: string;
};

const ALIGN_CLASSES: Record<"left" | "center" | "right", string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export function DataTable<T extends { id: string }>({
  data,
  columns,
  ariaLabel,
  loading = false,
  refreshing = false,
  error = null,
  emptyMessage = "ไม่พบข้อมูล",
  skeletonRows = 5,

  searchValue,
  onSearchChange,
  searchPlaceholder = "ค้นหา...",

  filterOptions,
  filterValue,
  onFilterChange,
  filterLabel = "ตัวกรอง",
  filterDefaultValue = "all",

  onRefresh,
  refreshLabel = "รีเฟรช",
  onCreate,
  createLabel = "สร้าง",

  actions,
  actionsHeader = "จัดการ",

  mobileView = "card",
  mobileDotClassName,

  showPagination = true,
  page: controlledPage,
  pageSize: explicitPageSize,
  autoPageSize = true,
  estimatedRowHeight = 53,
  totalItems: controlledTotalItems,
  onPageChange,

  className = "",
}: DataTableProps<T>) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const tbodyRef = useRef<HTMLTableSectionElement | null>(null);
  const paginationRef = useRef<HTMLDivElement | null>(null);

  const useAuto = showPagination && autoPageSize && explicitPageSize === undefined;
  const calculatedPageSize = useAutoRowCount(
    { cardRef, tbodyRef, paginationRef },
    {
      enabled: useAuto,
      estimatedRowHeight,
      dataLength: data.length,
    }
  );
  const pageSize = explicitPageSize ?? (useAuto ? calculatedPageSize : 10);

  const [internalPage, setInternalPage] = useState(1);
  const [dismissedError, setDismissedError] = useState<string | null>(null);
  const showErrorPopup = Boolean(error) && dismissedError !== error;
  const isControlledPagination =
    typeof controlledPage === "number" && typeof onPageChange === "function";

  const totalItems = isControlledPagination
    ? (controlledTotalItems ?? data.length)
    : data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const rawPage = isControlledPagination ? controlledPage : internalPage;
  const currentPage = Math.min(Math.max(1, rawPage), totalPages);
  const handlePageChange = isControlledPagination ? onPageChange : setInternalPage;

  const visibleData = isControlledPagination || !showPagination
    ? data
    : data.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const isFullPage =
    showPagination && !loading && pageSize > 0 && visibleData.length >= pageSize;

  const hasSearch = onSearchChange !== undefined && searchValue !== undefined;
  const hasFilter =
    Boolean(filterOptions?.length) &&
    onFilterChange !== undefined &&
    filterValue !== undefined;
  const hasToolbar = hasSearch || hasFilter || Boolean(onRefresh) || Boolean(onCreate);
  const totalColumns = columns.length + (actions ? 1 : 0);

  return (
    <div
      ref={cardRef}
      className={`flex min-h-0 flex-1 flex-col rounded-3xl border border-neutral-800 bg-neutral-950 ${className}`}
    >
      {hasToolbar && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-neutral-800 px-3 py-2.5 sm:px-4">
          {hasSearch && (
            <div className="w-full sm:w-auto">
              <Search
                value={searchValue}
                onChange={onSearchChange}
                placeholder={searchPlaceholder}
                ariaLabel={searchPlaceholder}
              />
            </div>
          )}

          <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:flex-1">
            {hasFilter && filterOptions && (
              <Filter
                options={filterOptions}
                value={filterValue}
                onChange={onFilterChange}
                label={filterLabel}
                defaultValue={filterDefaultValue}
              />
            )}

            <div className="ml-auto flex items-center gap-2">
              {onRefresh && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loading || refreshing}
                  onClick={onRefresh}
                >
                  <RefreshCw
                    className={`size-3.5 shrink-0 ${
                      loading || refreshing ? "animate-spin" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>{refreshLabel}</span>
                </Button>
              )}
              {onCreate && (
                <Button variant="primary" size="sm" onClick={onCreate}>
                  <Plus className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{createLabel}</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <ErrorPopup
          open={showErrorPopup}
          onClose={() => setDismissedError(error)}
          onRetry={
            onRefresh
              ? () => {
                  setDismissedError(null);
                  onRefresh();
                }
              : undefined
          }
          retrying={loading || refreshing}
          source={ariaLabel}
          message={error}
        />
      )}

      {/* Mobile view (< md): Card / Compact / Timeline */}
      <div
        role="region"
        aria-label={ariaLabel}
        className={`min-h-0 flex-1 overflow-y-auto md:hidden ${
          showPagination
            ? ""
            : !hasToolbar && !error
              ? "rounded-xl"
              : "rounded-b-xl"
        }`}
      >
        {mobileView === "compact" ? (
          <MobileTableCompact
            data={visibleData}
            columns={columns}
            loading={loading}
            skeletonRows={skeletonRows}
            emptyMessage={emptyMessage}
            actions={actions}
          />
        ) : mobileView === "timeline" ? (
          <MobileTableTimeline
            data={visibleData}
            columns={columns}
            loading={loading}
            skeletonRows={skeletonRows}
            emptyMessage={emptyMessage}
            actions={actions}
            dotClassName={mobileDotClassName}
          />
        ) : (
          <MobileTableCard
            data={visibleData}
            columns={columns}
            loading={loading}
            skeletonRows={skeletonRows}
            emptyMessage={emptyMessage}
            actions={actions}
          />
        )}
      </div>

      {/* Desktop view (md+): Standard scrollable table */}
      <div
        role="region"
        tabIndex={0}
        aria-label={ariaLabel}
        className={`hidden min-h-0 flex-1 overflow-auto focus-visible:outline-2 focus-visible:outline-neutral-300 md:block ${
          showPagination
            ? ""
            : !hasToolbar && !error
              ? "rounded-xl"
              : "rounded-b-xl"
        }`}
      >
        <table
          className={`w-full min-w-[600px] border-collapse text-left text-xs ${
            isFullPage || (!loading && visibleData.length === 0) ? "h-full" : ""
          }`}
        >
          <thead className="sticky top-0 z-10 border-b border-neutral-500 bg-neutral-950  text-neutral-400 backdrop-blur-xs">
            <tr className="h-px">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-2.5 font-medium whitespace-nowrap ${
                    ALIGN_CLASSES[col.align ?? "left"]
                  } ${col.className ?? ""}`}
                >
                  {col.header}
                </th>
              ))}
              {actions && (
                <th
                  scope="col"
                  className="px-4 py-2.5 text-right font-medium whitespace-nowrap"
                >
                  {actionsHeader}
                </th>
              )}
            </tr>
          </thead>

          <tbody ref={tbodyRef} className="divide-y divide-neutral-800/70">
            {loading ? (
              Array.from({ length: useAuto ? pageSize : skeletonRows }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`}>
                  {Array.from({ length: totalColumns }).map((__, colIdx) => (
                    <td key={`skeleton-${rowIdx}-${colIdx}`} className="px-4 py-2.5">
                      <div className="h-4 w-full max-w-36 animate-pulse rounded bg-neutral-800/70" />
                    </td>
                  ))}
                </tr>
              ))
            ) : visibleData.length === 0 ? (
              <tr className="h-full">
                <td colSpan={totalColumns} className="p-0 align-middle">
                  <Empty title={emptyMessage} />
                </td>
              </tr>
            ) : (
              visibleData.map((row) => {
                const rowActions = actions ? actions(row) : [];
                return (
                  <tr
                    key={row.id}
                    data-row="true"
                    className="transition-colors hover:bg-neutral-900/50"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 align-middle text-neutral-200 ${
                          ALIGN_CLASSES[col.align ?? "left"]
                        } ${col.className ?? ""}`}
                      >
                        {col.cell(row)}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-4 py-2.5 text-right align-middle whitespace-nowrap">
                        <Action
                          actions={rowActions}
                          label={`จัดการรายการ ${row.id}`}
                        />
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showPagination && (
        <div
          ref={paginationRef}
          className="shrink-0 border-t border-neutral-800 px-4 py-2.5"
        >
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            totalItems={totalItems}
            pageSize={pageSize}
          />
        </div>
      )}
    </div>
  );
}

export default DataTable;
