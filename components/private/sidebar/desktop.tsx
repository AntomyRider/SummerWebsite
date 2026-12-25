"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ChartNoAxesCombined,
  LayoutGridCircles,
  PackageOpen,
  ReceiptText,
  User,
  MonitorActivity,
  Key,
  Airplay,
  Bot,
  FileCode,
  HardDrive,
  Wallet
} from "lucide-react";

export const MENUS = [
  {
    title: "ภาพรวมระบบ",
    items: [
      {
        label: "แดชบอร์ด",
        href: "/private",
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    title: "จัดการระบบ",
    items: [
      {
        label: "หมวดหมู่สินค้า",
        href: "/private/categories",
        icon: LayoutGridCircles,
      },
      {
        label: "สินค้า",
        href: "/private/products",
        icon: PackageOpen,
      },
      {
        label: "คำสั่งซื้อ",
        href: "/private/orders",
        icon: ReceiptText,
      },
      {
        label: "ผู้ใช้งาน",
        href: "/private/users",
        icon: User,
      },
      {
        label: "ระบบเติมเงิน",
        href: "/private/topup",
        icon: Wallet,
      },
      {
        label: "เซิร์ฟเวอร์",
        href: "/private/server",
        icon: HardDrive,
      },
    ],
  },
  {
    title: "คีย์โปรแกรมและสคริปต์",
    items: [
      {
        label: "เจนรหัส",
        href: "/private/key-generator",
        icon: Bot,
      },
    ],
  },
  {
    title: "จัดการโปรแกรม",
    items: [
      {
        label: "ภาพรวมโปรแกรม",
        href: "/private/overview-hertz",
        icon: MonitorActivity,
      },
      {
        label: "คีย์โปรแกรม",
        href: "/private/keys-hertz",
        icon: Key,
      },
    ],
  },
  {
    title: "จัดการสคริปต์ ",
    items: [
      {
        label: "ภาพรวมสคริปต์ ",
        href: "/private/overview-scripts",
        icon: Airplay,
      },
      {
        label: "รายการสคริปต์",
        href: "/private/scripts",
        icon: FileCode,
      },
      {
        label: "คีย์สคริปต์ ",
        href: "/private/keys-scripts",
        icon: Key,
      },
    ],
  },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/private") return pathname === "/private";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const SidebarDesktop = () => {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 self-start flex-col justify-between overflow-y-auto bg-neutral-950 p-3 lg:flex">
      <div className="space-y-5">
        <div className="px-2.5 pt-1">
          <Link
            href="/private"
            className="bg-gradient-to-b from-white to-orange-400 bg-clip-text text-xl font-bold tracking-tight text-transparent"
          >
            SUMMER HUB
          </Link>
        </div>

        <nav aria-label="เมนูจัดการระบบ" className="space-y-5">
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
                        className={`relative flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 ${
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
          className="flex items-center gap-2 rounded-full px-4 py-2 text-xs text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          <span>กลับหน้าเว็บ</span>
        </Link>
      </div>
    </aside>
  );
};

export default SidebarDesktop;