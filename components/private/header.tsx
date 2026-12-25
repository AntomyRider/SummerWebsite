"use client";

import { usePathname } from "next/navigation";
import { PanelLeft, type LucideIcon } from "lucide-react";
import { MENUS, isActivePath } from "@/components/private/sidebar/desktop";

type MenuItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const ALL_ITEMS: MenuItem[] = MENUS.flatMap((group) => [...group.items]);

export function PrivateHeader() {
  const pathname = usePathname();
  const current = ALL_ITEMS.find((item) => isActivePath(pathname, item.href));
  const Icon = current?.icon ?? PanelLeft;
  const label = current?.label ?? "จัดการระบบ";

  return (
    <header className="mb-3 flex items-center gap-2 border-b border-neutral-800 px-2 pb-2 text-sm text-neutral-200">
      <Icon className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
      <span className="text-neutral-700" aria-hidden="true">
        |
      </span>
      <span className="font-medium">{label}</span>
    </header>
  );
}

export default PrivateHeader;
