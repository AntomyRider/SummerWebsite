"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { Button } from "./button";
import { Tooltip } from "./toolTips";

export type TableAction = {
  key: string;
  label: string;
  icon?: LucideIcon;
  variant?: "default" | "danger";
  disabled?: boolean;
  onClick: () => void;
};

export type ActionProps = {
  actions: TableAction[];
  label?: string;
  className?: string;
};

type MenuPosition = {
  top: number;
  left: number;
  openUp: boolean;
};

export function Action({
  actions,
  label = "จัดการรายการ",
  className = "",
}: ActionProps) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition | null>(null);

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 176;
    const estimatedHeight = actions.length * 36 + 12;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const left = Math.max(
      8,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
    );
    const top = openUp ? rect.top - 6 : rect.bottom + 6;
    setPosition({ top, left, openUp });
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = () => {
      setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [open]);

  if (actions.length === 0) return null;

  if (actions.length === 1) {
    const single = actions[0];
    const Icon = single.icon;
    return (
      <div className={`inline-flex justify-end ${className}`}>
        <Button
          variant={single.variant === "danger" ? "danger" : "outline"}
          size="sm"
          disabled={single.disabled}
          onClick={single.onClick}
        >
          {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
          <span>{single.label}</span>
        </Button>
      </div>
    );
  }

  const toggleMenu = () => {
    if (open) {
      setOpen(false);
      return;
    }
    updatePosition();
    setOpen(true);
  };

  const focusItem = (index: number) => {
    const enabled = actions
      .map((a, i) => ({ a, i }))
      .filter(({ a }) => !a.disabled);
    if (enabled.length === 0) return;
    const wrapped = (index + enabled.length) % enabled.length;
    itemRefs.current[enabled[wrapped].i]?.focus();
  };

  return (
    <div className={`inline-flex justify-end ${className}`}>
      <Tooltip content={label} side="top" disabled={open}>
        <Button
          ref={triggerRef}
          variant="outline"
          size="icon"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={toggleMenu}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              updatePosition();
              setOpen(true);
              requestAnimationFrame(() => focusItem(0));
            }
          }}
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </Button>
      </Tooltip>

      {open &&
        position &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              transform: position.openUp ? "translateY(-100%)" : undefined,
              width: "11rem",
            }}
            className="z-50 rounded-xl border border-neutral-800 bg-neutral-950 p-1 shadow-2xl"
          >
            {actions.map((action, index) => {
              const Icon = action.icon;
              const isDanger = action.variant === "danger";
              return (
                <button
                  key={action.key}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  type="button"
                  role="menuitem"
                  disabled={action.disabled}
                  onClick={() => {
                    setOpen(false);
                    action.onClick();
                  }}
                  onKeyDown={(e) => {
                    const enabledIndices = actions
                      .map((a, i) => (!a.disabled ? i : -1))
                      .filter((i) => i !== -1);
                    const pos = enabledIndices.indexOf(index);
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      focusItem(pos + 1);
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      focusItem(pos - 1);
                    } else if (e.key === "Home") {
                      e.preventDefault();
                      focusItem(0);
                    } else if (e.key === "End") {
                      e.preventDefault();
                      focusItem(enabledIndices.length - 1);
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
                  <span className="truncate">{action.label}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

export default Action;
