import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PrivateHeader } from "@/components/private/header";
import { SidebarDesktop } from "@/components/private/sidebar/desktop";
import { SITE_NAME } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    default: "หลังบ้าน",
    template: `%s · หลังบ้าน · ${SITE_NAME}`,
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full overflow-x-clip">
      <SidebarDesktop />
      <div className="flex min-w-0 flex-1 flex-col px-2.5 py-3 sm:px-4 sm:py-6 lg:py-9">
        <div className="flex min-h-0 flex-1 flex-col rounded-2xl bg-neutral-900 p-2.5 sm:rounded-3xl sm:p-3">
          <PrivateHeader />
          {children}
        </div>
      </div>
    </div>
  );
}
