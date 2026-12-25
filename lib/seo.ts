import type { Metadata } from "next";

export const SITE_NAME = "Summer Hub";
export const DEFAULT_DESCRIPTION =
  "ศูนย์รวมสคริปต์และโปรแกรมจัดการอัตโนมัติ พร้อมระบบคีย์และเติมเงินออนไลน์";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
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
