import Link from "next/link";
import { FOOTER_LINKS } from "./desktop";

export function MobileFooter() {
  return (
    <footer className="relative z-10 mt-auto w-full border-t border-t-neutral-800 bg-neutral-950 sm:hidden">
      <div className="flex flex-col items-center gap-3 px-4 py-4 text-center text-xs text-neutral-500">
        <nav
          aria-label="ลิงก์ท้ายเว็บมือถือ"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
        >
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p>© 2026 Summer Hub · Made by Nutx</p>
      </div>
    </footer>
  );
}

export default MobileFooter;
