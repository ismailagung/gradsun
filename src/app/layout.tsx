import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { JsonLd } from "@/common/components/json-ld";
import { NavigationProgress } from "@/common/components/shared/navigation-progress";
import { SiteFooter } from "@/common/components/shared/site-footer";
import { SiteHeader } from "@/common/components/shared/site-header";
import { Toaster } from "@/common/components/ui/sonner";
import { TooltipProvider } from "@/common/components/ui/tooltip";
import { env } from "@/env";
import { getCachedGeneralSettings } from "@/modules/settings/services/general-settings-cache.service";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("app");
  const baseUrl = (env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: t("title"),
      template: `%s | ${t("title")}`,
    },
    description: t("description"),
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: baseUrl,
      siteName: t("title"),
      locale: "id_ID",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, messages, settings] = await Promise.all([
    getLocale(),
    getMessages(),
    getCachedGeneralSettings(),
  ]);

  return (
    <html lang={locale.split("-")[0]} className={`${plusJakarta.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased bg-background text-foreground min-h-screen flex flex-col overflow-x-hidden">
        <NextIntlClientProvider messages={messages}>
          <TooltipProvider>
            <NavigationProgress />
            <JsonLd />
            <SiteHeader branding={settings.branding} />
            <div className="flex-1 flex flex-col min-w-0">{children}</div>
            <SiteFooter footer={settings.footer} branding={settings.branding} />
            <Toaster />
          </TooltipProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
