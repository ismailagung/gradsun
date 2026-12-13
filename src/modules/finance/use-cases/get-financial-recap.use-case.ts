import type { IFinanceRepository } from "../repositories/finance.repository";
import {
  type GetFinancialRecapInput,
  getFinancialRecapSchema,
} from "../schemas/financial-recap.schema";

export interface FinancialRecapSummary {
  totalOrders: number;
  cancelledOrders: number;
  paidFullCount: number;
  dpPaidCount: number;
  unpaidCount: number;
  grossTotal: number;
  collectedTotal: number;
  outstandingTotal: number;
  collectionRatePercent: number;
}

export interface FinancialRecapPackageBreakdown {
  packageTitle: string;
  orderCount: number;
  grossTotal: number;
  collectedTotal: number;
  outstandingTotal: number;
}

export interface FinancialRecapTransactionItem {
  id: string;
  code: string;
  clientName: string;
  clientPhone: string;
  packageTitle: string;
  sessionDate: string;
  createdAt: string;
  paymentStatus: string;
  paymentStatusLabel: string;
  grandTotal: number;
  paidAmount: number;
  remainingBalance: number;
}

export interface FinancialRecapResult {
  filters: GetFinancialRecapInput;
  summary: FinancialRecapSummary;
  packageBreakdown: FinancialRecapPackageBreakdown[];
  transactions: FinancialRecapTransactionItem[];
}

function normalizePaymentCategory(paymentStatus: string): "PAID_FULL" | "DP_PAID" | "UNPAID" {
  const upper = (paymentStatus || "").toUpperCase();
  if (upper === "PAID_FULL" || upper === "PAID") return "PAID_FULL";
  if (upper === "DP_PAID") return "DP_PAID";
  return "UNPAID";
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export class GetFinancialRecapUseCase {
  constructor(private readonly financeRepo: IFinanceRepository) {}

  async execute(input: GetFinancialRecapInput): Promise<FinancialRecapResult> {
    const filters = getFinancialRecapSchema.parse(input);
    const records = await this.financeRepo.listReservationsInRange({
      startDate: filters.startDate,
      endDate: filters.endDate,
      dateBasis: filters.dateBasis,
    });

    let cancelledOrders = 0;
    const activeRecords = records.filter((record) => {
      if (record.status.toUpperCase() === "CANCELLED") {
        cancelledOrders += 1;
        return false;
      }
      return true;
    });

    const filteredRecords = activeRecords.filter((record) => {
      if (filters.paymentFilter === "ALL") return true;
      return normalizePaymentCategory(record.paymentStatus) === filters.paymentFilter;
    });

    let paidFullCount = 0;
    let dpPaidCount = 0;
    let unpaidCount = 0;
    let grossTotal = 0;
    let collectedTotal = 0;
    let outstandingTotal = 0;

    const packageMap = new Map<string, FinancialRecapPackageBreakdown>();

    const transactions: FinancialRecapTransactionItem[] = filteredRecords.map((record) => {
      const category = normalizePaymentCategory(record.paymentStatus);
      let paidAmount = 0;

      if (category === "PAID_FULL") {
        paidFullCount += 1;
        paidAmount = record.grandTotal;
      } else if (category === "DP_PAID") {
        dpPaidCount += 1;
        const pct = Math.min(100, Math.max(0, record.downPaymentPercent));
        paidAmount = Math.round((record.grandTotal * pct) / 100);
      } else {
        unpaidCount += 1;
        paidAmount = 0;
      }

      const remainingBalance = Math.max(0, record.grandTotal - paidAmount);
      grossTotal += record.grandTotal;
      collectedTotal += paidAmount;
      outstandingTotal += remainingBalance;

      const existingPkg = packageMap.get(record.packageTitle) ?? {
        packageTitle: record.packageTitle,
        orderCount: 0,
        grossTotal: 0,
        collectedTotal: 0,
        outstandingTotal: 0,
      };
      existingPkg.orderCount += 1;
      existingPkg.grossTotal += record.grandTotal;
      existingPkg.collectedTotal += paidAmount;
      existingPkg.outstandingTotal += remainingBalance;
      packageMap.set(record.packageTitle, existingPkg);

      return {
        id: record.id,
        code: record.code,
        clientName: record.clientName,
        clientPhone: record.clientPhone,
        packageTitle: record.packageTitle,
        sessionDate: toIsoDate(record.sessionDate),
        createdAt: toIsoDate(record.createdAt),
        paymentStatus: category,
        paymentStatusLabel: category,
        grandTotal: record.grandTotal,
        paidAmount,
        remainingBalance,
      };
    });

    const packageBreakdown = Array.from(packageMap.values()).sort(
      (a, b) => b.collectedTotal - a.collectedTotal || b.grossTotal - a.grossTotal,
    );

    const collectionRatePercent =
      grossTotal > 0 ? Math.round((collectedTotal / grossTotal) * 100) : 0;

    return {
      filters,
      summary: {
        totalOrders: filteredRecords.length,
        cancelledOrders,
        paidFullCount,
        dpPaidCount,
        unpaidCount,
        grossTotal,
        collectedTotal,
        outstandingTotal,
        collectionRatePercent,
      },
      packageBreakdown,
      transactions,
    };
  }
}
