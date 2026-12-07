import { FileText, MessageSquare, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/common/components/ui/card";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { GetGeneralSettingsUseCase } from "@/modules/settings/use-cases/get-general-settings.use-case";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("termsPage");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function TermsPage() {
  const t = await getTranslations("termsPage");

  const settingsRepo = new GeneralSettingsRepository();
  const settingsUseCase = new GetGeneralSettingsUseCase(settingsRepo);
  const settings = await settingsUseCase.execute();

  const termsContent = settings.footer.termsOfService;
  const paragraphs = termsContent.split("\n").filter((p) => p.trim().length > 0);

  return (
    <div className="flex-1 bg-background text-foreground py-8 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-10">
        {/* Header Section */}
        <div className="space-y-4 text-center sm:text-left border-b border-border pb-8">
          <Badge variant="outline" className="gap-1.5 text-xs px-3 py-1 font-mono">
            <ShieldCheck className="size-3.5 text-primary" />
            <span>{t("badge")}</span>
          </Badge>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground">
            {t("title")}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
            {t("subtitle")}
          </p>
          <div className="text-xs font-mono text-muted-foreground pt-1">
            <span>{t("lastUpdated", { date: t("defaultDate") })}</span>
          </div>
        </div>

        {/* Legal Clauses Card */}
        <Card className="bg-card border-border shadow-xs rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-border bg-muted/20 pb-4">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">{t("officialPolicyTitle")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-8 space-y-4">
            {paragraphs.map((paragraph) => (
              <p
                key={paragraph.slice(0, 32)}
                className="text-sm sm:text-base text-foreground/90 font-sans leading-relaxed"
              >
                {paragraph}
              </p>
            ))}
          </CardContent>
        </Card>

        {/* Contact Concierge Callout */}
        <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <MessageSquare className="size-4 text-primary" />
              <h2 className="text-sm sm:text-base font-semibold text-foreground font-serif">
                {t("contactPromptTitle")}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {t("contactPromptDesc")}
            </p>
          </div>

          <Button
            asChild
            size="default"
            className="w-full sm:w-auto h-11 sm:h-8 rounded-full shrink-0"
          >
            <Link href="/contact">
              <span>{t("contactCta")}</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
