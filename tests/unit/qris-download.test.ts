import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseBankTransferDisplay } from "@/modules/reservations/services/invoice-document-meta";
import {
  buildQrisDownloadFilename,
  resolveQrisFileExtension,
} from "@/modules/reservations/services/qris-download";

describe("QRIS Download, Bank Highlight & Pure Invoice Preview (TDD)", () => {
  it("builds safe QRIS download filenames from booking code and MIME type", () => {
    expect(resolveQrisFileExtension("image/png")).toBe("png");
    expect(resolveQrisFileExtension("image/jpeg")).toBe("jpg");
    expect(resolveQrisFileExtension("image/webp")).toBe("webp");
    expect(resolveQrisFileExtension("application/octet-stream")).toBe("png");

    expect(buildQrisDownloadFilename("GS-SP1-2026-1583", "image/webp")).toBe(
      "QRIS-Gradsun-GS-SP1-2026-1583.webp",
    );
    expect(buildQrisDownloadFilename("GS / 2026 * 01", "image/png")).toBe(
      "QRIS-Gradsun-GS-2026-01.png",
    );
    expect(buildQrisDownloadFilename(undefined, "image/jpeg")).toBe("QRIS-Gradsun.jpg");
  });

  it("extracts highlighted bank account number and digits-only copy target from CMS instructions", () => {
    const parsed = parseBankTransferDisplay(
      "Bank Central Asia (BCA)\nAccount: 012-3456-789\na.n Gradsun Studio\n\nInclude Booking Code in remark.",
    );

    expect(parsed.bankName).toBe("Bank Central Asia (BCA)");
    expect(parsed.accountNumber).toBe("012-3456-789");
    expect(parsed.copyableAccountNumber).toBe("0123456789");
    expect(parsed.otherLines).toEqual(["a.n Gradsun Studio", "Include Booking Code in remark."]);
  });

  it("passes dynamic bankTransferInstructions from /invoice/[code]/page.tsx into pure preview InvoiceCard", () => {
    const pagePath = path.join(process.cwd(), "src/app/invoice/[code]/page.tsx");
    const content = fs.readFileSync(pagePath, "utf-8");

    expect(content).toContain(
      "bankTransferInstructions={settings.orders.bankTransferInstructions}",
    );
  });

  it("keeps InvoiceCard as a pure printable/PDF document preview without redundant payment widgets", () => {
    const cardPath = path.join(
      process.cwd(),
      "src/modules/reservations/components/invoice-card.tsx",
    );
    const content = fs.readFileSync(cardPath, "utf-8");

    expect(content).toContain("parseBankInstructionLines");
    expect(content).toContain("handleDownloadPdf");
    expect(content).toContain("handlePrint");
    expect(content).not.toContain("PaymentProofUpload");
    expect(content).not.toContain("QrisDownloadButton");
    expect(content).not.toContain("WhatsAppDispatchButton");
  });

  it("exposes highlighted bank copy, QrisDownloadButton, and PaymentProofUpload on BookingConfirmationDialog and OrderTrackerView", () => {
    const trackerPath = path.join(
      process.cwd(),
      "src/modules/reservations/components/order-tracker-view.tsx",
    );
    const dialogPath = path.join(
      process.cwd(),
      "src/modules/reservations/components/booking-confirmation-dialog.tsx",
    );

    const trackerContent = fs.readFileSync(trackerPath, "utf-8");
    const dialogContent = fs.readFileSync(dialogPath, "utf-8");

    expect(trackerContent).toContain("QrisDownloadButton");
    expect(trackerContent).toContain('t("downloadQris")');
    expect(trackerContent).toContain("PaymentProofUpload");
    expect(trackerContent).toContain("parseBankTransferDisplay");

    expect(dialogContent).toContain("QrisDownloadButton");
    expect(dialogContent).toContain('tPage("downloadQris")');
    expect(dialogContent).toContain("PaymentProofUpload");
    expect(dialogContent).toContain("parseBankTransferDisplay");
    expect(dialogContent).toContain('tPage("copyAccountNumber")');
  });

  it("provides matching en-US and id-ID translations for QRIS and bank copy actions", () => {
    const enMessages = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "messages/en-US.json"), "utf-8"),
    ) as Record<string, Record<string, string>>;
    const idMessages = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "messages/id-ID.json"), "utf-8"),
    ) as Record<string, Record<string, string>>;

    for (const ns of ["invoice", "trackOrderPage", "packagesPage"] as const) {
      expect(enMessages[ns]?.downloadQris).toBeTruthy();
      expect(idMessages[ns]?.downloadQris).toBeTruthy();
    }
    for (const ns of ["trackOrderPage", "packagesPage"] as const) {
      expect(enMessages[ns]?.copyAccountNumber).toBeTruthy();
      expect(idMessages[ns]?.copyAccountNumber).toBeTruthy();
    }
  });
});
