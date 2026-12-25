"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, PanelLeft, type LucideIcon } from "lucide-react";
import { MENUS, isActivePath } from "@/components/private/sidebar/desktop";
import { SidebarMobile } from "@/components/private/sidebar/mobile";

type MenuItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const ALL_ITEMS: MenuItem[] = MENUS.flatMap((group) => [...group.items]);

export function PrivateHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = ALL_ITEMS.find((item) => isActivePath(pathname, item.href));
  const Icon = current?.icon ?? PanelLeft;
  const label = current?.label ?? "จัดการระบบ";

  return (
    <>
      <header className="mb-3 flex items-center gap-2 border-b border-neutral-800 px-1 pb-2.5 text-sm text-neutral-200 sm:px-2">
        <button
          type="button"
          aria-label="เปิดเมนูจัดการระบบ"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300 lg:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </button>

        <Icon className="hidden size-4 shrink-0 text-neutral-400 lg:block" aria-hidden="true" />
        <span className="hidden text-neutral-700 lg:inline" aria-hidden="true">
          |
        </span>
        <span className="truncate font-medium">{label}</span>
      </header>

      <SidebarMobile open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}

export default PrivateHeader;
