import { z } from "zod";
import idMessages from "../../../../messages/id-ID.json";

const d = idMessages.defaults;

export const brandingSettingsSchema = z.object({
  brandName: z.string().min(1, "Brand name is required"),
  brandTagline: z.string().default(d.brandingTagline),
  logoUrl: z.string().default("/gradsun-no-bg.png"),
  showBrandText: z.boolean().default(true),
});

export const footerSettingsSchema = z.object({
  description: z.string().default(d.footerDescription),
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
  copyrightText: z.string().default(d.footerCopyrightText),
  termsOfService: z.string().default(d.footerTermsOfService),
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
  bankTransferInstructions: z.string().default(d.ordersBankInstructions),
  qrisImageUrl: z.string().default(""),
  showQris: z.boolean().default(false),
  termsAndConditions: z.string().default(d.ordersTermsAndConditions),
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
    brandTagline: d.brandingTagline,
    logoUrl: "/gradsun-no-bg.png",
    showBrandText: true,
  },
  footer: {
    description: d.footerDescription,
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
    copyrightText: d.footerCopyrightText,
    termsOfService: d.footerTermsOfService,
  },
  orders: {
    downPaymentPercent: 50,
    trackingCodePrefix: "GS-",
    paymentDueHours: 24,
    operatingHoursStart: "08:00",
    operatingHoursEnd: "18:00",
    bankTransferInstructions: d.ordersBankInstructions,
    qrisImageUrl: "",
    showQris: false,
    termsAndConditions: d.ordersTermsAndConditions,
  },
};
