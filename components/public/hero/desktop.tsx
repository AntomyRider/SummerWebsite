import Link from "next/link";
import { Headset, ArrowRight } from "lucide-react";
import { HeroBackground } from "./hero-background";

export const DesktopHero = () => {
  return (
    <section className="relative hidden w-full flex-1 items-center justify-center overflow-x-clip text-center sm:flex">
      <HeroBackground />
      <div className="relative z-10 px-4">
        <div className="relative inline-block select-none">
          {/* Ambient overhead spotlight bloom behind title */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-10 top-1/2 -z-10 h-20 -translate-y-1/2 rounded-full bg-orange-500/18 blur-3xl"
          />

          {/* Extruded 3D depth shadow layer (hidden from screen readers) */}
          <span
            aria-hidden="true"
            className="hero-title-extrude pointer-events-none absolute inset-0 text-5xl font-bold tracking-tight whitespace-nowrap sm:text-7xl md:text-8xl"
          >
            SUMMER HUB
          </span>

          {/* Lit foreground bevel face */}
          <h1 className="hero-title-face relative text-5xl font-bold tracking-tight whitespace-nowrap sm:text-7xl md:text-8xl">
            SUMMER HUB
          </h1>
        </div>
        <h2 className="mt-3 text-sm tracking-widest text-orange-100/70">
          PREMIUM SCRIPT MADE BY NUTX
        </h2>
        <div className="flex items-center justify-center gap-2">
          <Link
            href="/shop"
            className="mt-4 inline-flex items-center rounded-full bg-orange-700 px-4 py-1.5 text-xs text-white transition-colors gap-1 "
          >
            <ArrowRight size={14} />
            เลือกซื้อสินค้าเลย!
          </Link>
          <Link
            href="https://discord.gg/5k9vbQhnE7"
            className="mt-4 inline-flex items-center rounded-full  px-4 py-1.5 text-xs text-white transition-colors gap-1 border border-neutral-800 bg-neutral-800 "
          >
            <Headset size={14} />
            ติดต่อเราสิ!
          </Link>
        </div>
      </div>
    </section>
  );
};

export default DesktopHero;
