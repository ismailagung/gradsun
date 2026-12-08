export type TrackOrderDocumentMode = "dp_invoice" | "balance_invoice" | "settlement_receipt";

function sanitizeCodeForFilename(code: string): string {
  const sanitized = code
    .trim()
    .replace(/[^A-Za-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return sanitized || "Booking";
}

/**
 * Generates a clean, filesystem-safe PDF filename for an invoice code.
 */
export function buildInvoicePdfFilename(code: string): string {
  return `Invoice-${sanitizeCodeForFilename(code)}.pdf`;
}

/**
 * Generates a PDF filename for an admin remaining-balance invoice.
 */
export function buildBalanceInvoiceFilename(code: string): string {
  return `Invoice-Balance-${sanitizeCodeForFilename(code)}.pdf`;
}

/**
 * Generates a PDF filename for an admin full-settlement receipt.
 */
export function buildSettlementReceiptFilename(code: string): string {
  return `Settlement-Receipt-${sanitizeCodeForFilename(code)}.pdf`;
}

/**
 * Determines which client PDF document matches the current booking and payment states.
 * Cancelled bookings return null so no payment or settlement CTA is shown.
 */
export function resolveTrackOrderDocumentMode(
  status: string,
  paymentStatus: string,
): TrackOrderDocumentMode | null {
  const normalizedStatus = (status || "").toUpperCase();
  const normalizedPayment = (paymentStatus || "").toUpperCase();

  if (normalizedStatus === "CANCELLED") {
    return null;
  }

  if (
    normalizedStatus === "COMPLETED" ||
    normalizedStatus === "DELIVERED" ||
    normalizedPayment === "PAID_FULL" ||
    normalizedPayment === "FULLY_PAID"
  ) {
    return "settlement_receipt";
  }

  if (normalizedPayment === "DP_PAID") {
    return "balance_invoice";
  }

  return "dp_invoice";
}

/**
 * Generates the appropriate PDF filename for a resolved Track Order document mode.
 */
export function buildTrackOrderDocumentFilename(
  code: string,
  mode: TrackOrderDocumentMode,
): string {
  switch (mode) {
    case "settlement_receipt":
      return buildSettlementReceiptFilename(code);
    case "balance_invoice":
      return buildBalanceInvoiceFilename(code);
    case "dp_invoice":
      return buildInvoicePdfFilename(code);
  }
}

/**
 * Normalizes multi-line bank transfer instructions with a default line list fallback.
 */
export function parseBankInstructionLines(
  instructions: string | undefined | null,
  fallbackLines: string[],
): string[] {
  const parsed = (instructions ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : fallbackLines;
}

export interface ParsedBankTransferDisplay {
  bankName: string | null;
  accountNumber: string | null;
  copyableAccountNumber: string | null;
  otherLines: string[];
}

/**
 * Extracts a highlighted bank account number (and digits-only copy target) alongside
 * bank name and remaining notes from multi-line CMS transfer instructions.
 */
export function parseBankTransferDisplay(
  instructions: string | undefined | null,
): ParsedBankTransferDisplay {
  const lines = parseBankInstructionLines(instructions, []);
  if (lines.length === 0) {
    return {
      bankName: null,
      accountNumber: null,
      copyableAccountNumber: null,
      otherLines: [],
    };
  }

  let accountLineIdx = -1;
  let accountNumber: string | null = null;
  let copyableAccountNumber: string | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    const match = line.match(/(\d[\d\s-]{4,}\d)/);
    if (match?.[1]) {
      const digitsOnly = match[1].replace(/\D/g, "");
      if (digitsOnly.length >= 6) {
        accountLineIdx = i;
        accountNumber = match[1].trim();
        copyableAccountNumber = digitsOnly;
        break;
      }
    }
  }

  const remaining = lines.filter((_, idx) => idx !== accountLineIdx);
  const bankName = remaining[0] ?? null;
  const otherLines = remaining.slice(1);

  return {
    bankName,
    accountNumber,
    copyableAccountNumber,
    otherLines,
  };
}
