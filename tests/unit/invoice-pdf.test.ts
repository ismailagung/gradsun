import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildInvoicePdfBytes,
  buildInvoicePdfFilename,
} from "@/modules/reservations/services/invoice-pdf.service";

describe("Invoice PDF Download Generator (TDD)", () => {
  it("sanitizes booking code into a clean PDF filename", () => {
    expect(buildInvoicePdfFilename("GS-SP1-2026-1583")).toBe("Invoice-GS-SP1-2026-1583.pdf");
    expect(buildInvoicePdfFilename("GS / 2026 * 01")).toBe("Invoice-GS-2026-01.pdf");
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
    expect(content).toContain("proofAlreadyUploadedNote");
  });
});
