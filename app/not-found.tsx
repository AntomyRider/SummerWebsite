import Link from "next/link";
import { Home, ShoppingBag } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-neutral-950 px-4 py-20 text-center">
      {/* Subtle overhead ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_55%_60%_at_50%_40%,rgba(249,115,22,0.14),transparent_72%)]"
      />

      <div className="relative flex w-full max-w-2xl flex-col items-center">
        {/* Half-risen 404 numeral above horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-24 w-full items-end justify-center overflow-hidden select-none sm:h-32"
        >
          <span className="bg-linear-to-b from-orange-400/55 via-orange-500/20 to-transparent bg-clip-text text-[7.5rem] leading-[0.76] font-extrabold tracking-tighter text-transparent tabular-nums sm:text-[10.5rem]">
            404
          </span>
        </div>

        {/* Sunset horizon rule */}
        <div
          aria-hidden="true"
          className="h-px w-full max-w-lg bg-linear-to-r from-transparent via-orange-500/60 to-transparent"
        />

        {/* Foreground content */}
        <div className="relative z-10 mt-8 max-w-md space-y-6">
          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight text-neutral-100 sm:text-2xl">
              ไม่พบหน้าที่คุณต้องการ
            </h1>
            <p className="text-xs leading-relaxed text-neutral-400 sm:text-sm">
              ลิงก์นี้อาจถูกย้าย ลบออก หรือพิมพ์ URL ไม่ถูกต้อง
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
            >
              <Home className="size-3.5 shrink-0" aria-hidden="true" />
              <span>กลับหน้าแรก</span>
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-5 py-2 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
            >
              <ShoppingBag className="size-3.5 shrink-0" aria-hidden="true" />
              <span>ไปร้านค้า</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
