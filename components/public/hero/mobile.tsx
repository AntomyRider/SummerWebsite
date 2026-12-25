import Link from "next/link";
import { ArrowRight, Headset } from "lucide-react";
import { HeroBackground } from "./hero-background";

export function HeroMobile() {
  return (
    <section className="relative flex w-full flex-1 items-center justify-center overflow-x-clip py-12 text-center sm:hidden">
      <HeroBackground />
      <div className="relative z-10 w-full max-w-sm px-4">
        <div className="relative inline-block select-none">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-6 top-1/2 -z-10 h-16 -translate-y-1/2 rounded-full bg-orange-500/18 blur-2xl"
          />

          <span
            aria-hidden="true"
            className="hero-title-extrude pointer-events-none absolute inset-0 text-[2.6rem] leading-none font-bold tracking-tight whitespace-nowrap"
          >
            SUMMER HUB
          </span>

          <h1 className="hero-title-face relative text-[2.6rem] leading-none font-bold tracking-tight whitespace-nowrap">
            SUMMER HUB
          </h1>
        </div>

        <h2 className="mt-3 text-xs tracking-widest text-orange-100/70">
          PREMIUM SCRIPT MADE BY NUTX
        </h2>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
          >
            <ArrowRight size={14} aria-hidden="true" />
            <span>เลือกซื้อสินค้าเลย!</span>
          </Link>
          <Link
            href="https://discord.gg/5k9vbQhnE7"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-800 px-4 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
          >
            <Headset size={14} aria-hidden="true" />
            <span>ติดต่อเราสิ!</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default HeroMobile;
