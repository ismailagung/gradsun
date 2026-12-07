const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,}$/;
const DRIVE_PATH_ID_REGEX = /\/file\/d\/([a-zA-Z0-9_-]{10,})(?:\/|$)/;
const DRIVE_FOLDER_REGEX = /^https?:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//i;
const GOOGLE_HOSTED_IMG_REGEX =
  /^https?:\/\/lh\d+\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/i;

const DRIVE_DEFAULT_WIDTH = 1600;

/**
 * Extracts a Google Drive file ID from share, preview, open, uc, thumbnail,
 * or googleusercontent URLs. Returns null for folder links or other hosts.
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const lhMatch = trimmed.match(GOOGLE_HOSTED_IMG_REGEX);
  if (lhMatch?.[1]) {
    return lhMatch[1];
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.hostname !== "drive.google.com") {
    return null;
  }

  if (DRIVE_FOLDER_REGEX.test(trimmed)) {
    return null;
  }

  const pathMatch = parsed.pathname.match(DRIVE_PATH_ID_REGEX);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  if (
    parsed.pathname === "/open" ||
    parsed.pathname === "/uc" ||
    parsed.pathname === "/thumbnail" ||
    parsed.pathname.startsWith("/u/")
  ) {
    const queryId = parsed.searchParams.get("id");
    if (queryId && DRIVE_ID_PATTERN.test(queryId)) {
      return queryId;
    }
  }

  return null;
}

/**
 * Normalizes CMS image URLs. Google Drive file links are converted to Google's
 * direct CDN image endpoint (`lh3.googleusercontent.com/d/<ID>=w1600`) so they
 * load reliably without Drive session cookie/ORB blocks when paired with `no-referrer`.
 */
export function normalizeCmsImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  const driveFileId = extractGoogleDriveFileId(trimmed);
  if (driveFileId) {
    return `https://lh3.googleusercontent.com/d/${driveFileId}=w${DRIVE_DEFAULT_WIDTH}`;
  }

  return trimmed;
}

/** Returns true when the URL points to a Google Drive hosted image endpoint. */
export function isGoogleDriveImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  return extractGoogleDriveFileId(trimmed) !== null;
}

/** Returns true when the URL is a Google Drive folder link instead of a file link. */
export function isGoogleDriveFolderUrl(rawUrl: string): boolean {
  return DRIVE_FOLDER_REGEX.test(rawUrl.trim());
}

/** Checks whether a string is safe to pass to next/image without throwing synchronously. */
export function isValidImagePreviewSrc(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") || trimmed.startsWith("data:image/")) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
