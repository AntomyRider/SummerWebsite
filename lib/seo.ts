import type { Metadata } from "next";

export const SITE_NAME = "Summer Hub";
export const DEFAULT_DESCRIPTION =
  "ศูนย์รวมสคริปต์และโปรแกรมจัดการอัตโนมัติ พร้อมระบบคีย์และเติมเงินออนไลน์";

export function getSiteUrl(): string {
  const raw =
    process.env.PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      return parsed.origin;
    } catch {
      // Fallback below if env value is invalid
    }
  }
  return "http://localhost:3000";
}

/**
 * Resolves the external public origin for HTTP redirects behind reverse proxies
 * and inside Docker standalone (where request.url may bind to 0.0.0.0:3000).
 */
export function getPublicOrigin(request: Request): string {
  const configured =
    process.env.PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid env URL and fall through to forwarded headers
    }
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const hostHeader = request.headers.get("host")?.split(",")[0]?.trim();
  const host = forwardedHost || hostHeader;

  if (
    host &&
    !host.startsWith("0.0.0.0") &&
    !host.startsWith("[::]") &&
    !host.startsWith("::")
  ) {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    const proto =
      forwardedProto === "https" || forwardedProto === "http"
        ? forwardedProto
        : new URL(request.url).protocol.replace(":", "");
    return `${proto}://${host}`;
  }

  return new URL(request.url).origin;
}

export type CreateMetadataOptions = {
  title?: string;
  description?: string;
  path?: string;
  image?: string | null;
  noIndex?: boolean;
};

export function createMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  noIndex = false,
}: CreateMetadataOptions = {}): Metadata {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  const trimmedDescription = description.trim() || DEFAULT_DESCRIPTION;
  const hasImage = Boolean(image && image.trim());

  return {
    ...(title ? { title } : {}),
    description: trimmedDescription,
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      title: fullTitle,
      description: trimmedDescription,
      type: "website",
      locale: "th_TH",
      siteName: SITE_NAME,
      ...(path ? { url: path } : {}),
      ...(hasImage ? { images: [{ url: image!.trim(), alt: fullTitle }] } : {}),
    },
    twitter: {
      card: hasImage ? "summary_large_image" : "summary",
      title: fullTitle,
      description: trimmedDescription,
      ...(hasImage ? { images: [image!.trim()] } : {}),
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}
