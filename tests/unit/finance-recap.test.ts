import { describe, expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import type {
  FinanceReservationRecord,
  IFinanceRepository,
} from "@/modules/finance/repositories/finance.repository";
import { buildFinancialRecapWorkbook } from "@/modules/finance/services/finance-excel.service";
import { buildFinancialRecapPdfBytes } from "@/modules/finance/services/finance-pdf.service";
import { GetFinancialRecapUseCase } from "@/modules/finance/use-cases/get-financial-recap.use-case";

describe("Financial Recap Module (TDD)", () => {
  const sampleRecords: FinanceReservationRecord[] = [
    {
      id: "res-1",
      code: "GS-202612-001",
      clientName: "Alice Johnson",
      clientPhone: "6281234567890",
      campusName: "UI Depok",
      packageTitle: "Editorial Duo",
      downPaymentPercent: 30,
      packagePrice: 800000,
      addonsTotal: 200000,
      grandTotal: 1000000,
      status: "CONFIRMED",
      paymentStatus: "PAID_FULL",
      sessionDate: new Date("2026-12-10T03:00:00.000Z"),
      createdAt: new Date("2026-12-01T10:00:00.000Z"),
    },
    {
      id: "res-2",
      code: "GS-202612-002",
      clientName: "Brian Lee",
      clientPhone: "6281234567891",
      campusName: "ITB Ganesha",
      packageTitle: "Editorial Duo",
      downPaymentPercent: 30,
      packagePrice: 1000000,
      addonsTotal: 0,
      grandTotal: 1000000,
      status: "CONFIRMED",
      paymentStatus: "DP_PAID",
      sessionDate: new Date("2026-12-12T04:00:00.000Z"),
      createdAt: new Date("2026-12-02T10:00:00.000Z"),
    },
    {
      id: "res-3",
      code: "GS-202612-003",
      clientName: "Clara Tan",
      clientPhone: "6281234567892",
      campusName: "UGM",
      packageTitle: "Solo Signature",
      downPaymentPercent: 50,
      packagePrice: 500000,
      addonsTotal: 0,
      grandTotal: 500000,
      status: "PENDING_CONFIRMATION",
      paymentStatus: "UNPAID",
      sessionDate: new Date("2026-12-15T05:00:00.000Z"),
      createdAt: new Date("2026-11-28T10:00:00.000Z"),
    },
    {
      id: "res-4",
      code: "GS-202612-004",
      clientName: "Cancelled Client",
      clientPhone: "6281234567893",
      campusName: null,
      packageTitle: "Solo Signature",
      downPaymentPercent: 30,
      packagePrice: 500000,
      addonsTotal: 0,
      grandTotal: 500000,
      status: "CANCELLED",
      paymentStatus: "UNPAID",
      sessionDate: new Date("2026-12-11T05:00:00.000Z"),
      createdAt: new Date("2026-12-03T10:00:00.000Z"),
    },
  ];

  const createMockRepo = (
    records: FinanceReservationRecord[] = sampleRecords,
  ): IFinanceRepository => ({
    listReservationsInRange: vi.fn(async ({ startDate, endDate, dateBasis }) => {
      const startMs = new Date(`${startDate}T00:00:00.000Z`).getTime();
      const endMs = new Date(`${endDate}T23:59:59.999Z`).getTime();
      return records.filter((r) => {
        const target = dateBasis === "createdAt" ? r.createdAt : r.sessionDate;
        const ms = target.getTime();
        return ms >= startMs && ms <= endMs;
      });
    }),
  });

  describe("GetFinancialRecapUseCase", () => {
    it("computes gross, collected (full + DP), outstanding, and package breakdown for a custom sessionDate range", async () => {
      const repo = createMockRepo();
      const useCase = new GetFinancialRecapUseCase(repo);

      const result = await useCase.execute({
        startDate: "2026-12-01",
        endDate: "2026-12-31",
        dateBasis: "sessionDate",
        paymentFilter: "ALL",
      });

      expect(result.summary).toEqual({
        totalOrders: 3,
        cancelledOrders: 1,
        paidFullCount: 1,
        dpPaidCount: 1,
        unpaidCount: 1,
        grossTotal: 2500000,
        collectedTotal: 1300000, // 1,000,000 + 300,000 (30% DP)
        outstandingTotal: 1200000, // 700,000 + 500,000
        collectionRatePercent: 52,
      });

      expect(result.packageBreakdown).toEqual([
        {
          packageTitle: "Editorial Duo",
          orderCount: 2,
          grossTotal: 2000000,
          collectedTotal: 1300000,
          outstandingTotal: 700000,
        },
        {
          packageTitle: "Solo Signature",
          orderCount: 1,
          grossTotal: 500000,
          collectedTotal: 0,
          outstandingTotal: 500000,
        },
      ]);

      expect(result.transactions).toHaveLength(3);
      expect(result.transactions[0]?.code).toBe("GS-202612-001");
      expect(result.transactions[1]?.paidAmount).toBe(300000);
      expect(result.transactions[1]?.remainingBalance).toBe(700000);
    });

    it("supports filtering by createdAt date basis and payment status", async () => {
      const repo = createMockRepo();
      const useCase = new GetFinancialRecapUseCase(repo);

      const result = await useCase.execute({
        startDate: "2026-12-01",
        endDate: "2026-12-31",
        dateBasis: "createdAt",
        paymentFilter: "DP_PAID",
      });

      // res-3 was created in Nov, res-4 is cancelled, res-1 is PAID_FULL -> only res-2 matches
      expect(result.transactions).toHaveLength(1);
      expect(result.transactions[0]?.code).toBe("GS-202612-002");
      expect(result.summary.collectedTotal).toBe(300000);
      expect(result.summary.outstandingTotal).toBe(700000);
    });

    it("rejects invalid date ranges where startDate is after endDate", async () => {
      const repo = createMockRepo();
      const useCase = new GetFinancialRecapUseCase(repo);

      await expect(
        useCase.execute({
          startDate: "2026-12-20",
          endDate: "2026-12-01",
          dateBasis: "sessionDate",
          paymentFilter: "ALL",
        }),
      ).rejects.toThrow("Start date cannot be after end date");
    });
  });

  describe("buildFinancialRecapPdfBytes", () => {
    it("generates an invoice-themed multi-page PDF with studio logo XObject", () => {
      const transactions = Array.from({ length: 30 }, (_, idx) => ({
        id: `res-${idx + 1}`,
        code: `GS-202612-${String(idx + 1).padStart(3, "0")}`,
        clientName: `Client ${idx + 1}`,
        clientPhone: "6281234567890",
        packageTitle: "Editorial Duo",
        sessionDate: "2026-12-10",
        createdAt: "2026-12-01",
        paymentStatus: idx % 2 === 0 ? "PAID_FULL" : "DP_PAID",
        paymentStatusLabel: idx % 2 === 0 ? "Paid Full" : "DP Paid",
        grandTotal: 1000000,
        paidAmount: idx % 2 === 0 ? 1000000 : 300000,
        remainingBalance: idx % 2 === 0 ? 0 : 700000,
      }));

      const bytes = buildFinancialRecapPdfBytes({
        brandName: "Gradsun Studio",
        reportTitle: "FINANCIAL RECAP REPORT",
        periodLabel: "01 Dec 2026 - 31 Dec 2026",
        dateBasisLabel: "Session Date",
        generatedAtText: "13 Dec 2026, 21:50",
        summary: {
          totalOrders: 30,
          cancelledOrders: 0,
          paidFullCount: 15,
          dpPaidCount: 15,
          unpaidCount: 0,
          grossTotal: 30000000,
          collectedTotal: 19500000,
          outstandingTotal: 10500000,
          collectionRatePercent: 65,
        },
        packageBreakdown: [
          {
            packageTitle: "Editorial Duo",
            orderCount: 30,
            grossTotal: 30000000,
            collectedTotal: 19500000,
            outstandingTotal: 10500000,
          },
        ],
        transactions,
        labels: {
          period: "Period",
          dateBasis: "Date Basis",
          generatedAt: "Generated",
          totalOrders: "Total Orders",
          grossTotal: "Gross Order Value",
          collectedTotal: "Collected Revenue",
          outstandingTotal: "Outstanding Balance",
          packageBreakdownTitle: "Package Breakdown",
          transactionsTitle: "Transaction Details",
          colCode: "Code",
          colClient: "Client",
          colPackage: "Package",
          colDate: "Date",
          colStatus: "Status",
          colPaid: "Collected",
          colRemaining: "Remaining",
          colTotal: "Total",
          colOrders: "Orders",
          footerNote: "Generated by Gradsun Studio Finance",
          pageOf: "Page {page} of {total}",
        },
        logoJpeg: {
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
          width: 160,
          height: 160,
        },
      });

      const pdfText = new TextDecoder("latin1").decode(bytes);
      expect(pdfText.startsWith("%PDF-1.4")).toBe(true);
      expect(pdfText).toContain("/Im1 Do");
      expect(pdfText).toContain("FINANCIAL RECAP REPORT");
      expect(pdfText).toContain("Page 2 of 2");
      expect(pdfText.trim().endsWith("%%EOF")).toBe(true);
    });
  });

  describe("buildFinancialRecapWorkbook", () => {
    it("creates a 3-sheet Excel workbook with Summary, Transactions, and Package Breakdown", () => {
      const workbookBuffer = buildFinancialRecapWorkbook({
        brandName: "Gradsun Studio",
        periodLabel: "01 Dec 2026 - 31 Dec 2026",
        dateBasisLabel: "Session Date",
        summary: {
          totalOrders: 1,
          cancelledOrders: 0,
          paidFullCount: 1,
          dpPaidCount: 0,
          unpaidCount: 0,
          grossTotal: 1000000,
          collectedTotal: 1000000,
          outstandingTotal: 0,
          collectionRatePercent: 100,
        },
        packageBreakdown: [
          {
            packageTitle: "Editorial Duo",
            orderCount: 1,
            grossTotal: 1000000,
            collectedTotal: 1000000,
            outstandingTotal: 0,
          },
        ],
        transactions: [
          {
            id: "res-1",
            code: "GS-202612-001",
            clientName: "Alice Johnson",
            clientPhone: "6281234567890",
            packageTitle: "Editorial Duo",
            sessionDate: "2026-12-10",
            createdAt: "2026-12-01",
            paymentStatus: "PAID_FULL",
            paymentStatusLabel: "Paid Full",
            grandTotal: 1000000,
            paidAmount: 1000000,
            remainingBalance: 0,
          },
        ],
        labels: {
          sheetSummary: "Summary",
          sheetTransactions: "Transactions",
          sheetPackages: "By Package",
          brand: "Studio",
          period: "Period",
          dateBasis: "Date Basis",
          totalOrders: "Total Orders",
          cancelledOrders: "Cancelled",
          grossTotal: "Gross Order Value",
          collectedTotal: "Collected Revenue",
          outstandingTotal: "Outstanding Balance",
          collectionRate: "Collection Rate (%)",
          colCode: "Booking Code",
          colClient: "Client",
          colPhone: "Phone",
          colPackage: "Package",
          colSessionDate: "Session Date",
          colCreatedAt: "Order Date",
          colStatus: "Payment Status",
          colTotal: "Total",
          colPaid: "Collected",
          colRemaining: "Remaining",
          colOrders: "Orders",
        },
      });

      const parsed = XLSX.read(workbookBuffer, { type: "buffer" });
      expect(parsed.SheetNames).toEqual(["Summary", "Transactions", "By Package"]);
      const txRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(parsed.Sheets.Transactions);
      expect(txRows).toHaveLength(1);
      expect(txRows[0]?.["Booking Code"]).toBe("GS-202612-001");
      expect(txRows[0]?.Collected).toBe(1000000);
    });
  });
});
