"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { CircleHelp, Info } from "lucide-react";

export type TooltipSide = "top" | "bottom" | "left" | "right";
export type TooltipAlign = "center" | "start" | "end";

type PlacedPosition = {
  top: number;
  left: number;
  side: TooltipSide;
};

const VIEWPORT_PADDING = 8;
const DEFAULT_OFFSET = 8;

const OPPOSITE_SIDE: Record<TooltipSide, TooltipSide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

function supportsPopoverApi(): boolean {
  return (
    typeof HTMLElement !== "undefined" &&
    Object.hasOwn(HTMLElement.prototype, "popover")
  );
}

function supportsHintPopover(): boolean {
  if (typeof document === "undefined" || !supportsPopoverApi()) return false;
  const probe = document.createElement("div");
  probe.setAttribute("popover", "hint");
  return (probe as HTMLElement & { popover?: string }).popover === "hint";
}

function computeTooltipPosition(
  triggerRect: DOMRect,
  tipRect: DOMRect,
  preferredSide: TooltipSide,
  align: TooltipAlign,
  offset: number
): PlacedPosition {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const fitsOnSide = (side: TooltipSide): boolean => {
    if (side === "top") {
      return triggerRect.top - offset - tipRect.height >= VIEWPORT_PADDING;
    }
    if (side === "bottom") {
      return triggerRect.bottom + offset + tipRect.height <= vh - VIEWPORT_PADDING;
    }
    if (side === "left") {
      return triggerRect.left - offset - tipRect.width >= VIEWPORT_PADDING;
    }
    return triggerRect.right + offset + tipRect.width <= vw - VIEWPORT_PADDING;
  };

  let side = preferredSide;
  if (!fitsOnSide(preferredSide) && fitsOnSide(OPPOSITE_SIDE[preferredSide])) {
    side = OPPOSITE_SIDE[preferredSide];
  }

  let top = 0;
  let left = 0;

  if (side === "top" || side === "bottom") {
    top =
      side === "top"
        ? triggerRect.top - tipRect.height - offset
        : triggerRect.bottom + offset;

    if (align === "start") {
      left = triggerRect.left;
    } else if (align === "end") {
      left = triggerRect.right - tipRect.width;
    } else {
      left = triggerRect.left + (triggerRect.width - tipRect.width) / 2;
    }
  } else {
    left =
      side === "left"
        ? triggerRect.left - tipRect.width - offset
        : triggerRect.right + offset;

    if (align === "start") {
      top = triggerRect.top;
    } else if (align === "end") {
      top = triggerRect.bottom - tipRect.height;
    } else {
      top = triggerRect.top + (triggerRect.height - tipRect.height) / 2;
    }
  }

  const maxLeft = Math.max(VIEWPORT_PADDING, vw - tipRect.width - VIEWPORT_PADDING);
  const maxTop = Math.max(VIEWPORT_PADDING, vh - tipRect.height - VIEWPORT_PADDING);

  return {
    top: Math.min(Math.max(VIEWPORT_PADDING, top), maxTop),
    left: Math.min(Math.max(VIEWPORT_PADDING, left), maxLeft),
    side,
  };
}

type TooltipBaseProps = {
  mode: "tooltip" | "toggletip";
  content: ReactNode;
  children?: ReactNode;
  ariaLabel?: string;
  variant?: "info" | "help";
  side: TooltipSide;
  align: TooltipAlign;
  offset: number;
  openDelay: number;
  closeDelay: number;
  arrow: boolean;
  disabled: boolean;
  focusable?: boolean;
  className: string;
  contentClassName: string;
};

