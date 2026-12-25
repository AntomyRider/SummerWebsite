import Link from "next/link";

export const FOOTER_LINKS = [
  { href: "/", label: "หน้าแรก" },
  { href: "/shop", label: "ร้านค้า" },
  { href: "/topup", label: "เติมเงิน" },
  { href: "/history", label: "ประวัติ" },
] as const;

const DesktopFooter = () => {
  return (
    <footer className="relative z-10 mt-auto hidden w-full border-t border-t-neutral-800 bg-neutral-950 sm:block">
      <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 text-xs text-neutral-500">
        <p>© 2026 Summer Hub · Made by Nutx</p>
        <nav aria-label="ลิงก์ท้ายเว็บ" className="flex flex-wrap items-center gap-4">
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
      </div>
    </footer>
  );
};

export default DesktopFooter;
