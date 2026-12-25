"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Home, ShoppingBag, Wallet } from "lucide-react";
import { Tooltip } from "@/components/ui/toolTips";
import { HertzDownloadModal } from "./hertz-download-modal";
import { PublicNavbarMobile } from "./mobile";
import { ProfileDesktop } from "./profile-desktop";

export const NAV_ITEMS = [
  { href: "/", label: "หน้าแรก", icon: Home },
  { href: "/shop", label: "ร้านค้า", icon: ShoppingBag },
  { href: "/topup", label: "เติมเงิน", icon: Wallet },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicNavbar() {
  const pathname = usePathname();
  const [downloadOpen, setDownloadOpen] = useState(false);

  return (
    <>
      <PublicNavbarMobile onOpenDownload={() => setDownloadOpen(true)} />

      <header className="sticky top-0 z-40 hidden border-b border-b-neutral-900 bg-neutral-950 md:block">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-6 lg:gap-8">
          <nav aria-label="เมนูหลัก">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = isActivePath(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`relative inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2] ${
                        active
                          ? "bg-neutral-800"
                          : "hover:bg-neutral-800/50"
                      }`}
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Right: Download Hertz Manager + Login / Profile */}
        <div className="flex items-center gap-2">
          <Tooltip content="ดาวน์โหลดโปรแกรม Hertz Manager">
            <button
              type="button"
              onClick={() => setDownloadOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-3.5 py-1.5 text-xs text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
            >
              <Download className="size-3.5 shrink-0" aria-hidden="true" />
              <span>ดาวน์โหลด</span>
            </button>
          </Tooltip>
          <ProfileDesktop />
        </div>
      </div>
    </header>

      <HertzDownloadModal
        open={downloadOpen}
        onClose={() => setDownloadOpen(false)}
      />
    </>
  );
}
