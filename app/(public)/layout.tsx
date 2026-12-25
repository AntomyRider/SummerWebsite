import { Suspense, type ReactNode } from "react";
import { PublicNavbar } from "@/components/public/navbar/desktop";
import DesktopFooter from "@/components/public/footer/desktop";
import MobileFooter from "@/components/public/footer/mobile";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Suspense
        fallback={
          <header className="sticky top-0 z-40 h-14 border-b border-b-neutral-900 bg-neutral-950" />
        }
      >
        <PublicNavbar />
      </Suspense>
      <main className="mx-auto mt-5 flex w-full max-w-7xl flex-1 flex-col px-3 sm:px-4">
        {children}
      </main>
      <MobileFooter />
      <DesktopFooter />
    </div>
  );
}
