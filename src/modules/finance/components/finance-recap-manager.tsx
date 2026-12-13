"use client";

import {
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  Package,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/common/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { getFinancialRecapAction } from "../actions/get-financial-recap.action";
import type { DATE_BASIS_OPTIONS, PAYMENT_FILTER_OPTIONS } from "../schemas/financial-recap.schema";
import { downloadFinancialRecapExcel } from "../services/finance-excel.service";
import { downloadFinancialRecapPdf, loadLogoAsJpeg } from "../services/finance-pdf.service";
import type { FinancialRecapResult } from "../use-cases/get-financial-recap.use-case";

interface FinanceRecapManagerProps {
  initialRecap: FinancialRecapResult;
  brandName: string;
  logoUrl: string;
}

type DateBasis = (typeof DATE_BASIS_OPTIONS)[number];
type PaymentFilter = (typeof PAYMENT_FILTER_OPTIONS)[number];

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function toLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function FinanceRecapManager({
  initialRecap,
  brandName,
  logoUrl,
}: FinanceRecapManagerProps) {
  const t = useTranslations("adminFinance");
  const [recap, setRecap] = useState<FinancialRecapResult>(initialRecap);
  const [startDate, setStartDate] = useState(initialRecap.filters.startDate);
  const [endDate, setEndDate] = useState(initialRecap.filters.endDate);
  const [dateBasis, setDateBasis] = useState<DateBasis>(initialRecap.filters.dateBasis);
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>(
    initialRecap.filters.paymentFilter,
  );
  const [isPending, startTransition] = useTransition();
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const getPaymentBadgeInfo = (status: string) => {
    if (status === "PAID_FULL") {
      return { label: t("statusPaidFull"), variant: "default" as const };
    }
    if (status === "DP_PAID") {
      return { label: t("statusDpPaid"), variant: "secondary" as const };
    }
    return { label: t("statusUnpaid"), variant: "outline" as const };
  };

  const fetchRecap = (nextFilters: {
    startDate: string;
    endDate: string;
    dateBasis: DateBasis;
    paymentFilter: PaymentFilter;
  }) => {
    if (nextFilters.startDate > nextFilters.endDate) {
      toast.error(t("invalidRangeError"));
      return;
    }

    startTransition(async () => {
      try {
        const res = await getFinancialRecapAction(nextFilters);
        if (res?.serverError || res?.validationErrors || !res?.data) {
          toast.error(res?.serverError || t("loadError"));
          return;
        }
        setRecap(res.data);
      } catch {
        toast.error(t("loadError"));
      }
    });
  };

  const handleApplyPreset = (preset: "7d" | "thisMonth" | "lastMonth" | "thisYear") => {
    const now = new Date();
    let nextStart = "";
    let nextEnd = toLocalYmd(now);

    if (preset === "7d") {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      nextStart = toLocalYmd(d);
    } else if (preset === "thisMonth") {
      nextStart = toLocalYmd(new Date(now.getFullYear(), now.getMonth(), 1));
      nextEnd = toLocalYmd(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    } else if (preset === "lastMonth") {
      nextStart = toLocalYmd(new Date(now.getFullYear(), now.getMonth() - 1, 1));
      nextEnd = toLocalYmd(new Date(now.getFullYear(), now.getMonth(), 0));
    } else {
      nextStart = toLocalYmd(new Date(now.getFullYear(), 0, 1));
      nextEnd = toLocalYmd(new Date(now.getFullYear(), 11, 31));
    }

    setStartDate(nextStart);
    setEndDate(nextEnd);
    fetchRecap({ startDate: nextStart, endDate: nextEnd, dateBasis, paymentFilter });
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRecap({ startDate, endDate, dateBasis, paymentFilter });
  };

  const localizedTransactions = recap.transactions.map((tx) => ({
    ...tx,
    paymentStatusLabel: getPaymentBadgeInfo(tx.paymentStatus).label,
  }));

  const periodLabel = `${recap.filters.startDate} - ${recap.filters.endDate}`;
  const dateBasisLabel =
    recap.filters.dateBasis === "createdAt" ? t("basisCreatedAt") : t("basisSessionDate");

  const handleExportExcel = () => {
    setIsExportingExcel(true);
    try {
      downloadFinancialRecapExcel(
        {
          brandName,
          periodLabel,
          dateBasisLabel,
          summary: recap.summary,
          packageBreakdown: recap.packageBreakdown,
          transactions: localizedTransactions,
          labels: {
            sheetSummary: t("excelSheetSummary"),
            sheetTransactions: t("excelSheetTransactions"),
            sheetPackages: t("excelSheetPackages"),
            brand: t("pdfLabelBrand"),
            period: t("pdfLabelPeriod"),
            dateBasis: t("pdfLabelDateBasis"),
            totalOrders: t("kpiTotalOrders"),
            cancelledOrders: t("kpiCancelledCount", { count: recap.summary.cancelledOrders }),
            grossTotal: t("kpiGrossTotal"),
            collectedTotal: t("kpiCollectedTotal"),
            outstandingTotal: t("kpiOutstandingTotal"),
            collectionRate: t("excelColCollectionRate"),
            colCode: t("colCode"),
            colClient: t("colClient"),
            colPhone: t("colPhone"),
            colPackage: t("colPackage"),
            colSessionDate: t("colSessionDate"),
            colCreatedAt: t("colCreatedAt"),
            colStatus: t("colStatus"),
            colTotal: t("colTotal"),
            colPaid: t("colPaid"),
            colRemaining: t("colRemaining"),
            colOrders: t("colOrders"),
          },
        },
        `financial-recap-${recap.filters.startDate}-to-${recap.filters.endDate}.xlsx`,
      );
      toast.success(t("exportExcelSuccess"));
    } catch {
      toast.error(t("exportError"));
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      const logoJpeg = await loadLogoAsJpeg(logoUrl || "/gradsun-no-bg.png");
      const generatedAtText = new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date());

      downloadFinancialRecapPdf(
        {
          brandName,
          reportTitle: t("pdfReportTitle"),
          periodLabel,
          dateBasisLabel,
          generatedAtText,
          summary: recap.summary,
          packageBreakdown: recap.packageBreakdown,
          transactions: localizedTransactions,
          labels: {
            period: t("pdfLabelPeriod"),
            dateBasis: t("pdfLabelDateBasis"),
            generatedAt: t("pdfLabelGeneratedAt"),
            totalOrders: t("kpiTotalOrders"),
            grossTotal: t("kpiGrossTotal"),
            collectedTotal: t("kpiCollectedTotal"),
            outstandingTotal: t("kpiOutstandingTotal"),
            packageBreakdownTitle: t("packageBreakdownTitle"),
            transactionsTitle: t("transactionsTitle"),
            colCode: t("colCode"),
            colClient: t("colClient"),
            colPackage: t("colPackage"),
            colDate: t("colSessionDate"),
            colStatus: t("colStatus"),
            colPaid: t("colPaid"),
            colRemaining: t("colRemaining"),
            colTotal: t("colTotal"),
            colOrders: t("colOrders"),
            footerNote: t("pdfFooterNote", { brand: brandName }),
            pageOf: t("pdfPageOf"),
          },
          logoJpeg,
        },
        `financial-recap-${recap.filters.startDate}-to-${recap.filters.endDate}.pdf`,
      );
      toast.success(t("exportPdfSuccess"));
    } catch {
      toast.error(t("exportError"));
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{t("subtitle")}</p>
        </div>

        <div className="flex w-full sm:w-auto items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 flex-1 sm:h-8 sm:flex-none gap-1.5 text-xs"
            onClick={handleExportExcel}
            disabled={isExportingExcel || isPending}
          >
            {isExportingExcel ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="size-3.5 text-emerald-600" />
            )}
            <span>{t("btnExportExcel")}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-11 flex-1 sm:h-8 sm:flex-none gap-1.5 text-xs shadow-xs"
            onClick={() => void handleExportPdf()}
            disabled={isExportingPdf || isPending}
          >
            {isExportingPdf ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <FileText className="size-3.5" />
            )}
            <span>{t("btnExportPdf")}</span>
          </Button>
        </div>
      </div>

      {/* Filter & Custom Date Range Card */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">{t("filterTitle")}</CardTitle>
          </div>
          <CardDescription className="text-xs">{t("filterDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs rounded-full"
              disabled={isPending}
              onClick={() => handleApplyPreset("7d")}
            >
              {t("preset7d")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs rounded-full"
              disabled={isPending}
              onClick={() => handleApplyPreset("thisMonth")}
            >
              {t("presetThisMonth")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs rounded-full"
              disabled={isPending}
              onClick={() => handleApplyPreset("lastMonth")}
            >
              {t("presetLastMonth")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs rounded-full"
              disabled={isPending}
              onClick={() => handleApplyPreset("thisYear")}
            >
              {t("presetThisYear")}
            </Button>
          </div>

          <form
            onSubmit={handleApplyFilters}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="finance-start" className="text-xs font-medium">
                {t("labelStartDate")}
              </Label>
              <Input
                id="finance-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 sm:h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="finance-end" className="text-xs font-medium">
                {t("labelEndDate")}
              </Label>
              <Input
                id="finance-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 sm:h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="finance-basis" className="text-xs font-medium">
                {t("labelDateBasis")}
              </Label>
              <Select
                value={dateBasis}
                onValueChange={(val) => setDateBasis(val as DateBasis)}
                disabled={isPending}
              >
                <SelectTrigger id="finance-basis" className="h-9 sm:h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sessionDate" className="text-xs">
                    {t("basisSessionDate")}
                  </SelectItem>
                  <SelectItem value="createdAt" className="text-xs">
                    {t("basisCreatedAt")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="finance-payment" className="text-xs font-medium">
                {t("labelPaymentFilter")}
              </Label>
              <Select
                value={paymentFilter}
                onValueChange={(val) => setPaymentFilter(val as PaymentFilter)}
                disabled={isPending}
              >
                <SelectTrigger id="finance-payment" className="h-9 sm:h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">
                    {t("filterAll")}
                  </SelectItem>
                  <SelectItem value="PAID_FULL" className="text-xs">
                    {t("statusPaidFull")}
                  </SelectItem>
                  <SelectItem value="DP_PAID" className="text-xs">
                    {t("statusDpPaid")}
                  </SelectItem>
                  <SelectItem value="UNPAID" className="text-xs">
                    {t("statusUnpaid")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              size="sm"
              className="h-11 sm:h-8 w-full gap-1.5 text-xs"
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Calendar className="size-3.5" />
              )}
              <span>{t("btnApplyFilter")}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 4-Card KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="bg-card shadow-xs border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="pb-1.5">
            <CardDescription className="text-xs flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <Wallet className="size-3.5 shrink-0" />
              <span className="truncate">{t("kpiCollectedTotal")}</span>
            </CardDescription>
            <CardTitle className="font-mono text-base sm:text-xl font-bold text-foreground">
              {formatIdr(recap.summary.collectedTotal)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              {t("kpiCollectionRate", { percent: recap.summary.collectionRatePercent })}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-xs">
          <CardHeader className="pb-1.5">
            <CardDescription className="text-xs flex items-center gap-1.5">
              <TrendingUp className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{t("kpiGrossTotal")}</span>
            </CardDescription>
            <CardTitle className="font-mono text-base sm:text-xl font-bold text-foreground">
              {formatIdr(recap.summary.grossTotal)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">{periodLabel}</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-xs">
          <CardHeader className="pb-1.5">
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Download className="size-3.5 shrink-0 text-amber-500" />
              <span className="truncate">{t("kpiOutstandingTotal")}</span>
            </CardDescription>
            <CardTitle className="font-mono text-base sm:text-xl font-bold text-foreground">
              {formatIdr(recap.summary.outstandingTotal)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              {t("kpiPaymentBreakdown", {
                paid: recap.summary.paidFullCount,
                dp: recap.summary.dpPaidCount,
                unpaid: recap.summary.unpaidCount,
              })}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-xs">
          <CardHeader className="pb-1.5">
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Package className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{t("kpiTotalOrders")}</span>
            </CardDescription>
            <CardTitle className="font-mono text-base sm:text-xl font-bold text-foreground">
              {recap.summary.totalOrders}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              {t("kpiCancelledCount", { count: recap.summary.cancelledOrders })}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Package Revenue Breakdown */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-base font-medium">
            {t("packageBreakdownTitle")}
          </CardTitle>
          <CardDescription className="text-xs">{t("packageBreakdownDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          {recap.packageBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">{t("emptyRecap")}</p>
          ) : (
            <div className="space-y-3">
              {recap.packageBreakdown.map((pkg) => {
                const ratio =
                  pkg.grossTotal > 0 ? Math.round((pkg.collectedTotal / pkg.grossTotal) * 100) : 0;
                return (
                  <div
                    key={pkg.packageTitle}
                    className="rounded-lg border border-border/70 bg-background/60 p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-sm text-foreground truncate">
                          {pkg.packageTitle}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {t("packageOrdersBadge", { count: pkg.orderCount })}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-xs font-bold text-primary">
                          {formatIdr(pkg.collectedTotal)}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {` / ${formatIdr(pkg.grossTotal)}`}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, ratio))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction Details (Mobile Cards + Desktop Table) */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-base font-medium">
            {t("transactionsTitle")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("transactionsCountDesc", { count: recap.transactions.length })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {localizedTransactions.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">{t("emptyRecap")}</p>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden space-y-3">
                {localizedTransactions.map((tx) => {
                  const badge = getPaymentBadgeInfo(tx.paymentStatus);
                  return (
                    <div
                      key={tx.id}
                      className="rounded-lg border border-border/80 bg-background/60 p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-mono text-xs font-semibold text-primary">{tx.code}</p>
                          <p className="font-medium text-sm text-foreground truncate">
                            {tx.clientName}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {tx.packageTitle}
                          </p>
                        </div>
                        <Badge variant={badge.variant} className="shrink-0 text-[11px]">
                          {badge.label}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-md bg-muted/40 p-2.5 text-xs">
                        <div>
                          <p className="text-[10px] text-muted-foreground">{t("colPaid")}</p>
                          <p className="font-mono font-bold text-primary">
                            {formatIdr(tx.paidAmount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">{t("colRemaining")}</p>
                          <p className="font-mono text-muted-foreground">
                            {formatIdr(tx.remainingBalance)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground">{t("colTotal")}</p>
                          <p className="font-mono font-medium">{formatIdr(tx.grandTotal)}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{`${t("colSessionDate")}: ${tx.sessionDate}`}</span>
                        <span>{`${t("colCreatedAt")}: ${tx.createdAt}`}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("colCode")}</TableHead>
                      <TableHead>{t("colClient")}</TableHead>
                      <TableHead>{t("colPackage")}</TableHead>
                      <TableHead>{t("colSessionDate")}</TableHead>
                      <TableHead>{t("colStatus")}</TableHead>
                      <TableHead className="text-right">{t("colPaid")}</TableHead>
                      <TableHead className="text-right">{t("colRemaining")}</TableHead>
                      <TableHead className="text-right">{t("colTotal")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {localizedTransactions.map((tx) => {
                      const badge = getPaymentBadgeInfo(tx.paymentStatus);
                      return (
                        <TableRow key={tx.id}>
                          <TableCell className="font-mono text-xs font-semibold text-primary">
                            {tx.code}
                          </TableCell>
                          <TableCell className="font-medium text-xs text-foreground">
                            {tx.clientName}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {tx.packageTitle}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {tx.sessionDate}
                          </TableCell>
                          <TableCell>
                            <Badge variant={badge.variant} className="text-[11px]">
                              {badge.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-bold text-primary">
                            {formatIdr(tx.paidAmount)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-muted-foreground">
                            {formatIdr(tx.remainingBalance)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-medium">
                            {formatIdr(tx.grandTotal)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
