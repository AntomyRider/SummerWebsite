"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type DropdownItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
  variant?: "default" | "danger";
  disabled?: boolean;
  onClick: () => void;
};

export type DropdownProps = {
  trigger: ReactNode;
  items: DropdownItem[];
  align?: "left" | "right";
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
};

export function Dropdown({
  trigger,
  items,
  align = "right",
  ariaLabel = "เมนู",
  disabled = false,
  className = "",
  triggerClassName = "",
}: DropdownProps) {
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const enabledIndices = items
    .map((item, idx) => (!item.disabled ? idx : -1))
    .filter((idx) => idx !== -1);

  const focusEnabled = (pos: number) => {
    if (enabledIndices.length === 0) return;
    const wrapped = (pos + enabledIndices.length) % enabledIndices.length;
    itemRefs.current[enabledIndices[wrapped]]?.focus();
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => focusEnabled(0));
          }
        }}
        className={`inline-flex cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-50 ${triggerClassName}`}
      >
        {trigger}
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={ariaLabel}
          className={`absolute z-50 mt-2 min-w-44 rounded-xl border border-neutral-800 bg-neutral-950 p-1 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {items.map((item, index) => {
            const Icon = item.icon;
            const isDanger = item.variant === "danger";
            const pos = enabledIndices.indexOf(index);
            return (
              <button
                key={item.key}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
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
                className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-40 ${
                  isDanger
                    ? "text-red-400 hover:bg-red-950/60 hover:text-red-300"
                    : "text-neutral-200 hover:bg-neutral-900 hover:text-white"
                }`}
              >
                {Icon && (
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Dropdown;
