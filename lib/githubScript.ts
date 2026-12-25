import "server-only";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { cleanGitHubPath, cleanGitHubRepo } from "@/lib/script";

export type SyncedGitHubScript = {
  contentGzip: Uint8Array<ArrayBuffer>;
  rawSize: number;
  gzipSize: number;
  sha: string;
};

export function compressScriptGzip(content: string): {
  contentGzip: Uint8Array<ArrayBuffer>;
  rawSize: number;
  gzipSize: number;
} {
  const rawBuffer = Buffer.from(content, "utf8");
  const compressed = zlib.gzipSync(rawBuffer, { level: 9 });
  const copy = new Uint8Array(new ArrayBuffer(compressed.byteLength));
  copy.set(compressed);
  return {
    contentGzip: copy,
    rawSize: rawBuffer.byteLength,
    gzipSize: copy.byteLength,
  };
}

export function decompressScriptGzip(
  gzipBytes: Uint8Array | Buffer
): string {
  return zlib.gunzipSync(gzipBytes).toString("utf8");
}

export async function fetchAndCompressScriptFromGitHub({
  repo,
  branch,
  path,
}: {
  repo: string;
  branch: string;
  path: string;
}): Promise<SyncedGitHubScript> {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    throw new Error("ยังไม่ได้ตั้งค่า GITHUB_TOKEN ใน Environment Variables");
  }

  const cleanedRepo = cleanGitHubRepo(repo);
  const cleanedBranch = (branch || "main").trim() || "main";
  const cleanedPath = cleanGitHubPath(path);

  if (!cleanedRepo.includes("/") || !cleanedPath) {
    throw new Error("รูปแบบ GitHub Repo หรือ Path ไม่ถูกต้อง (เช่น owner/repo)");
  }

  const encodedPath = cleanedPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  const apiUrl = `https://api.github.com/repos/${cleanedRepo}/contents/${encodedPath}?ref=${encodeURIComponent(
    cleanedBranch
  )}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "summer-loader",
  };

  const res = await fetch(apiUrl, { headers, cache: "no-store" });
  if (!res.ok) {
    let ghMessage = "";
    try {
      const errBody = (await res.json()) as { message?: string };
      ghMessage = errBody?.message ?? "";
    } catch {
      // ignore non-JSON error body
    }

    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `GITHUB_TOKEN ไม่มีสิทธิ์เข้าถึง Repository นี้ (${ghMessage || res.status})`
      );
    }
    if (res.status === 404) {
      throw new Error(
        `ไม่พบ Repository, Branch หรือไฟล์ (${cleanedRepo}@${cleanedBranch}:${cleanedPath})`
      );
    }
    throw new Error(
      `ดึงไฟล์จาก GitHub ไม่สำเร็จ (${res.status}${ghMessage ? `: ${ghMessage}` : ""})`
    );
  }

  const data = (await res.json()) as {
    content?: string;
    encoding?: string;
    sha?: string;
    type?: string;
  };

  if (data.type && data.type !== "file") {
    throw new Error("Path ที่ระบุไม่ใช่ไฟล์ (อาจเป็นโฟลเดอร์)");
  }

  const sha = data.sha ?? "";
  let rawContent: string | null = null;

  if (data.content && data.encoding === "base64") {
    rawContent = Buffer.from(data.content.replace(/\n/g, ""), "base64").toString(
      "utf8"
    );
  } else if (sha) {
    // Fallback for files > 1 MB via Git Blobs API
    const blobUrl = `https://api.github.com/repos/${cleanedRepo}/git/blobs/${encodeURIComponent(
      sha
    )}`;
    const blobRes = await fetch(blobUrl, { headers, cache: "no-store" });
    if (blobRes.ok) {
      const blobData = (await blobRes.json()) as {
        content?: string;
        encoding?: string;
      };
      if (blobData.content && blobData.encoding === "base64") {
        rawContent = Buffer.from(
          blobData.content.replace(/\n/g, ""),
          "base64"
        ).toString("utf8");
      }
    }
  }

  if (rawContent === null) {
    throw new Error("ไม่สามารถถอดรหัสเนื้อหาไฟล์จาก GitHub ได้");
  }

  const compressed = compressScriptGzip(rawContent);
  return {
    ...compressed,
    sha,
  };
}

export function verifyGitHubWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;

  const expected = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex")}`;

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader, "utf8");

  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