function TooltipBase({
  mode,
  content,
  children,
  ariaLabel,
  variant = "info",
  side,
  align,
  offset,
  openDelay,
  closeDelay,
  arrow,
  disabled,
  focusable = false,
  className,
  contentClassName,
}: TooltipBaseProps) {
  const reactId = useId();
  const tooltipId = `tooltip-${reactId.replace(/:/g, "")}`;
  const isToggletip = mode === "toggletip";

  const triggerSpanRef = useRef<HTMLSpanElement | null>(null);
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [rawOpen, setRawOpen] = useState(false);
  const [placed, setPlaced] = useState<PlacedPosition | null>(null);

  const open = rawOpen && !disabled;

  const getTriggerEl = useCallback((): HTMLElement | null => {
    return isToggletip ? triggerButtonRef.current : triggerSpanRef.current;
  }, [isToggletip]);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const syncPosition = useCallback(() => {
    const triggerEl = getTriggerEl();
    const tipEl = tooltipRef.current;
    if (!triggerEl || !tipEl) return;
    const triggerRect = triggerEl.getBoundingClientRect();
    const tipRect = tipEl.getBoundingClientRect();
    if (tipRect.width === 0 && tipRect.height === 0) return;
    setPlaced(computeTooltipPosition(triggerRect, tipRect, side, align, offset));
  }, [align, getTriggerEl, offset, side]);

  const showNow = useCallback(() => {
    if (disabled) return;
    const tipEl = tooltipRef.current;
    if (!tipEl) return;

    if (supportsPopoverApi()) {
      try {
        if (!tipEl.matches(":popover-open")) {
          tipEl.showPopover();
        }
      } catch {
        // Ignore invalid state transitions
      }
    }
    setRawOpen(true);
  }, [disabled]);

  const hideNow = useCallback(() => {
    clearTimers();
    const tipEl = tooltipRef.current;
    if (tipEl && supportsPopoverApi()) {
      try {
        if (tipEl.matches(":popover-open")) {
          tipEl.hidePopover();
        }
      } catch {
        // Ignore invalid state transitions
      }
    }
    setRawOpen(false);
  }, [clearTimers]);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleOpen = useCallback(() => {
    if (disabled) return;
    cancelClose();
    if (open) return;
    if (openDelay <= 0) {
      showNow();
      return;
    }
    if (openTimerRef.current !== null) return;
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      showNow();
    }, openDelay);
  }, [cancelClose, disabled, open, openDelay, showNow]);

  const scheduleClose = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (!open) return;
    if (closeDelay <= 0) {
      hideNow();
      return;
    }
    if (closeTimerRef.current !== null) return;
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      hideNow();
    }, closeDelay);
  }, [closeDelay, hideNow, open]);

  // Keep open state synced with native Popover API toggle events
  // and switch toggletip from "hint" to "auto" when hint is unsupported.
  useEffect(() => {
    const tipEl = tooltipRef.current;
    if (!tipEl) return;

    const handleBeforeToggle = (e: Event) => {
      const event = e as Event & { newState?: string };
      if (
        isToggletip &&
        event.newState === "open" &&
        !supportsHintPopover() &&
        tipEl.getAttribute("popover") === "hint"
      ) {
        tipEl.setAttribute("popover", "auto");
      }
    };

    const handleToggle = (e: Event) => {
      const event = e as Event & { newState?: string };
      setRawOpen(event.newState === "open");
    };

    tipEl.addEventListener("beforetoggle", handleBeforeToggle);
    tipEl.addEventListener("toggle", handleToggle);
    return () => {
      tipEl.removeEventListener("beforetoggle", handleBeforeToggle);
      tipEl.removeEventListener("toggle", handleToggle);
    };
  }, [isToggletip]);

  // Dismiss on Escape without moving focus or pointer (WCAG 1.4.13)
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        hideNow();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [hideNow, open]);

  // Hide native popover DOM when disabled becomes true (no synchronous setState)
  useEffect(() => {
    if (!disabled) return;
    clearTimers();
    const tipEl = tooltipRef.current;
    if (tipEl && supportsPopoverApi()) {
      try {
        if (tipEl.matches(":popover-open")) {
          tipEl.hidePopover();
        }
      } catch {
        // Ignore invalid state transitions
      }
    }
  }, [clearTimers, disabled]);

  // Viewport-aware positioning with automatic flip and directional arrow sync
  useLayoutEffect(() => {
    if (!open) return;
    syncPosition();

    const handleReposition = () => syncPosition();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, syncPosition]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const popoverAttrs = {
    popover: "hint",
  } as Record<string, string>;

  const buttonPopoverAttrs = {
    popoverTarget: tooltipId,
    popoverTargetAction: "show",
  } as Record<string, string>;

  const tooltipStyle: CSSProperties = placed
    ? {
        top: `${placed.top}px`,
        left: `${placed.left}px`,
      }
    : {
        top: 0,
        left: 0,
        visibility: "hidden",
      };

  const Icon = variant === "help" ? CircleHelp : Info;

  return (
    <>
      {isToggletip ? (
        <button
          ref={triggerButtonRef}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-expanded={open}
          {...buttonPopoverAttrs}
          onPointerEnter={scheduleOpen}
          onPointerLeave={scheduleClose}
          onFocus={scheduleOpen}
          onBlur={(e) => {
            if (!tooltipRef.current?.contains(e.relatedTarget as Node | null)) {
              scheduleClose();
            }
          }}
          className={`inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-800/80 hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-40 ${className}`}
        >
          <Icon className="size-3.5" aria-hidden="true" />
        </button>
      ) : (
        <span
          ref={triggerSpanRef}
          tabIndex={focusable ? 0 : undefined}
          aria-describedby={tooltipId}
          onPointerEnter={scheduleOpen}
          onPointerLeave={scheduleClose}
          onFocus={scheduleOpen}
          onBlur={(e) => {
            if (
              !e.currentTarget.contains(e.relatedTarget as Node | null) &&
              !tooltipRef.current?.contains(e.relatedTarget as Node | null)
            ) {
              scheduleClose();
            }
          }}
          className={`inline-flex align-middle ${
            focusable
              ? "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
              : ""
          } ${className}`}
        >
          {children}
        </span>
      )}

      <div
        ref={tooltipRef}
        id={tooltipId}
        role="tooltip"
        {...popoverAttrs}
        data-side={placed?.side ?? side}
        data-align={align}
        data-anchor-mode="js"
        data-open={open ? "true" : "false"}
        style={tooltipStyle}
        onPointerEnter={cancelClose}
        onPointerLeave={scheduleClose}
        className="tooltip-popover"
      >
        <div
          className={`tooltip-surface relative max-w-64 rounded-lg border border-neutral-800 bg-neutral-950/95 px-2.5 py-1.5 text-xs leading-relaxed text-neutral-200 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md ${
            arrow ? "tooltip-with-arrow" : ""
          } ${contentClassName}`}
        >
          {content}
        </div>
      </div>
    </>
  );
}

