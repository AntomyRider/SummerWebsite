"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { BankPanel } from "@/components/public/topup/bank-panel";
import { TrueMoneyForm } from "@/components/public/topup/truemoney-form";
import { DiscordIcon } from "@/components/ui/discordIcon";
import { LoadErrorState } from "@/components/ui/errorPopup";
import { usePaymentStore } from "@/stores/paymentStore";

type TopupMethod = "TRUEMONEY" | "BANKING";

export function TopupContainer() {
  const { publicSettings, loading, error, fetchPublicPaymentSettings } =
    usePaymentStore();

  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [method, setMethod] = useState<TopupMethod>("TRUEMONEY");

  useEffect(() => {
    const controller = new AbortController();

    const loadAuth = async () => {
      try {
        const res = await fetch("/api/v1/public/auth/me", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          setAuthenticated(false);
          return;
        }
        const data = (await res.json()) as { authenticated?: boolean };
        setAuthenticated(Boolean(data.authenticated));
      } catch {
        if (!controller.signal.aborted) {
          setAuthenticated(false);
        }
      }
    };

    void loadAuth();
    void fetchPublicPaymentSettings();

    return () => controller.abort();
  }, [fetchPublicPaymentSettings]);

  if (authenticated === null || (loading && !publicSettings)) {
    return (
      <div
        aria-busy="true"
        aria-label="กำลังโหลดหน้าเติมเงิน"
        className="mx-auto h-96 w-full max-w-lg animate-pulse rounded-3xl border border-neutral-800 bg-neutral-950"
      />
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center justify-center gap-4 rounded-3xl border border-neutral-800 bg-neutral-950 px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-400">
          <Wallet className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-neutral-100">
            กรุณาเข้าสู่ระบบก่อนเติมเงิน
          </h2>
          <p className="text-xs text-neutral-400">
            เข้าสู่ระบบด้วย Discord เพื่อให้ระบบเพิ่มยอดเงินเข้าบัญชีของคุณได้อย่างถูกต้อง
          </p>
        </div>
        <Link
          href="/api/v1/public/auth/discord"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#5865F2] px-4 py-1.5 text-xs text-white transition-colors hover:bg-[#4752C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
        >
          <DiscordIcon className="size-3.5" />
          <span>ลงชื่อเข้าใช้งาน</span>
        </Link>
      </div>
    );
  }

  if (error || !publicSettings) {
    return (
      <LoadErrorState
        error={error ?? "โหลดช่องทางการเติมเงินไม่สำเร็จ"}
        source="ช่องทางการเติมเงิน"
        onRetry={() => void fetchPublicPaymentSettings()}
        retrying={loading}
        className="mx-auto w-full max-w-lg"
      />
    );
  }

  const tabs: Array<{
    key: TopupMethod;
    label: string;
    image: string;
    imageAlt: string;
  }> = [
    {
      key: "TRUEMONEY",
      label: "TrueMoney",
      image: "/truemoney.png",
      imageAlt: "TrueMoney Wallet",
    },
    {
      key: "BANKING",
      label: "ธนาคาร & พร้อมเพย์",
      image: "/bank.png",
      imageAlt: "ธนาคารและพร้อมเพย์",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-lg space-y-5 rounded-3xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5">
      <div
        role="tablist"
        aria-label="เลือกช่องทางการเติมเงิน"
        className="grid grid-cols-2 gap-1 rounded-full border border-neutral-800 bg-neutral-900 p-1"
      >
        {tabs.map((tab) => {
          const active = method === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMethod(tab.key)}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-3 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300 ${
                active
                  ? "bg-neutral-800 font-medium text-white"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <Image
                src={tab.image}
                alt={tab.imageAlt}
                width={20}
                height={20}
                className="size-5 shrink-0 object-contain"
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {method === "TRUEMONEY" ? (
          <TrueMoneyForm
            enabled={publicSettings.truemoney.enabled}
            feePercent={publicSettings.truemoney.feePercent}
          />
        ) : (
          <BankPanel
            bank={publicSettings.bank}
            onSwitchToTrueMoney={() => setMethod("TRUEMONEY")}
          />
        )}
      </div>
    </div>
  );
}

export default TopupContainer;
