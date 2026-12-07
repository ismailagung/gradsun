import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildQrisDownloadFilename,
  resolveQrisFileExtension,
} from "@/modules/reservations/services/qris-download";

describe("QRIS Download on Invoice (TDD)", () => {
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

  it("passes showQris and qrisImageUrl from /invoice/[code]/page.tsx into InvoiceCard", () => {
    const pagePath = path.join(process.cwd(), "src/app/invoice/[code]/page.tsx");
    const content = fs.readFileSync(pagePath, "utf-8");

    expect(content).toContain("showQris={settings.orders.showQris}");
    expect(content).toContain("qrisImageUrl={settings.orders.qrisImageUrl}");
  });

  it("renders QRIS image and QrisDownloadButton inside InvoiceCard only when QRIS is active", () => {
    const cardPath = path.join(
      process.cwd(),
      "src/modules/reservations/components/invoice-card.tsx",
    );
    const content = fs.readFileSync(cardPath, "utf-8");

    expect(content).toContain("showQris");
    expect(content).toContain("qrisImageUrl");
    expect(content).toContain("QrisDownloadButton");
    expect(content).toContain('t("downloadQris")');
  });

  it("exposes QrisDownloadButton inside OrderTrackerView and BookingConfirmationDialog when QRIS is active", () => {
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
    expect(dialogContent).toContain("QrisDownloadButton");
    expect(dialogContent).toContain('tPage("downloadQris")');
  });

  it("provides matching en-US and id-ID translations for downloadQris across invoice surfaces", () => {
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
    expect(enMessages.invoice?.qrisAlt).toBeTruthy();
    expect(idMessages.invoice?.qrisAlt).toBeTruthy();
  });
});
