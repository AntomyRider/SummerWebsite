"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Tooltip } from "./toolTips";

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
] as const;

const THAI_WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"] as const;

const THAI_DISPLAY_FORMATTER = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type PopoverPosition = {
  top: number;
  left: number;
  openUp: boolean;
};

export type DatePickerProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  error?: string | null;
  disabled?: boolean;
  includeTime?: boolean;
  clearable?: boolean;
  className?: string;
};

function parseDateValue(value: string): Date | null {
  if (!value.trim()) return null;
  const datePart = value.split("T")[0];
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return null;
  const timePart = value.includes("T") ? value.split("T")[1] : "";
  const [hh = 23, mm = 59] = timePart
    ? timePart.split(":").map((n) => Number.parseInt(n, 10))
    : [0, 0];
  const date = new Date(
    y,
    m - 1,
    d,
    Number.isFinite(hh) ? hh : 0,
    Number.isFinite(mm) ? mm : 0
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function pad2(num: number): string {
  return String(num).padStart(2, "0");
}

function formatIsoValue(
  date: Date,
  includeTime: boolean,
  hour: number,
  minute: number
): string {
  const ymd = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )}`;
  if (!includeTime) return ymd;
  return `${ymd}T${pad2(hour)}:${pad2(minute)}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "เลือกวันที่...",
  ariaLabel,
  error = null,
  disabled = false,
  includeTime = false,
  clearable = true,
  className = "",
}: DatePickerProps) {
  const popoverId = useId();
  const errorId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const selectedDate = useMemo(() => parseDateValue(value), [value]);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const [today, setToday] = useState<Date | null>(null);
  const [viewYear, setViewYear] = useState(
    () => selectedDate?.getFullYear() ?? 2026
  );
  const [viewMonth, setViewMonth] = useState(
    () => selectedDate?.getMonth() ?? 0
  );

  const currentHour = selectedDate?.getHours() ?? 23;
  const currentMinute = selectedDate?.getMinutes() ?? 59;

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const panelWidth = 280;
    const estimatedHeight = includeTime ? 356 : 310;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const maxLeft = Math.max(8, window.innerWidth - panelWidth - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);

    setPortalTarget(trigger.closest("dialog") ?? document.body);
    setPosition({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = () => updatePosition();

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, includeTime]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ date: Date; inMonth: boolean }> = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({
        date: new Date(viewYear, viewMonth - 1, prevMonthDays - i),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        date: new Date(viewYear, viewMonth, d),
        inMonth: true,
      });
    }
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        date: new Date(viewYear, viewMonth + 1, d),
        inMonth: false,
      });
    }
    return cells;
  }, [viewMonth, viewYear]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDate = (date: Date) => {
    onChange(formatIsoValue(date, includeTime, currentHour, currentMinute));
    if (!includeTime) {
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  const handleTimeChange = (type: "hour" | "minute", raw: string) => {
    const base = selectedDate ?? new Date(viewYear, viewMonth, 1);
    const num = Number.parseInt(raw.replace(/\D/g, ""), 10);
    const clamped = Number.isFinite(num)
      ? type === "hour"
        ? Math.min(23, Math.max(0, num))
        : Math.min(59, Math.max(0, num))
      : 0;
    const h = type === "hour" ? clamped : currentHour;
    const m = type === "minute" ? clamped : currentMinute;
    onChange(formatIsoValue(base, true, h, m));
  };

  const toggleOpen = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const base = selectedDate ?? new Date();
    setToday(new Date());
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    updatePosition();
    setOpen(true);
  };

  const displayLabel = selectedDate
    ? includeTime
      ? `${THAI_DISPLAY_FORMATTER.format(selectedDate)} ${pad2(
          selectedDate.getHours()
        )}:${pad2(selectedDate.getMinutes())}`
      : THAI_DISPLAY_FORMATTER.format(selectedDate)
    : placeholder;

  return (
    <div ref={containerRef} className={`relative w-full space-y-1 ${className}`}>
      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-describedby={error ? errorId : undefined}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? popoverId : undefined}
          onClick={toggleOpen}
          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-full border bg-neutral-900 px-4 py-1.5 text-left text-xs transition-colors focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
            clearable && selectedDate ? "pr-9" : ""
          } ${
            error
              ? "border-red-500/60 focus-visible:border-red-400 focus-visible:ring-red-400/30"
              : "border-neutral-800 hover:border-neutral-700 focus-visible:border-neutral-400 focus-visible:ring-neutral-400/30"
          }`}
        >
          <span
            className={`truncate tabular-nums ${
              selectedDate ? "text-neutral-100" : "text-neutral-500"
            }`}
          >
            {displayLabel}
          </span>
          <Calendar
            className="size-3.5 shrink-0 text-neutral-400"
            aria-hidden="true"
          />
        </button>

        {clearable && selectedDate && !disabled && (
          <Tooltip content="ล้างวันที่" side="top" className="absolute right-8">
            <button
              type="button"
              aria-label="ล้างวันที่"
              onClick={() => onChange("")}
              className="inline-flex size-4 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-800 hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-neutral-300"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </Tooltip>
        )}
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="px-2 text-[10px] leading-tight text-red-400"
        >
          {error}
        </p>
      )}

      {open &&
        position &&
        portalTarget &&
        createPortal(
          <div
            ref={panelRef}
            id={popoverId}
            role="dialog"
            aria-label="เลือกวันที่"
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: 280,
              transform: position.openUp ? "translateY(-100%)" : undefined,
            }}
            className="z-50 space-y-3 rounded-2xl border border-neutral-800 bg-neutral-950 p-3 text-xs shadow-2xl"
          >
            {/* Header: Month / Year */}
            <div className="flex items-center justify-between gap-2">
              <Tooltip content="เดือนก่อนหน้า" side="top">
                <button
                  type="button"
                  aria-label="เดือนก่อนหน้า"
                  onClick={goPrevMonth}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                </button>
              </Tooltip>

              <span className="font-medium text-neutral-100 tabular-nums">
                {THAI_MONTHS[viewMonth]} {viewYear + 543}
              </span>

              <Tooltip content="เดือนถัดไป" side="top">
                <button
                  type="button"
                  aria-label="เดือนถัดไป"
                  onClick={goNextMonth}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300"
                >
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </Tooltip>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-neutral-500">
              {THAI_WEEKDAYS.map((day) => (
                <span key={day} className="py-1">
                  {day}
                </span>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map(({ date, inMonth }) => {
                const isSelected = selectedDate
                  ? isSameDay(date, selectedDate)
                  : false;
                const isToday = today ? isSameDay(date, today) : false;
                return (
                  <button
                    key={date.toISOString()}
                    type="button"
                    onClick={() => selectDate(date)}
                    className={`inline-flex h-8 w-full cursor-pointer items-center justify-center rounded-full tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 ${
                      isSelected
                        ? "bg-orange-700 font-medium text-white hover:bg-orange-600"
                        : isToday
                          ? "border border-neutral-600 text-neutral-100 hover:bg-neutral-800"
                          : inMonth
                            ? "text-neutral-200 hover:bg-neutral-800"
                            : "text-neutral-600 hover:bg-neutral-900 hover:text-neutral-400"
                    }`}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            {/* Optional time picker */}
            {includeTime && (
              <div className="flex items-center justify-between gap-2 border-t border-neutral-800 pt-2.5">
                <span className="text-neutral-400">เวลา</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="ชั่วโมง"
                    value={pad2(currentHour)}
                    onChange={(e) => handleTimeChange("hour", e.target.value)}
                    className="h-7 w-10 rounded-full border border-neutral-800 bg-neutral-900 text-center text-xs tabular-nums text-neutral-100 focus:border-neutral-400 focus:outline-none"
                  />
                  <span className="text-neutral-500">:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="นาที"
                    value={pad2(currentMinute)}
                    onChange={(e) => handleTimeChange("minute", e.target.value)}
                    className="h-7 w-10 rounded-full border border-neutral-800 bg-neutral-900 text-center text-xs tabular-nums text-neutral-100 focus:border-neutral-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Footer actions */}
            <div className="flex items-center justify-between gap-2 border-t border-neutral-800 pt-2.5">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  selectDate(now);
                }}
                className="cursor-pointer rounded-full px-2.5 py-1 text-xs text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300"
              >
                วันนี้
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-full bg-neutral-800 px-3 py-1 text-xs text-white transition-colors hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-neutral-300"
              >
                ตกลง
              </button>
            </div>
          </div>,
          portalTarget
        )}
    </div>
  );
}

export default DatePicker;
