export const HERTZ_GITHUB_REPO = "AntomyRider/HertzApk";
export const HERTZ_RELEASES_PAGE_URL = `https://github.com/${HERTZ_GITHUB_REPO}/releases`;

const ALLOWED_DOWNLOAD_HOSTS = new Set([
  "github.com",
  "objects.githubusercontent.com",
  "release-assets.githubusercontent.com",
]);

export type HertzReleaseDTO = {
  version: string;
  title: string;
  releaseDate: string | null;
  fileSize: string | null;
  assetName: string | null;
  downloadUrl: string | null;
  htmlUrl: string;
  changes: string[];
  isFallback: boolean;
};

export function isAllowedGitHubDownloadUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "https:") return false;
    if (!ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname)) return false;
    if (
      parsed.hostname === "github.com" &&
      !parsed.pathname.startsWith(`/${HERTZ_GITHUB_REPO}/`)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function parseVersionNumbers(str: string | null | undefined): [number, number, number] {
  if (!str) return [0, 0, 0];
  const match = String(str).match(/\d+(\.\d+)*/);
  if (!match) return [0, 0, 0];
  const parts = match[0].split(".").map((n) => Number(n) || 0);
  while (parts.length < 3) parts.push(0);
  return [parts[0], parts[1], parts[2]];
}

export function compareVersions(a: string, b: string): number {
  const pa = parseVersionNumbers(a);
  const pb = parseVersionNumbers(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

export function parseChangelogLines(body: string | null | undefined): string[] {
  if (!body || typeof body !== "string") return [];
  return body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*•]\s*/, ""))
    .filter(Boolean);
}
