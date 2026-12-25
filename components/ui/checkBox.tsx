"use client";

import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { Check } from "lucide-react";

export type CheckBoxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "onChange"
> & {
  label?: ReactNode;
  description?: string;
  onChange?: InputHTMLAttributes<HTMLInputElement>["onChange"];
  onCheckedChange?: (checked: boolean) => void;
  ref?: Ref<HTMLInputElement>;
};

export function CheckBox({
  label,
  description,
  checked,
  defaultChecked,
  disabled = false,
  className = "",
  onChange,
  onCheckedChange,
  ref,
  ...props
}: CheckBoxProps) {
  const handleChange: InputHTMLAttributes<HTMLInputElement>["onChange"] = (
    e
  ) => {
    onChange?.(e);
    onCheckedChange?.(e.target.checked);
  };

  return (
    <label
      className={`inline-flex items-start gap-2.5 text-xs ${
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
      } ${className}`}
    >
      <span className="relative mt-0.5 inline-flex size-4 shrink-0 items-center justify-center">
        <input
          ref={ref}
          type="checkbox"
          checked={checked}
          defaultChecked={defaultChecked}
          disabled={disabled}
          onChange={handleChange}
          className="peer sr-only"
          {...props}
        />
        <span
          aria-hidden="true"
          className="flex size-4 items-center justify-center rounded border border-neutral-700 bg-neutral-900 text-transparent transition-colors peer-checked:border-neutral-100 peer-checked:bg-neutral-100 peer-checked:text-neutral-950 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-neutral-300"
        >
          <Check className="size-3 stroke-[3]" />
        </span>
      </span>

      {(label || description) && (
        <span className="space-y-0.5 leading-snug">
          {label && (
            <span className="block font-medium text-neutral-200">{label}</span>
          )}
          {description && (
            <span className="block text-neutral-500">{description}</span>
          )}
        </span>
      )}
    </label>
  );
}

export default CheckBox;