export type TooltipProps = {
  content: ReactNode;
  children: ReactNode;
  side?: TooltipSide;
  align?: TooltipAlign;
  offset?: number;
  openDelay?: number;
  closeDelay?: number;
  arrow?: boolean;
  disabled?: boolean;
  focusable?: boolean;
  className?: string;
  contentClassName?: string;
};

export function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  offset = DEFAULT_OFFSET,
  openDelay = 200,
  closeDelay = 100,
  arrow = true,
  disabled = false,
  focusable = false,
  className = "",
  contentClassName = "",
}: TooltipProps) {
  if (disabled || content === null || content === undefined || content === "") {
    return <>{children}</>;
  }

  return (
    <TooltipBase
      mode="tooltip"
      content={content}
      side={side}
      align={align}
      offset={offset}
      openDelay={openDelay}
      closeDelay={closeDelay}
      arrow={arrow}
      disabled={disabled}
      focusable={focusable}
      className={className}
      contentClassName={contentClassName}
    >
      {children}
    </TooltipBase>
  );
}

export type ToggletipProps = {
  content: ReactNode;
  ariaLabel: string;
  variant?: "info" | "help";
  side?: TooltipSide;
  align?: TooltipAlign;
  offset?: number;
  openDelay?: number;
  closeDelay?: number;
  arrow?: boolean;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
};

export function Toggletip({
  content,
  ariaLabel,
  variant = "info",
  side = "top",
  align = "center",
  offset = DEFAULT_OFFSET,
  openDelay = 180,
  closeDelay = 120,
  arrow = true,
  disabled = false,
  className = "",
  contentClassName = "",
}: ToggletipProps) {
  return (
    <TooltipBase
      mode="toggletip"
      content={content}
      ariaLabel={ariaLabel}
      variant={variant}
      side={side}
      align={align}
      offset={offset}
      openDelay={openDelay}
      closeDelay={closeDelay}
      arrow={arrow}
      disabled={disabled}
      className={className}
      contentClassName={contentClassName}
    />
  );
}

export default Tooltip;
