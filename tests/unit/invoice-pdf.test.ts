import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildBalanceInvoiceFilename,
  buildInvoicePdfBytes,
  buildInvoicePdfFilename,
  buildSettlementReceiptFilename,
  buildTrackOrderDocumentFilename,
  parseBankInstructionLines,
  resolveTrackOrderDocumentMode,
} from "@/modules/reservations/services/invoice-pdf.service";

describe("Invoice PDF Download Generator (TDD)", () => {
  it("sanitizes booking code into clean filenames for invoice, balance invoice, and settlement receipt", () => {
    expect(buildInvoicePdfFilename("GS-SP1-2026-1583")).toBe("Invoice-GS-SP1-2026-1583.pdf");
    expect(buildInvoicePdfFilename("GS / 2026 * 01")).toBe("Invoice-GS-2026-01.pdf");
    expect(buildBalanceInvoiceFilename("GS-SP1-2026-1583")).toBe(
      "Invoice-Balance-GS-SP1-2026-1583.pdf",
    );
    expect(buildSettlementReceiptFilename("GS-SP1-2026-1583")).toBe(
      "Settlement-Receipt-GS-SP1-2026-1583.pdf",
    );
  });

  it("renders summaryRows for balance invoice and full settlement receipt history", () => {
    const bytes = buildInvoicePdfBytes({
      code: "GS-SP1-2026-1583",
      brandName: "Gradsun Studio",
      title: "Settlement Receipt",
      issueDateText: "08 Dec 2026",
      paymentStatusLabel: "PAID IN FULL",
      clientName: "Nadia Parker",
      clientPhone: "081234567890",
      sessionDateText: "20 Dec 2026",
      sessionTimeText: "09:00 WIB",
      studioRoomText: "Main Atelier Studio",
      items: [
        {
          name: "Single Package 1",
          quantity: 1,
          unitPriceFormatted: "Rp 450.000",
          subtotalFormatted: "Rp 450.000",
        },
      ],
      grandTotalLabel: "Grand Total",
      grandTotalFormatted: "Rp 450.000",
      summaryRows: [
        { label: "1. Down Payment (50%) - Paid", value: "Rp 225.000", emphasis: "muted" },
        { label: "2. Final Settlement - Paid", value: "Rp 225.000", emphasis: "muted" },
        { label: "Total Paid / Remaining Balance", value: "Rp 450.000 / Rp 0", emphasis: "strong" },
      ],
      footerNote: "Paid in full. Thank you!",
    });

    const pdfText = new TextDecoder("latin1").decode(bytes);
    expect(pdfText).toContain("Settlement Receipt");
    expect(pdfText).toContain("1. Down Payment");
    expect(pdfText).toContain("2. Final Settlement");
    expect(pdfText).toContain("Paid in full. Thank you!");
    expect(pdfText).toContain("0.10 g");
    expect(pdfText).toContain("1.00 g");
    expect(pdfText).toContain("re S");
  });

  it("embeds JPEG logo XObject when provided", () => {
    const fakeJpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
    const bytes = buildInvoicePdfBytes({
      code: "GS-SP1-2026-1583",
      brandName: "Gradsun Studio",
      title: "Booking Invoice",
      issueDateText: "08 Dec 2026",
      paymentStatusLabel: "Unpaid",
      clientName: "Nadia Parker",
      clientPhone: "081234567890",
      sessionDateText: "Sunday, 20 December 2026",
      sessionTimeText: "09:00 - 10:00 WIB",
      studioRoomText: "Main Atelier Studio",
      items: [
        {
          name: "Commencement Package",
          quantity: 1,
          unitPriceFormatted: "Rp 450.000",
          subtotalFormatted: "Rp 450.000",
        },
      ],
      grandTotalLabel: "Grand Total",
      grandTotalFormatted: "Rp 450.000",
      paymentInstructionsTitle: "Payment Instructions",
      bankLines: ["Bank Central Asia (BCA)", "8720192831"],
      logoJpeg: {
        bytes: fakeJpegBytes,
        width: 120,
        height: 120,
      },
    });

    const pdfText = new TextDecoder("latin1").decode(bytes);
    expect(pdfText).toContain("/Subtype /Image");
    expect(pdfText).toContain("/Filter /DCTDecode");
    expect(pdfText).toContain("/Im1 Do");
  });

  it("generates a valid PDF 1.4 document with xref table and invoice content", () => {
    const bytes = buildInvoicePdfBytes({
      code: "GS-SP1-2026-1583",
      brandName: "Gradsun Studio",
      title: "Booking Invoice",
      issueDateText: "08 Dec 2026",
      paymentStatusLabel: "Unpaid",
      clientName: "Nadia Parker",
      clientPhone: "081234567890",
      campusName: "Stanford University",
      instagramHandle: "@nadia.parker",
      sessionDateText: "Sunday, 20 December 2026",
      sessionTimeText: "09:00 - 10:00 WIB",
      studioRoomText: "Main Atelier Studio",
      items: [
        {
          name: "Commencement Package",
          quantity: 1,
          unitPriceFormatted: "Rp 450.000",
          subtotalFormatted: "Rp 450.000",
        },
        {
          name: "Extra Edited Photos (x2)",
          quantity: 2,
          unitPriceFormatted: "Rp 50.000",
          subtotalFormatted: "Rp 100.000",
        },
      ],
      grandTotalLabel: "Grand Total",
      grandTotalFormatted: "Rp 550.000",
      downPaymentLabel: "Down Payment Due (50%)",
      downPaymentFormatted: "Rp 225.000",
      remainingBalanceLabel: "Remaining Balance",
      remainingBalanceFormatted: "Rp 325.000",
      paymentInstructionsTitle: "Payment Instructions",
      bankLines: ["Bank Central Asia (BCA)", "8720192831", "Gradsun Studio Indonesia"],
    });

    const pdfText = new TextDecoder("latin1").decode(bytes);
    expect(pdfText.startsWith("%PDF-1.4\n")).toBe(true);
    expect(pdfText).toContain("%%EOF");
    expect(pdfText).toContain("xref");
    expect(pdfText).toContain("GS-SP1-2026-1583");
    expect(pdfText).toContain("Nadia Parker");
    expect(pdfText).toContain("Rp 550.000");
    expect(pdfText).toContain("8720192831");
  });

  it("wires a Download Invoice action inside InvoiceCard", () => {
    const cardPath = path.join(
      process.cwd(),
      "src/modules/reservations/components/invoice-card.tsx",
    );
    const content = fs.readFileSync(cardPath, "utf-8");

    expect(content).toContain("buildInvoicePdfBytes");
    expect(content).toContain("downloadInvoice");
    expect(content).toContain("resolvedLogoUrl");
    expect(content).toContain("parseBankInstructionLines");
    expect(content).not.toContain("proofAlreadyUploadedNote");
  });

  it("wires admin balance invoice and settlement receipt downloads inside AdminBookingsManager", () => {
    const adminBookingsPath = path.join(
      process.cwd(),
      "src/modules/reservations/components/admin-bookings-manager.tsx",
    );
    const content = fs.readFileSync(adminBookingsPath, "utf-8");

    expect(content).toContain("btnDownloadBalanceInvoice");
    expect(content).toContain("btnDownloadSettlementReceipt");
    expect(content).toContain("handleDownloadAdminDocument");
  });

  it("resolves Track Order PDF document mode for pending DP, verified DP, completed, and cancelled orders", () => {
    expect(resolveTrackOrderDocumentMode("PENDING_APPROVAL", "UNPAID")).toBe("dp_invoice");
    expect(resolveTrackOrderDocumentMode("CONFIRMED", "PENDING_VERIFICATION")).toBe("dp_invoice");
    expect(resolveTrackOrderDocumentMode("CONFIRMED", "DP_PAID")).toBe("balance_invoice");
    expect(resolveTrackOrderDocumentMode("IN_EDITING", "DP_PAID")).toBe("balance_invoice");
    expect(resolveTrackOrderDocumentMode("COMPLETED", "DP_PAID")).toBe("settlement_receipt");
    expect(resolveTrackOrderDocumentMode("COMPLETED", "FULLY_PAID")).toBe("settlement_receipt");
    expect(resolveTrackOrderDocumentMode("IN_EDITING", "PAID_FULL")).toBe("settlement_receipt");
    expect(resolveTrackOrderDocumentMode("CANCELLED", "DP_PAID")).toBeNull();
    expect(resolveTrackOrderDocumentMode("CANCELLED", "UNPAID")).toBeNull();

    expect(buildTrackOrderDocumentFilename("GS-2026-01", "dp_invoice")).toBe(
      "Invoice-GS-2026-01.pdf",
    );
    expect(buildTrackOrderDocumentFilename("GS-2026-01", "balance_invoice")).toBe(
      "Invoice-Balance-GS-2026-01.pdf",
    );
    expect(buildTrackOrderDocumentFilename("GS-2026-01", "settlement_receipt")).toBe(
      "Settlement-Receipt-GS-2026-01.pdf",
    );
  });

  it("parses custom bank instructions cleanly and falls back when blank", () => {
    expect(parseBankInstructionLines("Bank BCA\n\n8720192831", ["Fallback"])).toEqual([
      "Bank BCA",
      "8720192831",
    ]);
    expect(parseBankInstructionLines("  \n ", ["Bank BCA", "Fallback"])).toEqual([
      "Bank BCA",
      "Fallback",
    ]);
  });

  it("wires dynamic DP invoice, remaining balance invoice, and settlement receipt PDF download in OrderTrackerView", () => {
    const trackerPath = path.join(
      process.cwd(),
      "src/modules/reservations/components/order-tracker-view.tsx",
    );
    const content = fs.readFileSync(trackerPath, "utf-8");

    expect(content).toContain("resolveTrackOrderDocumentMode");
    expect(content).toContain("handleDownloadDocument");
    expect(content).toContain("downloadBalanceInvoiceCta");
    expect(content).toContain("downloadSettlementReceiptCta");
    expect(content).toContain("downloadInvoiceCta");
  });
});
