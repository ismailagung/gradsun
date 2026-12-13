/* cspell:ignore openxmlformats officedocument spreadsheetml */
import * as XLSX from "xlsx";
import type {
  FinancialRecapPackageBreakdown,
  FinancialRecapSummary,
  FinancialRecapTransactionItem,
} from "../use-cases/get-financial-recap.use-case";

export interface FinancialRecapExcelPayload {
  brandName: string;
  periodLabel: string;
  dateBasisLabel: string;
  summary: FinancialRecapSummary;
  packageBreakdown: FinancialRecapPackageBreakdown[];
  transactions: FinancialRecapTransactionItem[];
  labels: {
    sheetSummary: string;
    sheetTransactions: string;
    sheetPackages: string;
    brand: string;
    period: string;
    dateBasis: string;
    totalOrders: string;
    cancelledOrders: string;
    grossTotal: string;
    collectedTotal: string;
    outstandingTotal: string;
    collectionRate: string;
    colCode: string;
    colClient: string;
    colPhone: string;
    colPackage: string;
    colSessionDate: string;
    colCreatedAt: string;
    colStatus: string;
    colTotal: string;
    colPaid: string;
    colRemaining: string;
    colOrders: string;
  };
}

/**
 * Builds a multi-sheet .xlsx workbook buffer (Summary, Transactions, Package Breakdown).
 */
export function buildFinancialRecapWorkbook(payload: FinancialRecapExcelPayload): Uint8Array {
  const { labels, summary, packageBreakdown, transactions } = payload;
  const workbook = XLSX.utils.book_new();

  const summaryRows = [
    { Metric: labels.brand, Value: payload.brandName },
    { Metric: labels.period, Value: payload.periodLabel },
    { Metric: labels.dateBasis, Value: payload.dateBasisLabel },
    { Metric: labels.totalOrders, Value: summary.totalOrders },
    { Metric: labels.cancelledOrders, Value: summary.cancelledOrders },
    { Metric: labels.grossTotal, Value: summary.grossTotal },
    { Metric: labels.collectedTotal, Value: summary.collectedTotal },
    { Metric: labels.outstandingTotal, Value: summary.outstandingTotal },
    { Metric: labels.collectionRate, Value: `${summary.collectionRatePercent}%` },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet["!cols"] = [{ wch: 28 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, labels.sheetSummary);

  const txRows = transactions.map((tx) => ({
    [labels.colCode]: tx.code,
    [labels.colClient]: tx.clientName,
    [labels.colPhone]: tx.clientPhone,
    [labels.colPackage]: tx.packageTitle,
    [labels.colSessionDate]: tx.sessionDate,
    [labels.colCreatedAt]: tx.createdAt,
    [labels.colStatus]: tx.paymentStatusLabel,
    [labels.colTotal]: tx.grandTotal,
    [labels.colPaid]: tx.paidAmount,
    [labels.colRemaining]: tx.remainingBalance,
  }));
  const txSheet = XLSX.utils.json_to_sheet(txRows);
  txSheet["!cols"] = [
    { wch: 18 },
    { wch: 24 },
    { wch: 16 },
    { wch: 22 },
    { wch: 13 },
    { wch: 13 },
    { wch: 16 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
  ];
  XLSX.utils.book_append_sheet(workbook, txSheet, labels.sheetTransactions);

  const pkgRows = packageBreakdown.map((pkg) => ({
    [labels.colPackage]: pkg.packageTitle,
    [labels.colOrders]: pkg.orderCount,
    [labels.colTotal]: pkg.grossTotal,
    [labels.colPaid]: pkg.collectedTotal,
    [labels.colRemaining]: pkg.outstandingTotal,
  }));
  const pkgSheet = XLSX.utils.json_to_sheet(pkgRows);
  pkgSheet["!cols"] = [{ wch: 26 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(workbook, pkgSheet, labels.sheetPackages);

  const output = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return new Uint8Array(output);
}

/**
 * Triggers a browser download of the generated .xlsx workbook.
 */
export function downloadFinancialRecapExcel(
  payload: FinancialRecapExcelPayload,
  filename: string,
): void {
  const bytes = buildFinancialRecapWorkbook(payload);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
