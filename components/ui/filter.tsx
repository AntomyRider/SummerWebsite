"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, ListFilter } from "lucide-react";

export type FilterOption = {
  value: string;
  label: string;
  count?: number;
};

export type FilterProps = {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  defaultValue?: string;
  disabled?: boolean;
  className?: string;
};

export function Filter({
  options,
  value,
  onChange,
  label = "ตัวกรอง",
  disabled = false,
  className = "",
}: FilterProps) {
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((opt) => opt.value === value);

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

  const focusItem = (index: number) => {
    const clamped = (index + options.length) % options.length;
    itemRefs.current[clamped]?.focus();
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => focusItem(0));
          }
        }}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-neutral-800 bg-neutral-800 px-3 py-1 text-xs whitespace-nowrap text-white transition-colors hover:border-neutral-700 hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-50"
      >
        <ListFilter className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{selectedOption ? selectedOption.label : label}</span>
        <ChevronDown
          className={`size-3.5 shrink-0 text-neutral-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className="absolute left-0 z-50 mt-2 min-w-44 rounded-xl border border-neutral-800 bg-neutral-950 p-1 shadow-xl"
        >
          {options.map((opt, index) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    focusItem(index + 1);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    focusItem(index - 1);
                  } else if (e.key === "Home") {
                    e.preventDefault();
                    focusItem(0);
                  } else if (e.key === "End") {
                    e.preventDefault();
                    focusItem(options.length - 1);
                  }
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-neutral-300 ${
                  selected
                    ? "bg-neutral-800/80 font-medium text-white"
                    : "text-neutral-300 hover:bg-neutral-900 hover:text-white"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Check
                    className={`size-3.5 shrink-0 text-orange-400 ${
                      selected ? "opacity-100" : "opacity-0"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{opt.label}</span>
                </span>
                {typeof opt.count === "number" && (
                  <span className="tabular-nums text-neutral-500">
                    {opt.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Filter;
