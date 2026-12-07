/* cspell:ignore noopener noreferrer */
/**
 * Maps an image MIME type to a safe download file extension.
 */
export function resolveQrisFileExtension(mimeType?: string | null): string {
  const normalized = (mimeType ?? "").toLowerCase().split(";")[0]?.trim() ?? "";

  switch (normalized) {
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    case "image/png":
      return "png";
    default:
      return "png";
  }
}

/**
 * Formats a sanitized QRIS barcode filename scoped to the reservation code when provided.
 */
export function buildQrisDownloadFilename(bookingCode?: string, mimeType?: string | null): string {
  const ext = resolveQrisFileExtension(mimeType);
  const safeCode = (bookingCode ?? "")
    .trim()
    .replace(/[^A-Za-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return safeCode ? `QRIS-Gradsun-${safeCode}.${ext}` : `QRIS-Gradsun.${ext}`;
}

function triggerAnchorDownload(href: string, filename: string): void {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * Downloads the configured QRIS payment barcode image cleanly across cross-origin buckets.
 */
export async function downloadQrisImage(qrisImageUrl: string, bookingCode?: string): Promise<void> {
  if (!qrisImageUrl || typeof window === "undefined") {
    return;
  }

  try {
    const response = await fetch(qrisImageUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const blob = await response.blob();
    const filename = buildQrisDownloadFilename(bookingCode, blob.type);
    const objectUrl = URL.createObjectURL(blob);

    try {
      triggerAnchorDownload(objectUrl, filename);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
  } catch {
    const fallbackName = buildQrisDownloadFilename(bookingCode);
    if (qrisImageUrl.startsWith("data:") || qrisImageUrl.startsWith("/")) {
      triggerAnchorDownload(qrisImageUrl, fallbackName);
    } else {
      window.open(qrisImageUrl, "_blank", "noopener,noreferrer");
    }
  }
}
