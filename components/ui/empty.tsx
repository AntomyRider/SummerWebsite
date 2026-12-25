import type { ReactNode } from "react";
import { Inbox, type LucideIcon } from "lucide-react";

export type EmptyProps = {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function Empty({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className = "",
}: EmptyProps) {
  return (
    <div
      className={`flex h-full min-h-40 w-full flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center ${className}`}
    >
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900/70 text-neutral-500"
      >
        <Icon className="size-5" strokeWidth={1.6} />
      </span>

      <div className="space-y-1">
        <p className="text-sm font-medium text-neutral-200">{title}</p>
        {description && (
          <p className="max-w-xs text-xs leading-relaxed text-neutral-500">
            {description}
          </p>
        )}
      </div>

      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export default Empty;
