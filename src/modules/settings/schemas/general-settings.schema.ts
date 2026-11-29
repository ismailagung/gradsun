import { z } from "zod";

export const brandingSettingsSchema = z.object({
  brandName: z.string().min(1, "Brand name is required"),
  brandTagline: z.string().default("Graduation & Portraiture"),
  logoUrl: z.string().default("/gradsun-no-bg.png"),
  showBrandText: z.boolean().default(true),
});

export const footerSettingsSchema = z.object({
  description: z
    .string()
    .default(
      "Timeless editorial graduation portraiture celebrating personal achievement and academic milestones.",
    ),
  ownerName: z.string().default("Ismail Agung"),
  whatsappUrl: z.string().default("https://wa.me/6281234567890"),
  whatsappNumber: z.string().default("6281234567890"),
  showWhatsapp: z.boolean().default(true),
  instagramUrl: z.string().default("https://instagram.com/gradsun.studio"),
  instagramHandle: z.string().default("@gradsun.studio"),
  showInstagram: z.boolean().default(true),
  tiktokUrl: z.string().default("https://tiktok.com/@gradsun.studio"),
  tiktokHandle: z.string().default("@gradsun.studio"),
  showTiktok: z.boolean().default(false),
  youtubeUrl: z.string().default("https://youtube.com/@gradsun.studio"),
  youtubeHandle: z.string().default("@gradsun.studio"),
  showYoutube: z.boolean().default(false),
  email: z.string().email().or(z.literal("")).default("concierge@gradsun.studio"),
  showEmail: z.boolean().default(true),
  basecampAddress: z.string().default("Depok, Jawa Barat"),
  showBasecamp: z.boolean().default(true),
  copyrightText: z.string().default("All rights reserved."),
  termsOfService: z
    .string()
    .default(
      "Gradsun Studio provides professional graduation photography and portraiture services. All editorial works, photographs, and digital assets published on this platform remain the intellectual property of Gradsun Studio and the client as agreed upon. Unauthorized reproduction or commercial redistribution without prior written consent is strictly prohibited.",
    ),
});

export const orderSettingsSchema = z.object({
  downPaymentPercent: z.number().int().min(10).max(100).default(50),
  trackingCodePrefix: z.string().min(1).max(10).default("GS-"),
  paymentDueHours: z.number().int().positive().default(24),
  operatingHoursStart: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Format must be HH:MM")
    .default("08:00"),
  operatingHoursEnd: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Format must be HH:MM")
    .default("18:00"),
  bankTransferInstructions: z
    .string()
    .default(
      "Bank Central Asia (BCA)\nAccount: 012-3456-789\na.n Gradsun Studio\n\nPlease include your Booking Code in transfer remark.",
    ),
  qrisImageUrl: z.string().default(""),
  showQris: z.boolean().default(false),
  termsAndConditions: z
    .string()
    .default(
      "1. Down Payment (DP) is non-refundable in the event of unilateral client cancellation.\n2. Photo session schedules may be rescheduled a maximum of 1 time with notification at least D-3 before the session date.\n3. Late arrival at the session location may deduct from the shooting duration without extension compensation.\n4. Remaining balance settlement is made after the photo session concludes prior to proof curation & editing.",
    ),
});

export const generalSettingsSchema = z.object({
  branding: brandingSettingsSchema,
  footer: footerSettingsSchema,
  orders: orderSettingsSchema,
});

export type GeneralSettings = z.infer<typeof generalSettingsSchema>;
export type BrandingSettings = z.infer<typeof brandingSettingsSchema>;
export type FooterSettings = z.infer<typeof footerSettingsSchema>;
export type OrderSettings = z.infer<typeof orderSettingsSchema>;

export const DEFAULT_GENERAL_SETTINGS: GeneralSettings = {
  branding: {
    brandName: "Gradsun Studio",
    brandTagline: "Graduation & Portraiture",
    logoUrl: "/gradsun-no-bg.png",
    showBrandText: true,
  },
  footer: {
    description:
      "Timeless editorial graduation portraiture celebrating personal achievement and academic milestones.",
    ownerName: "Ismail Agung",
    whatsappUrl: "https://wa.me/6281234567890",
    whatsappNumber: "6281234567890",
    showWhatsapp: true,
    instagramUrl: "https://instagram.com/gradsun.studio",
    instagramHandle: "@gradsun.studio",
    showInstagram: true,
    tiktokUrl: "https://tiktok.com/@gradsun.studio",
    tiktokHandle: "@gradsun.studio",
    showTiktok: false,
    youtubeUrl: "https://youtube.com/@gradsun.studio",
    youtubeHandle: "@gradsun.studio",
    showYoutube: false,
    email: "concierge@gradsun.studio",
    showEmail: true,
    basecampAddress: "Depok, Jawa Barat",
    showBasecamp: true,
    copyrightText: "All rights reserved.",
    termsOfService:
      "Gradsun Studio provides professional graduation photography and portraiture services. All editorial works, photographs, and digital assets published on this platform remain the intellectual property of Gradsun Studio and the client as agreed upon. Unauthorized reproduction or commercial redistribution without prior written consent is strictly prohibited.",
  },
  orders: {
    downPaymentPercent: 50,
    trackingCodePrefix: "GS-",
    paymentDueHours: 24,
    operatingHoursStart: "08:00",
    operatingHoursEnd: "18:00",
    bankTransferInstructions:
      "Bank Central Asia (BCA)\nAccount: 012-3456-789\na.n Gradsun Studio\n\nPlease include your Booking Code in transfer remark.",
    qrisImageUrl: "",
    showQris: false,
    termsAndConditions:
      "1. Down Payment (DP) is non-refundable in the event of unilateral client cancellation.\n2. Photo session schedules may be rescheduled a maximum of 1 time with notification at least D-3 before the session date.\n3. Late arrival at the session location may deduct from the shooting duration without extension compensation.\n4. Remaining balance settlement is made after the photo session concludes prior to proof curation & editing.",
  },
};
