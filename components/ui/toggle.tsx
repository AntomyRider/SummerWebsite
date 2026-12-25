"use client";

import type { ReactNode, Ref } from "react";

export type ToggleProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

export function Toggle({
  checked,
  onCheckedChange,
  label,
  description,
  ariaLabel,
  disabled = false,
  className = "",
  ref,
}: ToggleProps) {
  const switchControl = (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-orange-600" : "bg-neutral-700"
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block size-3.5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-4.5" : "translate-x-1"
        }`}
      />
    </button>
  );

  if (!label && !description) {
    return <span className={className}>{switchControl}</span>;
  }

  return (
    <div
      className={`flex items-center justify-between gap-3 text-xs ${
        disabled ? "opacity-50" : ""
      } ${className}`}
    >
      <span className="space-y-0.5 leading-snug">
        {label && (
          <span className="block font-medium text-neutral-200">{label}</span>
        )}
        {description && (
          <span className="block text-neutral-500">{description}</span>
        )}
      </span>
      {switchControl}
    </div>
  );
}

export default Toggle;
