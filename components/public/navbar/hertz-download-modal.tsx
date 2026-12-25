"use client";

import { useEffect, useState } from "react";
import { FileArchive, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Modal } from "@/components/ui/modal";
import {
  HERTZ_RELEASES_PAGE_URL,
  type HertzReleaseDTO,
} from "@/lib/hertzRelease";

export type HertzDownloadModalProps = {
  open: boolean;
  onClose: () => void;
};

const DATE_FORMATTER = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatReleaseDateTH(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return DATE_FORMATTER.format(date);
}

export function HertzDownloadModal({ open, onClose }: HertzDownloadModalProps) {
  const [release, setRelease] = useState<HertzReleaseDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    if (release && reloadTick === 0) return;

    const controller = new AbortController();

    const fetchRelease = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/v1/public/hertz-release", {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("ไม่สามารถตรวจสอบเวอร์ชันล่าสุดได้");
        }
        const data = (await res.json()) as { release?: HertzReleaseDTO };
        if (data.release) {
          setRelease(data.release);
        } else {
          throw new Error("ไม่พบข้อมูลเวอร์ชัน");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error && err.message
            ? err.message
            : "โหลดข้อมูลไม่สำเร็จ"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchRelease();
    return () => controller.abort();
  }, [open, release, reloadTick]);

  const formattedDate = release ? formatReleaseDateTH(release.releaseDate) : null;
  const primaryHref = release?.downloadUrl ?? release?.htmlUrl ?? HERTZ_RELEASES_PAGE_URL;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="ดาวน์โหลด Hertz Manager"
      description="โปรแกรมจัดการโพสต์และตรวจสอบสิทธิ์สำหรับ Windows"
      footer={
        <div className="flex w-full items-center justify-end">
          <a
            href={primaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-orange-700 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
          >
            Download
          </a>
        </div>
      }
    >
      {loading && !release ? (
        <div className="space-y-3" aria-busy="true">
          <div className="h-16 animate-pulse rounded-2xl bg-neutral-900" />
          <div className="h-28 animate-pulse rounded-2xl bg-neutral-900" />
        </div>
      ) : error && !release ? (
        <Empty
          icon={FileArchive}
          title="ดึงข้อมูลเวอร์ชันไม่สำเร็จ"
          description={error}
          className="min-h-40 py-6"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReloadTick((n) => n + 1)}
            >
              <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
              <span>ลองใหม่</span>
            </Button>
          }
        />
      ) : release ? (
        <div className="space-y-4">
          {/* Version summary card */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-3.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold text-neutral-100">
                  {release.title}
                </p>
                <Badge variant={release.isFallback ? "neutral" : "success"}>
                  {release.version}
                </Badge>
              </div>
              <p className="text-[11px] tabular-nums text-neutral-400">
                {formattedDate
                  ? `เผยแพร่เมื่อ ${formattedDate}`
                  : "เปิดดูเวอร์ชันล่าสุดบน GitHub Releases"}
              </p>
            </div>

            {release.fileSize && (
              <span className="shrink-0 rounded-full border border-neutral-800 bg-neutral-950 px-2.5 py-1 font-mono text-[11px] tabular-nums text-neutral-300">
                {release.fileSize}
              </span>
            )}
          </div>

          {/* Changelog */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-neutral-300">
              รายการอัปเดตล่าสุด
            </p>
            {release.changes.length > 0 ? (
              <ul className="max-h-48 space-y-1.5 overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-900/40 p-3 text-xs leading-relaxed text-neutral-300">
                {release.changes.map((line, idx) => (
                  <li key={`${idx}-${line.slice(0, 12)}`} className="flex gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-orange-400/80" />
                    <span className="wrap-anywhere">{line}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-neutral-800 bg-neutral-900/40 px-3 py-4 text-center text-xs text-neutral-500">
                {release.isFallback
                  ? "ไม่สามารถโหลด changelog จาก GitHub ได้ในขณะนี้ กดดาวน์โหลดเพื่อเปิดหน้า Releases"
                  : "ไม่มีบันทึกการเปลี่ยนแปลงเพิ่มเติม"}
              </p>
            )}
          </div>

          {release.assetName && (
            <p className="truncate font-mono text-[11px] text-neutral-500">
              ไฟล์: {release.assetName}
            </p>
          )}
        </div>
      ) : null}
    </Modal>
  );
}

export default HertzDownloadModal;
