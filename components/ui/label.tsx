import type { LabelHTMLAttributes, Ref } from "react";

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  required?: boolean;
  ref?: Ref<HTMLLabelElement>;
};

export function Label({
  required = false,
  className = "",
  children,
  ref,
  ...props
}: LabelProps) {
  return (
    <label
      ref={ref}
      className={`block text-xs font-medium text-neutral-300 ${className}`}
      {...props}
    >
      {children}
      {required && (
        <span className="ml-1 text-red-400" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export default Label;
