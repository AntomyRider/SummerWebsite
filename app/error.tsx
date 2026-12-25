"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Home, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function AppError({ error, reset }: GlobalErrorProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    console.error("App error boundary:", error);
  }, [error]);

  const handleCopyDigest = async () => {
    if (!error.digest) return;
    try {
      await navigator.clipboard.writeText(error.digest);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-neutral-950 px-4 py-20 text-center">
      {/* Subtle overhead ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_55%_60%_at_50%_40%,rgba(239,68,68,0.14),transparent_72%)]"
      />

      <div className="relative flex w-full max-w-2xl flex-col items-center">
        {/* Half-risen 500 numeral above horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-24 w-full items-end justify-center overflow-hidden select-none sm:h-32"
        >
          <span className="bg-linear-to-b from-red-400/55 via-red-500/20 to-transparent bg-clip-text text-[7.5rem] leading-[0.76] font-extrabold tracking-tighter text-transparent tabular-nums sm:text-[10.5rem]">
            500
          </span>
        </div>

        {/* Horizon rule */}
        <div
          aria-hidden="true"
          className="h-px w-full max-w-lg bg-linear-to-r from-transparent via-red-500/60 to-transparent"
        />

        {/* Foreground content */}
        <div className="relative z-10 mt-8 max-w-md space-y-6">
          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight text-neutral-100 sm:text-2xl">
              เกิดข้อผิดพลาดในการโหลดหน้า
            </h1>
            <p className="text-xs leading-relaxed text-neutral-400 sm:text-sm">
              ระบบไม่สามารถแสดงข้อมูลได้ในขณะนี้ ลองรีเฟรชใหม่อีกครั้ง
            </p>
          </div>

          {error.digest && (
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900/70 px-3 py-1 text-[11px]">
              <span className="text-neutral-500">รหัสอ้างอิง</span>
              <code className="font-mono tabular-nums text-neutral-300">
                {error.digest}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyDigest()}
                aria-label="คัดลอกรหัสอ้างอิง"
                className="inline-flex cursor-pointer items-center gap-1 text-neutral-400 transition-colors hover:text-neutral-100 focus-visible:outline-2 focus-visible:outline-neutral-300"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="size-3" aria-hidden="true" />
                )}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              onClick={reset}
              className="px-5 py-2"
            >
              <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
              <span>ลองใหม่</span>
            </Button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-5 py-2 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
            >
              <Home className="size-3.5 shrink-0" aria-hidden="true" />
              <span>กลับหน้าแรก</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
