const DEFAULT_ROOT_PREFIX = "GS";
const MAX_CODE_ATTEMPTS = 5;

export interface FormatBookingCodeInput {
  rootPrefix?: string | null;
  packagePrefix?: string | null;
  year: number;
  serialDigits: string;
  isManual?: boolean;
}

export interface GenerateUniqueBookingCodeInput {
  rootPrefix?: string | null;
  packagePrefix?: string | null;
  date: Date;
  isManual?: boolean;
  isCodeTaken: (code: string) => Promise<boolean>;
}

/** Strips non-alphanumeric characters (such as trailing hyphens) and normalizes to uppercase. */
export function normalizeCodeSegment(raw?: string | null): string {
  if (!raw) return "";
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

/**
 * Formats a hierarchical reservation code:
 * - Web: `<ROOT>-<PKG>-<YEAR>-<SERIAL>` (or `<ROOT>-<YEAR>-<SERIAL>` if package prefix is unset)
 * - Manual: `<ROOT>-<PKG>-M-<YEAR>-<SERIAL>` (or `<ROOT>-M-<YEAR>-<SERIAL>` if unset)
 */
export function formatBookingCode({
  rootPrefix,
  packagePrefix,
  year,
  serialDigits,
  isManual = false,
}: FormatBookingCodeInput): string {
  const root = normalizeCodeSegment(rootPrefix) || DEFAULT_ROOT_PREFIX;
  const pkg = normalizeCodeSegment(packagePrefix);
  const parts = [root, pkg, isManual ? "M" : "", String(year), serialDigits].filter(Boolean);
  return parts.join("-");
}

/** Generates a unique 4-digit random reservation code using the configured studio & package prefixes. */
export async function generateUniqueBookingCode({
  rootPrefix,
  packagePrefix,
  date,
  isManual = false,
  isCodeTaken,
}: GenerateUniqueBookingCodeInput): Promise<string> {
  const year = date.getUTCFullYear();

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const serialDigits = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = formatBookingCode({
      rootPrefix,
      packagePrefix,
      year,
      serialDigits,
      isManual,
    });
    if (!(await isCodeTaken(candidate))) {
      return candidate;
    }
  }

  return formatBookingCode({
    rootPrefix,
    packagePrefix,
    year,
    serialDigits: Date.now().toString().slice(-4),
    isManual,
  });
}
