"use client";

import { useEffect, useRef } from "react";

export type CountProps = {
  /** Target numeric value */
  value: number;
  /** Animation duration in ms (default: 650) */
  duration?: number;
  /** Custom formatter for the displayed number */
  format?: (value: number) => string;
  /** Decimal places used when `format` is not provided */
  decimals?: number;
  /** Locale used when `format` is not provided (default: "th-TH") */
  locale?: string;
  /** Optional prefix when `format` is not provided */
  prefix?: string;
  /** Optional suffix when `format` is not provided */
  suffix?: string;
  /** Start from 0 on initial mount (default: true) */
  fromZeroOnMount?: boolean;
  className?: string;
};

function easeOutQuart(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(1 - t, 4);
}

function defaultFormat(
  val: number,
  decimals: number,
  locale: string,
  prefix: string,
  suffix: string
): string {
  const safe = Number.isFinite(val) ? val : 0;
  const formatted = safe.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${prefix}${formatted}${suffix}`;
}

export function Count({
  value,
  duration = 900,
  format,
  decimals = 0,
  locale = "th-TH",
  prefix = "",
  suffix = "",
  fromZeroOnMount = true,
  className = "",
}: CountProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const displayValueRef = useRef<number>(fromZeroOnMount ? 0 : value);
  const formatRef = useRef(format);

  useEffect(() => {
    formatRef.current = format;
  }, [format]);

  const initialText = format
    ? format(value)
    : defaultFormat(value, decimals, locale, prefix, suffix);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const target = Number.isFinite(value) ? value : 0;
    const from = displayValueRef.current;

    const renderText = (n: number) => {
      displayValueRef.current = n;
      el.textContent = formatRef.current
        ? formatRef.current(n)
        : defaultFormat(n, decimals, locale, prefix, suffix);
    };

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion || duration <= 0 || from === target) {
      renderText(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeOutQuart(progress);
      const current = from + (target - from) * eased;

      if (progress < 1) {
        renderText(current);
        rafId = window.requestAnimationFrame(tick);
      } else {
        renderText(target);
      }
    };

    renderText(from);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [value, duration, decimals, locale, prefix, suffix]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {initialText}
    </span>
  );
}

export default Count;
