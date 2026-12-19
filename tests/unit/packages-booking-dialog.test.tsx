// @vitest-environment happy-dom

import fs from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  createReservationActionMock,
  getOccupiedSlotsActionMock,
  toastErrorMock,
  toastSuccessMock,
} = vi.hoisted(() => ({
  createReservationActionMock: vi.fn(),
  getOccupiedSlotsActionMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

const MESSAGES: Record<string, string> = {
  selectPackageHint: "Click any package to pick your date, time, and complete your reservation.",
  bookingDialogStepSchedule: "Date & Time",
  bookingDialogStepDetails: "Client Details",
  bookingDialogDescription:
    "Complete your session schedule and contact details to request this reservation.",
  changePackageCta: "Change Package",
  continueToDetailsCta: "Continue to Client Details",
  backToScheduleCta: "Back to Date & Time",
  blackoutDateLegend: "Dates marked in red strikethrough are closed.",
  blackoutDateTitle: "Studio Closed / Holiday Date",
  blackoutDateNotice: "Reservations are locked on this date ({reason}).",
  errClientRequired:
    "Full name, WhatsApp number, Instagram handle, active email, and shooting location are required.",
  errBookingFailed: "Failed to submit reservation.",
  bookingSuccess: "Reservation submitted!",
};

vi.mock("next-intl", () => ({
  useLocale: () => "en-US",
  useTranslations: () => (key: string, params?: Record<string, string | number>) => {
    let text = MESSAGES[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  },
}));

vi.mock("sonner", () => ({
  toast: {
    error: toastErrorMock,
    success: toastSuccessMock,
  },
}));

vi.mock("@/modules/reservations/actions/create-reservation.action", () => ({
  createReservationAction: createReservationActionMock,
}));

vi.mock("@/modules/reservations/actions/get-occupied-slots.action", () => ({
  getOccupiedSlotsAction: getOccupiedSlotsActionMock,
}));

vi.mock("@/modules/reservations/components/payment-proof-upload", () => ({
  PaymentProofUpload: () => null,
}));

vi.mock("@/modules/content/components/image-lightbox-trigger", () => ({
  ImageLightboxTrigger: ({
    children,
    className,
    stopPropagation,
  }: {
    children: React.ReactNode;
    className?: string;
    stopPropagation?: boolean;
  }) => (
    <button
      type="button"
      data-testid="package-lightbox-trigger"
      className={`relative ${className ?? ""}`}
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
      }}
    >
      {children}
    </button>
  ),
}));

import {
  PackagesBookingFlow,
  type PackagesBookingFlowLabels,
  type PackageTierItem,
} from "@/modules/reservations/components/packages-booking-flow";

const SAMPLE_PACKAGES: PackageTierItem[] = [
  {
    id: "pkg-solo-1",
    title: "Solo Classic",
    description: "Individual graduation portrait session.",
    thumbnailUrl: "/logo-bg.jpg",
    price: "IDR 450,000",
    dpPrice: "IDR 225,000",
    duration: "60 Minutes",
    durationMinutes: 60,
    scope: "25 Edited Photos",
    feats: ["25 Edited Photos", "1 Hour Session"],
    iconType: "single",
  },
  {
    id: "pkg-group-1",
    title: "Group Milestone",
    description: "Celebrate together with your cohort.",
    thumbnailUrl: "/logo-bg.jpg",
    price: "IDR 950,000",
    dpPrice: "IDR 475,000",
    duration: "120 Minutes",
    durationMinutes: 120,
    scope: "60 Edited Photos",
    feats: ["60 Edited Photos", "2 Hour Session"],
    iconType: "group",
  },
];

const SAMPLE_LABELS: PackagesBookingFlowLabels = {
  step1Title: "Select Package Tier",
  step2Title: "Choose Date & Time Slot",
  step3Title: "Client Details",
  viewDetails: "View Details",
  selectPackageCta: "Select Package",
  selectedPackageCta: "Selected",
  monthYearSelector: "December 2026",
  dayMo: "Mo",
  dayTu: "Tu",
  dayWe: "We",
  dayTh: "Th",
  dayFr: "Fr",
  daySa: "Sa",
  daySu: "Su",
  selectedDateTitle: "Portrait Session Schedule",
  selectedDateSubtitle: "Selected Date & Time",
  operatingHoursBadge: "Hours: 08:00 – 18:00 WIB",
  timePickerTitle: "Select Start Time",
  timePickerSubtitle: "Free to choose any operating time",
  bookedSlotsTitle: "Booked Sessions",
  bookedSlotsCount: "0 Booked",
  bookedClient1Name: "Sample Client A",
  bookedClient1Time: "08:30 – 10:00 WIB",
  bookedClient2Name: "Sample Client B",
  bookedClient2Time: "13:30 – 14:30 WIB",
  bookedBadge: "Booked",
  fullNameLabel: "Full Name",
  fullNamePlaceholder: "e.g. Alex Rivera",
  phoneLabel: "WhatsApp Phone Number",
  phonePlaceholder: "e.g. 081200000000",
  instagramLabel: "Instagram Handle",
  instagramPlaceholder: "e.g. @sample.handle",
  emailLabel: "Active Email Address",
  emailPlaceholder: "e.g. alex@example.com",
  locationLabel: "Shooting Location / Full Address",
  locationPlaceholder: "e.g. Sample Campus Park",
  notesLabel: "Special Notes",
  notesPlaceholder: "e.g. Arrive early",
  trackingNotice: "Used for tracking and delivery.",
  orderSummaryTitle: "Reservation Summary",
  basePriceLabel: "Package Base Price",
  totalLabel: "Total Investment",
  dpAmountLabel: "Required Down Payment (50%)",
  dpNotice: "50% Down Payment (DP) required.",
  summaryClientTitle: "Client & Location Details",
  summaryClientEmpty: "Fill in your details",
  summaryNameLabel: "Name",
  summaryContactLabel: "Contact",
  summaryIgLabel: "Instagram",
  summaryLocationLabel: "Location",
  summaryNotesLabel: "Notes",
  timePickerLabels: {
    sessionStartTimeLabel: "Session Start Time",
    hour: "Hour",
    minute: "Min",
    statusAvailable: "Time Slot Available",
    statusConflict: "Time Slot Already Booked",
    statusDetail: "Clear of conflicts",
    conflictDetail: "Slot already booked.",
    durationEst: "60 Minutes",
    bookedBadge: "Booked",
    availableBadge: "Available",
    placeholder: "Select start time",
  },
  dialogLabels: {
    bookNowCta: "Book Session Now",
    orderSentTitle: "Reservation Sent!",
    orderSentSubtitle: "Awaiting Approval",
    orderSentDesc: "Your request was received.",
    orderRecapPackage: "Selected Package",
    orderRecapSchedule: "Schedule",
    orderRecapClient: "Client",
    orderRecapLocation: "Location",
    orderRecapNotes: "Notes",
    preliminaryInvoiceTitle: "Down Payment (50%)",
    preliminaryInvoiceDesc: "Please complete DP.",
    downloadInvoiceCta: "Download Invoice",
    finishCta: "Back to Home",
  },
  termsDialogLabels: {
    title: "Booking Terms & Conditions",
    subtitle: "Please agree before booking",
    checkboxLabel: "I agree to all terms",
    cancelCta: "Back",
    confirmCta: "Agree & Create Booking",
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  getOccupiedSlotsActionMock.mockResolvedValue({ data: [] });
  createReservationActionMock.mockResolvedValue({ data: { code: "GRD-2026-0001" } });
});

afterEach(() => {
  cleanup();
});

describe("Packages Booking Popup Flow (TDD)", () => {
  it("opens the Date & Time popup immediately on package card or button click, even when re-selecting the same package", async () => {
    render(
      <PackagesBookingFlow
        packages={SAMPLE_PACKAGES}
        labels={SAMPLE_LABELS}
        initialDateStr="2026-12-25"
      />,
    );

    // Popup is closed by default without initialPackageId
    expect(screen.queryByRole("dialog")).toBeNull();

    // Tapping the thumbnail lightbox trigger must NOT open the booking popup
    const lightboxTriggers = screen.getAllByTestId("package-lightbox-trigger");
    fireEvent.click(lightboxTriggers[0]);
    expect(screen.queryByRole("dialog")).toBeNull();

    // Clicking the package select button opens the popup directly to Step 1 (Date & Time)
    const selectButtons = screen.getAllByRole("button", { name: "Select Package" });
    fireEvent.click(selectButtons[1]);

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Group Milestone");
    expect(dialog.textContent).toContain("IDR 950,000");
    expect(dialog.textContent).toContain("120 Minutes");
    expect(dialog.textContent).toContain("IDR 475,000");
    expect(dialog.textContent).toContain("Select Start Time");

    // Close the popup using Change Package
    fireEvent.click(screen.getByRole("button", { name: "Change Package" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    // Clicking the ALREADY-SELECTED package card again must re-open the popup
    const selectedBtn = screen.getByRole("button", { name: "Selected" });
    fireEvent.click(selectedBtn);
    const reopenedDialog = await screen.findByRole("dialog");
    expect(reopenedDialog.textContent).toContain("Group Milestone");
    expect(reopenedDialog.textContent).toContain("Select Start Time");
  });

  it("auto-opens the booking popup when initialPackageId matches a package", async () => {
    render(
      <PackagesBookingFlow
        packages={SAMPLE_PACKAGES}
        labels={SAMPLE_LABELS}
        initialPackageId="pkg-group-1"
        initialDateStr="2026-12-25"
      />,
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Group Milestone");
    expect(dialog.textContent).toContain("Select Start Time");
  });

  it("preserves entered client details when closing and switching packages, validates required fields, and completes booking flow", async () => {
    render(
      <PackagesBookingFlow
        packages={SAMPLE_PACKAGES}
        labels={SAMPLE_LABELS}
        initialDateStr="2026-12-25"
      />,
    );

    // Open Solo Classic
    fireEvent.click(screen.getByText("Solo Classic"));
    await screen.findByRole("dialog");

    // Advance to Step 2 (Client Details & Order Summary)
    fireEvent.click(screen.getByRole("button", { name: "Continue to Client Details" }));
    expect(screen.getByLabelText(/Full Name/i)).toBeTruthy();

    // Missing required fields trigger toast.error
    fireEvent.click(screen.getByRole("button", { name: "Book Session Now" }));
    expect(toastErrorMock).toHaveBeenCalledWith(MESSAGES.errClientRequired);

    // Enter partial client details
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: "Taylor Morgan" } });
    fireEvent.change(screen.getByLabelText(/WhatsApp Phone Number/i), {
      target: { value: "081200001234" },
    });

    // Close popup and switch to Group Milestone
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    fireEvent.click(screen.getByText("Group Milestone"));
    await screen.findByRole("dialog");

    // Starts at Step 1 (Date & Time)
    expect(screen.getByRole("button", { name: "Continue to Client Details" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Continue to Client Details" }));

    // Entered values are preserved across package switches
    expect((screen.getByLabelText(/Full Name/i) as HTMLInputElement).value).toBe("Taylor Morgan");
    expect((screen.getByLabelText(/WhatsApp Phone Number/i) as HTMLInputElement).value).toBe(
      "081200001234",
    );

    // Fill remaining required fields
    fireEvent.change(screen.getByLabelText(/Instagram Handle/i), {
      target: { value: "@taylor.demo" },
    });
    fireEvent.change(screen.getByLabelText(/Active Email Address/i), {
      target: { value: "taylor@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Shooting Location/i), {
      target: { value: "Sample University Park" },
    });

    // Open terms dialog and accept
    fireEvent.click(screen.getByRole("button", { name: "Book Session Now" }));
    await screen.findByText("Booking Terms & Conditions");
    fireEvent.click(screen.getByLabelText("I agree to all terms"));
    fireEvent.click(screen.getByRole("button", { name: "Agree & Create Booking" }));

    await waitFor(() => {
      expect(createReservationActionMock).toHaveBeenCalledWith(
        expect.objectContaining({
          packageId: "pkg-group-1",
          clientName: "Taylor Morgan",
          clientPhone: "081200001234",
          clientEmail: "taylor@example.com",
          instagramHandle: "@taylor.demo",
          campusName: "Sample University Park",
        }),
      );
      expect(toastSuccessMock).toHaveBeenCalledWith(MESSAGES.bookingSuccess);
    });

    // Confirmation dialog is visible
    expect(await screen.findByText("Reservation Sent!")).toBeTruthy();
  });

  it("blocks advancing past Step 1 when the initial date is blacked out", async () => {
    render(
      <PackagesBookingFlow
        packages={SAMPLE_PACKAGES}
        labels={SAMPLE_LABELS}
        initialPackageId="pkg-solo-1"
        initialDateStr="2026-12-25"
        blackoutDates={[
          {
            startDate: "2026-12-25",
            endDate: "2026-12-25",
            reason: "Studio Maintenance",
          },
        ]}
      />,
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Studio Maintenance");
    const continueBtn = screen.getByRole("button", {
      name: /Studio Closed \/ Holiday Date/i,
    }) as HTMLButtonElement;
    expect(continueBtn.disabled).toBe(true);
  });

  it("maintains en-US and id-ID translation key parity for all new booking dialog keys", () => {
    const enMessages = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "messages/en-US.json"), "utf8"),
    ) as Record<string, Record<string, string>>;
    const idMessages = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "messages/id-ID.json"), "utf8"),
    ) as Record<string, Record<string, string>>;

    const requiredKeys = [
      "selectPackageHint",
      "bookingDialogStepSchedule",
      "bookingDialogStepDetails",
      "bookingDialogDescription",
      "changePackageCta",
      "continueToDetailsCta",
      "backToScheduleCta",
    ];

    for (const key of requiredKeys) {
      expect(enMessages.packagesPage?.[key], `Missing en-US packagesPage.${key}`).toBeTruthy();
      expect(idMessages.packagesPage?.[key], `Missing id-ID packagesPage.${key}`).toBeTruthy();
    }
  });
});
