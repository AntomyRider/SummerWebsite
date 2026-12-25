"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { History, LogOut, Shield, Wallet } from "lucide-react";
import { DiscordIcon } from "@/components/ui/discordIcon";
import { Tooltip } from "@/components/ui/toolTips";
import { getDiscordAvatarUrl } from "@/lib/initial";
import { toast } from "@/stores/toastStore";

export type AuthUser = {
  id: string;
  discordId: string;
  username: string;
  email: string | null;
  avatar: string | null;
  balance: string;
  role: "USER" | "ADMIN";
};

export function formatBalance(balance: string): string {
  const num = Number(balance);
  if (Number.isNaN(num)) return "฿0.00";
  return `฿${new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)}`;
}

type MeResponse = {
  authenticated: boolean;
  user: AuthUser | null;
};

export function ProfileDesktop() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadSession = async () => {
      try {
        const res = await fetch("/api/v1/public/auth/me", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          setUser(null);
          return;
        }
        const data = (await res.json()) as MeResponse;
        setUser(data.authenticated ? data.user : null);
      } catch {
        if (!controller.signal.aborted) {
          setUser(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadSession();

    const handleBalanceUpdate = (event: Event) => {
      const nextBalance = (event as CustomEvent<{ balance?: string }>).detail
        ?.balance;
      if (typeof nextBalance === "string") {
        setUser((prev) => (prev ? { ...prev, balance: nextBalance } : prev));
      }
    };
    window.addEventListener("balance:updated", handleBalanceUpdate);

    return () => {
      controller.abort();
      window.removeEventListener("balance:updated", handleBalanceUpdate);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const res = await fetch("/api/v1/public/auth/logout", {
        method: "POST",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("ออกจากระบบไม่สำเร็จ");
      }
      setUser(null);
      setOpen(false);
      toast.info("ออกจากระบบแล้ว");
      router.refresh();
    } catch {
      toast.error("ออกจากระบบไม่สำเร็จ", "กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <div
        aria-hidden="true"
        className="h-7 w-28 animate-pulse rounded-full bg-neutral-800/70"
      />
    );
  }

  if (!user) {
    return (
      <Link
        href="/api/v1/public/auth/discord"
        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#5865F2] px-4 py-1.5 text-xs text-white shadow-xs transition-colors hover:bg-[#4752C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2]"
      >
        <DiscordIcon className="size-3.5" />
        <span>ลงชื่อเข้าใช้งาน</span>
      </Link>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <Tooltip content={user.username} side="bottom" align="end" disabled={open}>
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 py-1 pl-3 pr-1.5 text-xs text-neutral-100 transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2]"
        >
          <span className="font-medium tabular-nums text-neutral-100">
            {formatBalance(user.balance)}
          </span>
          <Image
            src={getDiscordAvatarUrl(user.discordId, user.avatar)}
            alt={user.username}
            width={24}
            height={24}
            className="size-6 rounded-full object-cover"
          />
        </button>
      </Tooltip>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 rounded-xl border border-neutral-800 bg-neutral-950 p-1.5 shadow-xl"
        >
          <div className="border-b border-neutral-800/80 px-2.5 py-2">
            <p className="truncate text-xs font-medium text-neutral-100">
              {user.username}
            </p>
            {user.email && (
              <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                {user.email}
              </p>
            )}
          </div>

          <div className="mt-1 flex flex-col gap-0.5">
            <Link
              href="/history"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-neutral-200 transition-colors hover:bg-neutral-800/70"
            >
              <History className="size-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
              <span>ประวัติการสั่งซื้อ</span>
            </Link>

            <Link
              href="/history/topup"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-neutral-200 transition-colors hover:bg-neutral-800/70"
            >
              <Wallet className="size-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
              <span>ประวัติการเติมเงิน</span>
            </Link>

            {user.role === "ADMIN" && (
              <Link
                href="/private"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-neutral-200 transition-colors hover:bg-neutral-800/70"
              >
                <Shield className="size-3.5 shrink-0 text-orange-400" aria-hidden="true" />
                <span>จัดการหลังบ้าน</span>
              </Link>
            )}

            <button
              type="button"
              role="menuitem"
              disabled={loggingOut}
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-full px-4 py-1.5 text-left text-xs text-red-400 transition-colors hover:bg-neutral-800/70"
            >
              <LogOut className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{loggingOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfileDesktop;
