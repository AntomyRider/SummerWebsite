import { NextResponse } from "next/server";
import {
  compareVersions,
  HERTZ_GITHUB_REPO,
  HERTZ_RELEASES_PAGE_URL,
  isAllowedGitHubDownloadUrl,
  parseChangelogLines,
  type HertzReleaseDTO,
} from "@/lib/hertzRelease";

type GitHubAsset = {
  name?: string;
  size?: number;
  browser_download_url?: string;
};

type GitHubRelease = {
  tag_name?: string;
  name?: string;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  html_url?: string;
  published_at?: string;
  created_at?: string;
  assets?: GitHubAsset[];
};

const RELEASES_API_URL = `https://api.github.com/repos/${HERTZ_GITHUB_REPO}/releases?per_page=10`;

function buildFallbackRelease(): HertzReleaseDTO {
  return {
    version: "ล่าสุด",
    title: "Hertz Manager",
    releaseDate: null,
    fileSize: null,
    assetName: null,
    downloadUrl: null,
    htmlUrl: HERTZ_RELEASES_PAGE_URL,
    changes: [],
    isFallback: true,
  };
}

function formatFileSize(bytes?: number): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export async function GET() {
  try {
    const res = await fetch(RELEASES_API_URL, {
      headers: {
        "User-Agent": "Summer-Hub",
        Accept: "application/vnd.github+json",
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { release: buildFallbackRelease() },
        {
          status: 200,
          headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
        }
      );
    }

    const raw = (await res.json()) as unknown;
    const list = Array.isArray(raw)
      ? (raw as GitHubRelease[]).filter((r) => !r.draft && Boolean(r.tag_name))
      : [];

    if (list.length === 0) {
      return NextResponse.json(
        { release: buildFallbackRelease() },
        {
          status: 200,
          headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
        }
      );
    }

    // Pick highest semantic version (same rule as Desktop update.service.js)
    const sorted = [...list].sort((a, b) =>
      compareVersions(b.tag_name ?? "", a.tag_name ?? "")
    );
    const latest = sorted[0];
    const assets = Array.isArray(latest.assets) ? latest.assets : [];

    const preferredAsset =
      assets.find((a) => a.name?.toLowerCase().endsWith(".exe")) ??
      assets.find((a) => a.name?.toLowerCase().endsWith(".zip")) ??
      assets.find((a) => a.name?.toLowerCase().endsWith(".apk")) ??
      assets[0] ??
      null;

    const candidateDownload = preferredAsset?.browser_download_url ?? "";
    const safeDownloadUrl =
      candidateDownload && isAllowedGitHubDownloadUrl(candidateDownload)
        ? candidateDownload
        : null;

    const candidateHtml = latest.html_url ?? "";
    const safeHtmlUrl =
      candidateHtml && isAllowedGitHubDownloadUrl(candidateHtml)
        ? candidateHtml
        : HERTZ_RELEASES_PAGE_URL;

    const release: HertzReleaseDTO = {
      version: latest.tag_name ?? "ล่าสุด",
      title:
        latest.name && latest.name.trim()
          ? latest.name.trim()
          : `Hertz Manager (${latest.tag_name ?? "ล่าสุด"})`,
      releaseDate: latest.published_at ?? latest.created_at ?? null,
      fileSize: formatFileSize(preferredAsset?.size),
      assetName: preferredAsset?.name ?? null,
      downloadUrl: safeDownloadUrl,
      htmlUrl: safeHtmlUrl,
      changes: parseChangelogLines(latest.body),
      isFallback: false,
    };

    return NextResponse.json(
      { release },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { release: buildFallbackRelease() },
      {
        status: 200,
        headers: { "Cache-Control": "public, s-maxage=60" },
      }
    );
  }
}
