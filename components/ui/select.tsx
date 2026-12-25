"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = {
  id?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  error?: string | null;
  disabled?: boolean;
  className?: string;
};

type ListPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
};

export function Select({
  id,
  options,
  value,
  onChange,
  placeholder = "เลือก...",
  ariaLabel,
  error = null,
  disabled = false,
  className = "",
}: SelectProps) {
  const listboxId = useId();
  const errorId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<ListPosition | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const maxListHeight = 240;
    const estimatedHeight = Math.min(
      maxListHeight,
      Math.max(44, options.length * 34 + 10)
    );
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(maxListHeight, openUp ? spaceAbove : spaceBelow)
    );

    setPosition({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)),
      width: rect.width,
      maxHeight,
      openUp,
    });
    // Render inside enclosing <dialog> top-layer so fixed menu never sits behind modal backdrop
    setPortalTarget(trigger.closest("dialog") ?? document.body);
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        listboxRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScroll = (e: Event) => {
      if (listboxRef.current?.contains(e.target as Node)) return;
      updatePosition();
    };

    const handleResize = () => {
      updatePosition();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  });

  const enabledIndices = options
    .map((opt, idx) => (!opt.disabled ? idx : -1))
    .filter((idx) => idx !== -1);

  const focusEnabled = (pos: number) => {
    if (enabledIndices.length === 0) return;
    const wrapped = (pos + enabledIndices.length) % enabledIndices.length;
    optionRefs.current[enabledIndices[wrapped]]?.focus();
  };

  const toggleOpen = () => {
    if (open) {
      setOpen(false);
      return;
    }
    updatePosition();
    setOpen(true);
  };

  return (
    <div ref={containerRef} className={`relative w-full space-y-1 ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={error ? errorId : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={toggleOpen}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            updatePosition();
            setOpen(true);
            requestAnimationFrame(() => focusEnabled(0));
          }
        }}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-full border bg-neutral-900 px-4 py-1.5 text-left text-xs transition-colors focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          error
            ? "border-red-500/60 focus-visible:border-red-400 focus-visible:ring-red-400/30"
            : "border-neutral-800 hover:border-neutral-700 focus-visible:border-neutral-400 focus-visible:ring-neutral-400/30"
        }`}
      >
        <span
          className={`truncate ${
            selectedOption ? "text-neutral-100" : "text-neutral-500"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 text-neutral-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open &&
        position &&
        portalTarget &&
        createPortal(
          <div
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel ?? placeholder}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
              transform: position.openUp ? "translateY(-100%)" : undefined,
            }}
            className="z-50 overflow-y-auto rounded-xl border border-neutral-800 bg-neutral-950 p-1 shadow-2xl"
          >
            {options.map((opt, index) => {
              const selected = opt.value === value;
              const pos = enabledIndices.indexOf(index);
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={opt.disabled}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      focusEnabled(pos + 1);
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      focusEnabled(pos - 1);
                    } else if (e.key === "Home") {
                      e.preventDefault();
                      focusEnabled(0);
                    } else if (e.key === "End") {
                      e.preventDefault();
                      focusEnabled(enabledIndices.length - 1);
                    }
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-40 ${
                    selected
                      ? "bg-neutral-800/80 font-medium text-white"
                      : "text-neutral-300 hover:bg-neutral-900 hover:text-white"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && (
                    <Check
                      className="size-3.5 shrink-0 text-neutral-100"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>,
          portalTarget
        )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="px-2 text-[10px] leading-tight text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default Select;
