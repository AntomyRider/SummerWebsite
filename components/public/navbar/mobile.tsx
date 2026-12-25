"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Menu, X } from "lucide-react";
import { closeTopLayerDrawer } from "@/lib/topLayer";
import { NAV_ITEMS, isActivePath } from "./desktop";
import { ProfileDesktop } from "./profile-desktop";

export type PublicNavbarMobileProps = {
  onOpenDownload: () => void;
};

export function PublicNavbarMobile({
  onOpenDownload,
}: PublicNavbarMobileProps) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [open, setOpen] = useState(false);

  const openDrawer = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.removeAttribute("data-closing");
    if (!dialog.open) {
      dialog.showModal();
    }
    setOpen(true);
  }, []);

  const closeDrawer = useCallback(async () => {
    await closeTopLayerDrawer(dialogRef.current);
    setOpen(false);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-b-neutral-900 bg-neutral-950 md:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <button
            type="button"
            aria-label="เปิดเมนู"
            aria-expanded={open}
            onClick={openDrawer}
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-200 transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
          >
            <Menu className="size-4" aria-hidden="true" />
          </button>

          <ProfileDesktop />
        </div>
      </header>

      <dialog
        ref={dialogRef}
        aria-label="เมนูหลัก"
        onCancel={(e) => {
          e.preventDefault();
          void closeDrawer();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            void closeDrawer();
          }
        }}
        className="mobile-drawer w-72 max-w-[85vw] border-r border-neutral-800 bg-neutral-950 text-neutral-100"
      >
        <div className="flex h-full flex-col p-4">
          <div className="flex-1 space-y-5 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
              <Link
                href="/"
                onClick={() => void closeDrawer()}
                className="bg-linear-to-b from-white to-orange-400 bg-clip-text text-lg font-bold tracking-tight text-transparent"
              >
                SUMMER HUB
              </Link>
              <button
                type="button"
                aria-label="ปิดเมนู"
                onClick={() => void closeDrawer()}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="เมนูหลักมือถือ">
              <ul className="space-y-1">
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const active = isActivePath(pathname, href);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => void closeDrawer()}
                        className={`flex items-center gap-2.5 rounded-full px-4 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2] ${
                          active
                            ? "bg-neutral-800 font-medium text-white"
                            : "text-neutral-300 hover:bg-neutral-900 hover:text-white"
                        }`}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="border-t border-neutral-800/80 pt-4">
              <button
                type="button"
                onClick={() => {
                  void closeDrawer();
                  onOpenDownload();
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-white"
              >
                <Download className="size-4 shrink-0" aria-hidden="true" />
                <span>ดาวน์โหลด Hertz Manager</span>
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

export default PublicNavbarMobile;
