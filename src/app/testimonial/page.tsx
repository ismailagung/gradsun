import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { TestimonialSubmissionForm } from "@/modules/testimonials/components/testimonial-submission-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("testimonialPage");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: {
      title: t("metaTitle"),
      description: t("metaDescription"),
      type: "website",
    },
  };
}

export default async function TestimonialPage() {
  const t = await getTranslations("testimonialPage");

  return (
    <div className="flex-1 bg-background text-foreground py-10 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-8">
        <div className="space-y-3">
          <Link
            href="/#testimonials"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>{t("backToReviews")}</span>
          </Link>
          <div className="space-y-2 pt-1">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary font-semibold block">
              {t("eyebrow")}
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-foreground leading-[1.12]">
              {t("title")}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed pt-1">
              {t("subtitle")}
            </p>
          </div>
        </div>

        <TestimonialSubmissionForm idPrefix="dedicated-testimonial" showSuccessState />
      </div>
    </div>
  );
}
