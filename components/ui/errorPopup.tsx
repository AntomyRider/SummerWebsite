"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, RefreshCw, Terminal, X } from "lucide-react";
import { Button } from "./button";
import { Tooltip } from "./toolTips";

export type ErrorPopupProps = {
  open: boolean;
  onClose: () => void;
  onRetry?: () => void;
  retrying?: boolean;
  badge?: string;
  title?: string;
  message: string;
  source?: string;
  detail?: string | null;
  closeLabel?: string;
  retryLabel?: string;
};

export function ErrorPopup({
  open,
  onClose,
  onRetry,
  retrying = false,
  badge = "Load Error",
  title = "โหลดข้อมูลไม่สำเร็จ",
  message,
  source,
  detail = null,
  closeLabel = "ปิด",
  retryLabel = "ลองใหม่",
}: ErrorPopupProps) {
  const titleId = useId();
  const messageId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCopy = async () => {
    const lines = [
      `[${badge}] ${title}`,
      source ? `Source: ${source}` : null,
      `Message: ${message}`,
      detail ? `Detail:\n${detail}` : null,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950 p-0 text-neutral-100 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      {/* Top Next.js-inspired accent bar matching Summer Hub palette */}
      <div
        aria-hidden="true"
        className="h-0.5 w-full bg-gradient-to-r from-red-500 via-orange-500/80 to-transparent"
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-neutral-800/90 bg-neutral-950 px-5 pt-4 pb-3.5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-red-400">
              <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
              {badge}
            </span>
            {source && (
              <span className="truncate font-mono text-[11px] text-neutral-500">
                {source}
              </span>
            )}
          </div>
          <h2
            id={titleId}
            className="text-base font-semibold tracking-tight text-neutral-50"
          >
            {title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Tooltip content={copied ? "คัดลอกแล้ว" : "คัดลอกรายละเอียด"}>
            <button
              type="button"
              aria-label="คัดลอกรายละเอียดข้อผิดพลาด"
              onClick={() => void handleCopy()}
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100 focus-visible:outline-2 focus-visible:outline-neutral-300"
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </Tooltip>

          <Tooltip content="ปิดหน้าต่าง" side="left">
            <button
              type="button"
              aria-label="ปิดหน้าต่างข้อผิดพลาด"
              onClick={onClose}
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Code-frame style error body */}
      <div className="space-y-3 px-5 py-4">
        <p
          id={messageId}
          className="text-sm leading-relaxed wrap-anywhere text-neutral-200"
        >
          {message}
        </p>

        <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900/75">
          <div className="flex items-center gap-2 border-b border-neutral-800/80 bg-neutral-900 px-3 py-1.5 font-mono text-[11px] text-neutral-400">
            <Terminal className="size-3 shrink-0 text-red-400" aria-hidden="true" />
            <span className="truncate">{source ?? "Summer Hub"}</span>
          </div>
          <pre className="max-h-44 overflow-auto px-3 py-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-red-300/95">
            {detail || message}
          </pre>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800/90 bg-neutral-950 px-5 py-3">
        <span className="text-[11px] text-neutral-500">
          กด Esc เพื่อปิดหน้าต่างนี้
        </span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            {closeLabel}
          </Button>
          {onRetry && (
            <Button
              variant="primary"
              size="sm"
              loading={retrying}
              onClick={onRetry}
            >
              {!retrying && (
                <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{retryLabel}</span>
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}

export type LoadErrorStateProps = {
  error: string;
  source?: string;
  title?: string;
  detail?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
};

/**
 * Combines the Next.js-inspired ErrorPopup with a quiet fallback block
 * so users still see a clear retry trigger after dismissing the overlay.
 */
export function LoadErrorState({
  error,
  source,
  title = "โหลดข้อมูลไม่สำเร็จ",
  detail = null,
  onRetry,
  retrying = false,
  className = "",
}: LoadErrorStateProps) {
  const [dismissedError, setDismissedError] = useState<string | null>(null);
  const open = dismissedError !== error;

  const handleRetry = onRetry
    ? () => {
        setDismissedError(null);
        onRetry();
      }
    : undefined;

  return (
    <>
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-3xl border border-neutral-800 bg-neutral-950 px-6 py-12 text-center ${className}`}
      >
        <span className="flex size-10 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-400">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium text-neutral-100">{title}</p>
          <p className="max-w-sm text-xs text-neutral-400">{error}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDismissedError(null)}
          >
            ดูรายละเอียด
          </Button>
          {handleRetry && (
            <Button
              variant="primary"
              size="sm"
              loading={retrying}
              onClick={handleRetry}
            >
              {!retrying && (
                <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>ลองใหม่</span>
            </Button>
          )}
        </div>
      </div>

      <ErrorPopup
        open={open}
        onClose={() => setDismissedError(error)}
        onRetry={handleRetry}
        retrying={retrying}
        title={title}
        message={error}
        source={source}
        detail={detail}
      />
    </>
  );
}

export default ErrorPopup;
