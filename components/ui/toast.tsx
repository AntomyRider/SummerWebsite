"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/toolTips";
import { formatCurrencyTH } from "@/lib/initial";
import {
  useToastStore,
  type ToastItem,
  type ToastVariant,
  type TopupToastData,
} from "@/stores/toastStore";

const VARIANT_STYLES: Record<
  ToastVariant,
  { glow: string; bar: string; ping: string }
> = {
  success: {
    glow: "from-emerald-500/18",
    bar: "bg-emerald-500/70",
    ping: "bg-emerald-500/35",
  },
  error: {
    glow: "from-red-500/18",
    bar: "bg-red-500/70",
    ping: "bg-red-500/35",
  },
  warning: {
    glow: "from-amber-500/18",
    bar: "bg-amber-500/70",
    ping: "bg-amber-500/35",
  },
  info: {
    glow: "from-sky-500/18",
    bar: "bg-sky-500/70",
    ping: "bg-sky-500/35",
  },
};

function announceMessage(message: string) {
  if (typeof document === "undefined") return;
  const doc = document as Document & { ariaNotify?: (text: string) => void };
  if (typeof doc.ariaNotify === "function") {
    doc.ariaNotify(message);
  }
}

function AnimatedVariantIcon({ variant }: { variant: ToastVariant }) {
  const styles = VARIANT_STYLES[variant];

  if (variant === "success") {
    return (
      <span className="relative flex size-8 shrink-0 items-center justify-center">
        <span
          aria-hidden="true"
          className={`toast-ring-ping absolute inset-0.5 rounded-full ${styles.ping}`}
        />
        <svg
          viewBox="0 0 28 28"
          className="relative size-8 overflow-visible"
          aria-hidden="true"
        >
          <circle
            cx="14"
            cy="14"
            r="10.5"
            fill="#10b981"
            className="toast-icon-pop"
            style={{ transformOrigin: "center" }}
          />
          <path
            d="M9.4 14.3l3.1 3.1 6.2-6.6"
            fill="none"
            stroke="#0a0a0a"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="toast-icon-draw"
          />
        </svg>
      </span>
    );
  }

  if (variant === "error") {
    return (
      <span className="relative flex size-8 shrink-0 items-center justify-center">
        <span
          aria-hidden="true"
          className={`toast-ring-ping absolute inset-0.5 rounded-full ${styles.ping}`}
        />
        <svg
          viewBox="0 0 28 28"
          className="toast-icon-shake relative size-8 overflow-visible"
          aria-hidden="true"
        >
          <circle
            cx="14"
            cy="14"
            r="10.5"
            fill="rgb(239 68 68 / 0.14)"
          />
          <circle
            cx="14"
            cy="14"
            r="10.5"
            fill="none"
            stroke="#f87171"
            strokeWidth="1.9"
            className="toast-ring-draw"
          />
          <path
            d="M10.5 10.5l7 7M17.5 10.5l-7 7"
            fill="none"
            stroke="#f87171"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="toast-icon-draw"
          />
        </svg>
      </span>
    );
  }

  if (variant === "warning") {
    return (
      <span className="relative flex size-8 shrink-0 items-center justify-center">
        <span
          aria-hidden="true"
          className={`toast-ring-ping absolute inset-0.5 rounded-full ${styles.ping}`}
        />
        <svg
          viewBox="0 0 28 28"
          className="toast-icon-bounce relative size-8 overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M14 4.2l10 17.6a1.4 1.4 0 0 1-1.2 2.1H5.2a1.4 1.4 0 0 1-1.2-2.1L14 4.2z"
            fill="rgb(245 158 11 / 0.15)"
            stroke="#fbbf24"
            strokeWidth="1.8"
            strokeLinejoin="round"
            className="toast-ring-draw"
            style={{ transform: "none" }}
          />
          <path
            d="M14 10.2v5.4"
            stroke="#fbbf24"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="14" cy="19.2" r="1.2" fill="#fbbf24" />
        </svg>
      </span>
    );
  }

  return (
    <span className="relative flex size-8 shrink-0 items-center justify-center">
      <span
        aria-hidden="true"
        className={`toast-ring-ping absolute inset-0.5 rounded-full ${styles.ping}`}
      />
      <svg
        viewBox="0 0 28 28"
        className="relative size-8 overflow-visible"
        aria-hidden="true"
      >
        <circle cx="14" cy="14" r="10.5" fill="rgb(56 189 248 / 0.14)" />
        <circle
          cx="14"
          cy="14"
          r="10.5"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.9"
          className="toast-ring-draw"
        />
        <path
          d="M14 12.8v5.5"
          stroke="#38bdf8"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="toast-icon-draw"
        />
        <circle
          cx="14"
          cy="9.4"
          r="1.25"
          fill="#38bdf8"
          className="toast-icon-pop"
          style={{ transformOrigin: "center" }}
        />
      </svg>
    </span>
  );
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.duration);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (paused || item.duration <= 0) return;

    startTimeRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, Math.max(0, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startTimeRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [item.duration, item.id, onDismiss, paused]);

  const styles = VARIANT_STYLES[item.variant];

  return (
    <div
      role={item.variant === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      className="toast-item pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950/95 text-xs shadow-2xl backdrop-blur-md"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${styles.glow} via-transparent to-transparent`}
      />

      <div className="relative flex items-start gap-3 p-3.5">
        <AnimatedVariantIcon variant={item.variant} />

        <div className="min-w-0 flex-1 space-y-0.5 pt-0.5">
          <p className="font-semibold text-neutral-100">{item.title}</p>
          {item.description && (
            <p className="wrap-anywhere text-neutral-400">{item.description}</p>
          )}
        </div>

        <Tooltip content="ปิดการแจ้งเตือน" side="left">
          <button
            type="button"
            aria-label="ปิดการแจ้งเตือน"
            onClick={() => onDismiss(item.id)}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-800 hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>

      {item.duration > 0 && (
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-neutral-900"
        >
          <div
            className={`toast-progress-bar h-full w-full ${styles.bar}`}
            style={{
              animationDuration: `${item.duration}ms`,
              animationPlayState: paused ? "paused" : "running",
            }}
          />
        </div>
      )}
    </div>
  );
}

function TopupSuccessOverlay({
  data,
  onClose,
}: {
  data: TopupToastData;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) {
      const id = window.requestAnimationFrame(() => setExpanded(true));
      return () => window.cancelAnimationFrame(id);
    }

    const timer = window.setTimeout(() => {
      window.requestAnimationFrame(() => setExpanded(true));
    }, 780);

    return () => window.clearTimeout(timer);
  }, [data.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const feeNum = Number(data.feeAmount ?? 0);
  const hasFee = Number.isFinite(feeNum) && feeNum > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="เติมเงินสำเร็จ"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={onClose}
        className="topup-overlay-backdrop absolute inset-0 bg-black/70 backdrop-blur-xs"
      />

      <div
        className={`topup-smooth-card relative z-10 flex flex-col items-center border border-neutral-800 bg-neutral-950 shadow-2xl ${
          expanded ? "is-expanded" : ""
        }`}
      >
        <div className="relative flex size-[68px] shrink-0 items-center justify-center">
          <span className="topup-ping-anim pointer-events-none absolute inset-1 rounded-full bg-emerald-500/35" />
          <span className="topup-halo-anim pointer-events-none absolute inset-0 rounded-full bg-emerald-500/30" />
          <svg
            viewBox="0 0 68 68"
            className="size-[68px] overflow-visible"
            aria-hidden="true"
          >
            <circle
              cx="34"
              cy="34"
              r="28"
              fill="none"
              stroke="rgb(16 185 129 / 0.2)"
              strokeWidth="3.2"
            />
            <circle
              cx="34"
              cy="34"
              r="28"
              fill="none"
              stroke="#10b981"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="topup-arc-anim"
            />
            <circle
              cx="34"
              cy="34"
              r="26"
              fill="#10b981"
              className="topup-fill-anim"
            />
            <path
              d="M23 34.5l7.5 7.5 14.5-16"
              fill="none"
              stroke="#0a0a0a"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="topup-check-anim"
            />
          </svg>
        </div>

        <div className="topup-expand-grid">
          <div className="topup-expand-inner space-y-4 text-center">
            <div className="space-y-1">
              <p className="text-xs font-medium text-neutral-400">
                เติมเงินสำเร็จ
              </p>
              <p className="text-3xl font-bold tabular-nums text-emerald-400">
                +{formatCurrencyTH(data.amount)}
              </p>
            </div>

            <div className="space-y-2 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-3.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-neutral-400">ช่องทาง</span>
                <span className="font-medium text-neutral-100">
                  {data.channel ?? "TrueMoney Wallet"}
                </span>
              </div>

              {data.senderName && (
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">ผู้ส่ง</span>
                  <span className="truncate font-medium text-neutral-100">
                    {data.senderName}
                  </span>
                </div>
              )}

              {hasFee ? (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-400">ยอดซอง</span>
                    <span className="tabular-nums text-neutral-200">
                      {formatCurrencyTH(data.grossAmount ?? data.amount)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-400">
                      ค่าธรรมเนียม ({data.feePercent ?? "0.00"}%)
                    </span>
                    <span className="tabular-nums text-red-400">
                      -{formatCurrencyTH(data.feeAmount ?? "0.00")}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">ค่าธรรมเนียม</span>
                  <span className="text-emerald-400">ฟรี 0%</span>
                </div>
              )}

              <div className="flex justify-between gap-2 border-t border-neutral-800 pt-2">
                <span className="text-neutral-400">ยอดคงเหลือ</span>
                <span className="font-semibold tabular-nums text-neutral-100">
                  {formatCurrencyTH(data.balance)}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={onClose}
              className="w-full"
            >
              ตกลง
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Toaster() {
  const { toasts, topupModal, dismiss, closeTopup } = useToastStore();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const announcedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const supportsPopover =
      typeof HTMLElement !== "undefined" &&
      Object.hasOwn(HTMLElement.prototype, "popover");

    if (supportsPopover) {
      try {
        if (toasts.length > 0) {
          if (!el.matches(":popover-open")) el.showPopover();
        } else if (el.matches(":popover-open")) {
          el.hidePopover();
        }
      } catch {
        // Safe no-op if popover state changes concurrently
      }
    }

    for (const item of toasts) {
      if (!announcedIdsRef.current.has(item.id)) {
        announcedIdsRef.current.add(item.id);
        announceMessage(
          item.description ? `${item.title}. ${item.description}` : item.title
        );
      }
    }
  }, [toasts]);

  const latestToast = toasts[toasts.length - 1];

  return (
    <>
      <div
        ref={popoverRef}
        popover="manual"
        role="region"
        aria-label="การแจ้งเตือน"
        className="toast-popover pointer-events-none fixed inset-auto right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>

      {/* Hidden live region fallback for browsers without ariaNotify() */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {latestToast
          ? latestToast.description
            ? `${latestToast.title}. ${latestToast.description}`
            : latestToast.title
          : ""}
      </div>

      {topupModal && (
        <TopupSuccessOverlay
          key={topupModal.id}
          data={topupModal}
          onClose={closeTopup}
        />
      )}
    </>
  );
}

export default Toaster;
