"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TextArea } from "@/components/ui/textArea";
import { formatDateTH, getDiscordAvatarUrl } from "@/lib/initial";
import type { KeyBatchDetailDTO } from "@/lib/keyGen";
import { toast } from "@/stores/toastStore";

export type ViewKeysModalProps = {
  open: boolean;
  batch?: KeyBatchDetailDTO | null;
  loading?: boolean;
  onClose: () => void;
};

export function ViewKeysModal({
  open,
  batch = null,
  loading = false,
  onClose,
}: ViewKeysModalProps) {
  const [copied, setCopied] = useState(false);

  const keyLines = batch ? batch.keys.map((item) => item.key).join("\n") : "";

  const handleCopyAll = async () => {
    if (!keyLines) return;
    try {
      await navigator.clipboard.writeText(keyLines);
      setCopied(true);
      toast.info(
        "คัดลอกคีย์ทั้งหมดแล้ว",
        batch ? `${batch.name} (x${batch.count})` : undefined
      );
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("คัดลอกไม่สำเร็จ", "กรุณาคัดลอกคีย์ด้วยตนเอง");
    }
  };

  const handleDownload = () => {
    if (!batch || !keyLines) return;
    const blob = new Blob([keyLines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = batch.name.replace(/[^a-zA-Z0-9ก-๙_-]+/g, "_");
    link.href = url;
    link.download = `${safeName}-${batch.durationDays}d-x${batch.count}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("ดาวน์โหลดไฟล์สำเร็จ", link.download);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={batch ? `คีย์ทั้งหมด: ${batch.name}` : "คีย์ทั้งหมด"}
      size="xl"
      bodyClassName="flex min-h-[22rem] flex-col"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-xs tabular-nums text-neutral-400">
            {batch
              ? `${batch.durationDays} วัน • ทั้งหมด x${batch.count}`
              : ""}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!batch || loading || !keyLines}
              onClick={handleDownload}
            >
              <Download className="size-3.5 shrink-0" aria-hidden="true" />
              <span>ดาวน์โหลด .txt</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!batch || loading || !keyLines}
              onClick={() => void handleCopyAll()}
            >
              {copied ? (
                <Check className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{copied ? "คัดลอกแล้ว" : "คัดลอกทั้งหมด"}</span>
            </Button>
          </div>
        </div>
      }
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center text-xs text-neutral-500">
          กำลังโหลดรายการคีย์...
        </div>
      ) : batch ? (
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-900/50 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              <Image
                src={getDiscordAvatarUrl(
                  batch.createdBy.discordId,
                  batch.createdBy.avatar
                )}
                alt={batch.createdBy.username}
                width={28}
                height={28}
                className="size-7 shrink-0 rounded-full border border-neutral-800 object-cover"
              />
              <div>
                <p className="font-medium text-neutral-100">
                  {batch.createdBy.username}
                </p>
                <p className="text-neutral-500">
                  {formatDateTH(batch.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {batch.type === "PROGRAM" ? (
                <Badge variant="orange">โปรแกรม</Badge>
              ) : (
                <Badge variant="info">สคริปต์</Badge>
              )}
              <Badge variant="neutral" className="font-mono text-neutral-200">
                {batch.prefix}
              </Badge>
              <Badge variant="neutral" className="tabular-nums text-neutral-200">
                {batch.durationDays} วัน
              </Badge>
            </div>
          </div>

          <TextArea
            readOnly
            wrapperClassName="flex min-h-0 flex-1 flex-col"
            value={keyLines}
            className="min-h-60 flex-1 resize-none font-mono leading-relaxed"
            aria-label="รายการคีย์ทั้งหมด"
          />
        </div>
      ) : null}
    </Modal>
  );
}

export default ViewKeysModal;
