"use client";

import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, X } from "lucide-react";
import { closeTopLayerDrawer } from "@/lib/topLayer";
import { MENUS, isActivePath } from "./desktop";

export type SidebarMobileProps = {
  open: boolean;
  onClose: () => void;
};

export function SidebarMobile({ open, onClose }: SidebarMobileProps) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const handleClose = useCallback(async () => {
    await closeTopLayerDrawer(dialogRef.current);
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      dialog.removeAttribute("data-closing");
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      void closeTopLayerDrawer(dialog);
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="เมนูจัดการระบบ"
      onCancel={(e) => {
        e.preventDefault();
        void handleClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          void handleClose();
        }
      }}
      className="mobile-drawer w-72 max-w-[85vw] border-r border-neutral-800 bg-neutral-950 text-neutral-100 lg:hidden"
    >
      <div className="flex h-full flex-col justify-between p-3">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-neutral-800/80 px-2 pb-3 pt-1">
            <Link
              href="/private"
              onClick={() => void handleClose()}
              className="bg-linear-to-b from-white to-orange-400 bg-clip-text text-lg font-bold tracking-tight text-transparent"
            >
              SUMMER HUB
            </Link>
            <button
              type="button"
              aria-label="ปิดเมนู"
              onClick={() => void handleClose()}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="เมนูจัดการระบบมือถือ" className="space-y-5">
            {MENUS.map((group) => (
              <div key={group.title} className="space-y-1">
                <p className="px-2.5 text-xs font-medium text-neutral-500">
                  {group.title}
                </p>
                <ul className="space-y-1">
                  {group.items.map(({ label, href, icon: Icon }) => {
                    const active = isActivePath(pathname, href);
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => void handleClose()}
                          className={`relative flex items-center gap-2.5 rounded-full px-4 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 ${
                            active
                              ? "bg-neutral-800/80 font-medium text-white"
                              : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
                          }`}
                        >
                          <Icon className="size-4 shrink-0" aria-hidden="true" />
                          <span>{label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-neutral-800/80 pt-2">
          <Link
            href="/"
            onClick={() => void handleClose()}
            className="flex items-center gap-2 rounded-full px-4 py-2 text-xs text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>กลับหน้าเว็บ</span>
          </Link>
        </div>
      </div>
    </dialog>
  );
}

export default SidebarMobile;
