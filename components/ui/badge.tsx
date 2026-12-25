import type { ReactNode } from "react";

export type BadgeVariant =
  | "neutral"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "orange";

export type BadgeProps = {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
};

const VARIANT_CLASSES: Record<
  BadgeVariant,
  { container: string; dot: string }
> = {
  neutral: {
    container: "border-neutral-700 bg-neutral-800 text-neutral-400",
    dot: "bg-neutral-500",
  },
  success: {
    container: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
    dot: "bg-emerald-400",
  },
  info: {
    container: "border-sky-500/25 bg-sky-500/10 text-sky-400",
    dot: "bg-sky-400",
  },
  warning: {
    container: "border-amber-500/25 bg-amber-500/10 text-amber-400",
    dot: "bg-amber-400",
  },
  danger: {
    container: "border-red-500/25 bg-red-500/10 text-red-400",
    dot: "bg-red-400",
  },
  orange: {
    container: "border-orange-500/30 bg-orange-600/15 text-orange-400",
    dot: "bg-orange-400",
  },
};

export function Badge({
  variant = "neutral",
  children,
  className = "",
}: BadgeProps) {
  const styles = VARIANT_CLASSES[variant];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap ${styles.container} ${className}`}
    >
      <span
        className={`size-1.5 shrink-0 rounded-full ${styles.dot}`}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

export default Badge;
