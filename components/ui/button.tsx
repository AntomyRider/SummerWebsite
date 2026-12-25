import type { ButtonHTMLAttributes, Ref } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "outline" | "danger";
export type ButtonSize = "sm" | "md" | "icon";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "border border-transparent bg-orange-700 text-white hover:bg-orange-600",
  outline:
    "border border-neutral-800 bg-neutral-800 text-white hover:border-neutral-700 hover:bg-neutral-700",
  danger:
    "border border-red-500/30 bg-red-600/15 text-red-400 hover:border-red-500/50 hover:bg-red-600/25 hover:text-red-300",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "gap-1 px-3 py-1 text-xs",
  md: "gap-1 px-3.5 py-1 text-xs",
  icon: "size-6 p-0",
};

export function Button({
  variant = "primary",
  size = "sm",
  loading = false,
  disabled,
  type = "button",
  className = "",
  children,
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading && (
        <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export default Button;
