import { getTranslations } from "next-intl/server";
import { ContentRepository } from "@/modules/content/repositories/content.repository";
import { resolvePackageShowcaseCards } from "@/modules/content/services/package-showcase.service";
import { GetContentSettingsUseCase } from "@/modules/content/use-cases/get-content-settings.use-case";
import { PackageRepository } from "@/modules/packages/repositories/package.repository";
import {
  PackagesBookingFlow,
  type PackagesBookingFlowLabels,
  type PackageTierItem,
} from "@/modules/reservations/components/packages-booking-flow";
import { ReservationRepository } from "@/modules/reservations/repositories/reservation.repository";
import { findNextAvailableDateStr } from "@/modules/reservations/services/slot-calculator.service";
import { BlackoutDateRepository } from "@/modules/schedules/repositories/blackout-date.repository";
import { GetBlackoutDatesUseCase } from "@/modules/schedules/use-cases/get-blackout-dates.use-case";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { GetGeneralSettingsUseCase } from "@/modules/settings/use-cases/get-general-settings.use-case";

export const dynamic = "force-dynamic";

interface PackagesBookingPageProps {
  searchParams?: Promise<{ package?: string }>;
}

export default async function PackagesBookingPage({ searchParams }: PackagesBookingPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const tPkg = await getTranslations("packagesPage");
  const tPkgSummary = await getTranslations("packagesSummary");

  // Fetch dynamic CMS content settings and master packages
  const contentRepository = new ContentRepository();
  const getContentUseCase = new GetContentSettingsUseCase(contentRepository);
  const content = await getContentUseCase.execute();
  const cmsPackages = content.packages;

  const packageRepository = new PackageRepository();
  const activePackages = await packageRepository.findActivePackages();

  const settingsRepository = new GeneralSettingsRepository();
  const getSettingsUseCase = new GetGeneralSettingsUseCase(settingsRepository);
  const generalSettings = await getSettingsUseCase.execute();
  const globalDpPercent = generalSettings.orders.downPaymentPercent;

  const blackoutRepository = new BlackoutDateRepository();
  const getBlackoutDatesUseCase = new GetBlackoutDatesUseCase(blackoutRepository);
  const blackoutDates = await getBlackoutDatesUseCase.execute();

  const reservationRepo = new ReservationRepository();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  const initialDateStr = findNextAvailableDateStr(tomorrowStr, blackoutDates);
  const initialOccupiedSessions = await reservationRepo.findConfirmedSessions(
    null,
    new Date(`${initialDateStr}T00:00:00.000Z`),
  );

  // Derive dynamic tiers from CMS Presentation Cards joined with Master Packages
  const resolvedCards = resolvePackageShowcaseCards(
    cmsPackages?.cards ?? [],
    activePackages,
    globalDpPercent,
    [tPkgSummary("pkg1Feat1"), tPkgSummary("pkg1Feat2"), tPkgSummary("pkg1Feat3")],
  );

  let packageTiers: PackageTierItem[] = resolvedCards.map((card) => ({
    id: card.id,
    title: card.title,
    description: card.description ?? undefined,
    thumbnailUrl: card.thumbnailUrl,
    badge: card.badge || undefined,
    price: card.price,
    dpPrice: card.dpPrice,
    duration: tPkgSummary("cardDurationLabel", { minutes: card.durationMinutes }),
    durationMinutes: card.durationMinutes,
    scope: tPkgSummary("cardScopeLabel", { count: card.editQuota }),
    feats: card.features,
    iconType: card.iconType,
  }));

  // Fallback if database is entirely unseeded
  if (packageTiers.length === 0) {
    const formatFallbackDp = (priceAmount: number) =>
      new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(Math.round((priceAmount * globalDpPercent) / 100));

    packageTiers = [
      {
        id: "pkg-single-1",
        title: tPkgSummary("pkg1Title"),
        thumbnailUrl: "/logo-bg.jpg",
        price: tPkgSummary("pkg1Price"),
        dpPrice: formatFallbackDp(450000),
        duration: tPkgSummary("pkg1Duration"),
        durationMinutes: 60,
        scope: tPkgSummary("pkg1Scope"),
        feats: [tPkgSummary("pkg1Feat1"), tPkgSummary("pkg1Feat2"), tPkgSummary("pkg1Feat3")],
        iconType: "single",
      },
      {
        id: "pkg-single-2",
        title: tPkgSummary("pkg2Title"),
        thumbnailUrl: "/logo-bg.jpg",
        price: tPkgSummary("pkg2Price"),
        dpPrice: formatFallbackDp(550000),
        duration: tPkgSummary("pkg2Duration"),
        durationMinutes: 90,
        scope: tPkgSummary("pkg2Scope"),
        feats: [tPkgSummary("pkg2Feat1"), tPkgSummary("pkg2Feat2"), tPkgSummary("pkg2Feat3")],
        iconType: "sparkles",
      },
      {
        id: "pkg-group-1",
        title: tPkgSummary("pkg3Title"),
        thumbnailUrl: "/logo-bg.jpg",
        price: tPkgSummary("pkg3Price"),
        dpPrice: formatFallbackDp(750000),
        duration: tPkgSummary("pkg3Duration"),
        durationMinutes: 60,
        scope: tPkgSummary("pkg3Scope"),
        feats: [tPkgSummary("pkg3Feat1"), tPkgSummary("pkg3Feat2"), tPkgSummary("pkg3Feat3")],
        iconType: "group",
      },
      {
        id: "pkg-group-2",
        title: tPkgSummary("pkg4Title"),
        thumbnailUrl: "/logo-bg.jpg",
        price: tPkgSummary("pkg4Price"),
        dpPrice: formatFallbackDp(950000),
        duration: tPkgSummary("pkg4Duration"),
        durationMinutes: 120,
        scope: tPkgSummary("pkg4Scope"),
        feats: [tPkgSummary("pkg4Feat1"), tPkgSummary("pkg4Feat2"), tPkgSummary("pkg4Feat3")],
        iconType: "group",
      },
    ];
  }

  const flowLabels: PackagesBookingFlowLabels = {
    step1Title: tPkg("step1Title"),
    step2Title: tPkg("step2Title"),
    step3Title: tPkg("step3Title"),
    viewDetails: tPkgSummary("viewDetails"),
    selectPackageCta: tPkgSummary("selectPackageCta"),
    selectedPackageCta: tPkg("selectedBadge"),
    monthYearSelector: tPkg("monthYearSelector"),
    dayMo: tPkg("dayMo"),
    dayTu: tPkg("dayTu"),
    dayWe: tPkg("dayWe"),
    dayTh: tPkg("dayTh"),
    dayFr: tPkg("dayFr"),
    daySa: tPkg("daySa"),
    daySu: tPkg("daySu"),
    selectedDateTitle: tPkg("selectedDateTitle"),
    selectedDateSubtitle: tPkg("selectedDateSubtitle"),
    operatingHoursBadge: tPkg("operatingHoursBadge", {
      start: generalSettings.orders.operatingHoursStart,
      end: generalSettings.orders.operatingHoursEnd,
    }),
    timePickerTitle: tPkg("timePickerTitle"),
    timePickerSubtitle: tPkg("timePickerSubtitle"),
    bookedSlotsTitle: tPkg("bookedSlotsTitle"),
    bookedSlotsCount: tPkg("bookedSlotsCount"),
    bookedClient1Name: tPkg("bookedClient1Name"),
    bookedClient1Time: tPkg("bookedClient1Time"),
    bookedClient2Name: tPkg("bookedClient2Name"),
    bookedClient2Time: tPkg("bookedClient2Time"),
    bookedBadge: tPkg("bookedBadge"),
    fullNameLabel: tPkg("fullNameLabel"),
    fullNamePlaceholder: tPkg("fullNamePlaceholder"),
    phoneLabel: tPkg("phoneLabel"),
    phonePlaceholder: tPkg("phonePlaceholder"),
    instagramLabel: tPkg("instagramLabel"),
    instagramPlaceholder: tPkg("instagramPlaceholder"),
    emailLabel: tPkg("emailLabel"),
    emailPlaceholder: tPkg("emailPlaceholder"),
    locationLabel: tPkg("locationLabel"),
    locationPlaceholder: tPkg("locationPlaceholder"),
    notesLabel: tPkg("notesLabel"),
    notesPlaceholder: tPkg("notesPlaceholder"),
    trackingNotice: tPkg("trackingNotice"),
    orderSummaryTitle: tPkg("orderSummaryTitle"),
    basePriceLabel: tPkg("basePriceLabel"),
    totalLabel: tPkg("totalLabel"),
    dpAmountLabel: tPkg("dpAmountLabel", { percent: globalDpPercent }),
    dpNotice: tPkg("dpNotice", { percent: globalDpPercent }),
    summaryClientTitle: tPkg("summaryClientTitle"),
    summaryClientEmpty: tPkg("summaryClientEmpty"),
    summaryNameLabel: tPkg("summaryNameLabel"),
    summaryContactLabel: tPkg("summaryContactLabel"),
    summaryIgLabel: tPkg("summaryIgLabel"),
    summaryLocationLabel: tPkg("summaryLocationLabel"),
    summaryNotesLabel: tPkg("summaryNotesLabel"),
    timePickerLabels: {
      sessionStartTimeLabel: tPkg("sessionStartTimeLabel"),
      hour: tPkg("timePickerHour"),
      minute: tPkg("timePickerMinute"),
      bufferTitle: tPkg("bufferNoticeTitle"),
      bufferDesc: tPkg("bufferNoticeDesc"),
      statusAvailable: tPkg("timeStatusAvailable"),
      statusConflict: tPkg("timeStatusConflict"),
      statusDetail: tPkg("timeStatusDetail"),
      conflictDetail: tPkg("timeConflictDetail"),
      durationEst: tPkg("sessionDurationEst"),
      bookedBadge: tPkg("bookedBadge"),
      availableBadge: tPkg("availableBadge"),
      placeholder: tPkg("timePlaceholder"),
    },
    dialogLabels: {
      bookNowCta: tPkg("bookNowCta"),
      orderSentTitle: tPkg("orderSentTitle"),
      orderSentSubtitle: tPkg("orderSentSubtitle"),
      orderSentDesc: tPkg("orderSentDesc"),
      orderRecapPackage: tPkg("orderRecapPackage"),
      orderRecapSchedule: tPkg("orderRecapSchedule"),
      orderRecapClient: tPkg("orderRecapClient"),
      orderRecapLocation: tPkg("orderRecapLocation"),
      orderRecapNotes: tPkg("notesLabel"),
      preliminaryInvoiceTitle: tPkg("preliminaryInvoiceTitle", { percent: globalDpPercent }),
      preliminaryInvoiceDesc: tPkg("preliminaryInvoiceDesc"),
      downloadInvoiceCta: tPkg("downloadInvoiceCta"),
      finishCta: tPkg("finishCta"),
      trackOrderCta: tPkg("trackOrderCta"),
      confirmWhatsappCta: tPkg("confirmWhatsappCta"),
      confirmWhatsappTemplate: tPkg.raw("confirmWhatsappTemplate") as string,
      dpPercent: globalDpPercent,
    },
    termsDialogLabels: {
      title: tPkg("termsDialogTitle"),
      subtitle: tPkg("termsDialogSubtitle"),
      checkboxLabel: tPkg("termsCheckboxLabel"),
      cancelCta: tPkg("termsCancelCta"),
      confirmCta: tPkg("termsConfirmCta"),
    },
  };

  return (
    <div className="flex flex-col flex-1 bg-background text-foreground">
      {/* Main Reservation Flow */}
      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Page Header */}
        <div className="pb-10 border-b border-border">
          <div className="flex flex-col gap-2 max-w-2xl">
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-foreground tracking-tight">
              {cmsPackages?.title || tPkg("headerTitle")}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              {cmsPackages?.subtitle || tPkg("headerSubtitle")}
            </p>
          </div>
        </div>

        {/* Interactive Step-by-Step Flow and Sidebar */}
        <PackagesBookingFlow
          packages={packageTiers}
          labels={flowLabels}
          generalSettings={generalSettings}
          initialOccupiedSlots={initialOccupiedSessions}
          initialPackageId={resolvedSearchParams.package}
          blackoutDates={blackoutDates}
          initialDateStr={initialDateStr}
        />
      </main>
    </div>
  );
}
