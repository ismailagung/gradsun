"use client";

import { Quote } from "lucide-react";
import { useTranslations } from "next-intl";
import { SingleStepSwipeTrack } from "@/common/components/shared/single-step-swipe-track";
import { Card, CardContent } from "@/common/components/ui/card";
import type { TestimonialRecord } from "../repositories/testimonial.repository";
import {
  chunkTestimonialsIntoPages,
  TESTIMONIAL_DESKTOP_PAGE_SIZE,
  TESTIMONIAL_MOBILE_PAGE_SIZE,
} from "../services/testimonial-pagination.service";
import { TestimonialSubmissionForm } from "./testimonial-submission-form";

interface HomeTestimonialsSectionProps {
  sectionTag: string;
  sectionTitle: string;
  sectionSubtitle: string;
  approvedTestimonials: TestimonialRecord[];
}

function resolveReviewYear(item: TestimonialRecord): number {
  const sourceDate = item.approvedAt ?? item.createdAt;
  const parsed = sourceDate instanceof Date ? sourceDate : new Date(sourceDate);
  return Number.isNaN(parsed.getTime()) ? new Date().getFullYear() : parsed.getFullYear();
}

export function HomeTestimonialsSection({
  sectionTag,
  sectionTitle,
  sectionSubtitle,
  approvedTestimonials,
}: HomeTestimonialsSectionProps) {
  const tTesti = useTranslations("testimonials");

  const mobilePages = chunkTestimonialsIntoPages(
    approvedTestimonials,
    TESTIMONIAL_MOBILE_PAGE_SIZE,
  );
  const desktopPages = chunkTestimonialsIntoPages(
    approvedTestimonials,
    TESTIMONIAL_DESKTOP_PAGE_SIZE,
  );

  const renderTestimonialCard = (item: TestimonialRecord) => (
    <Card
      key={item.id}
      className="h-full border-border bg-card p-6 rounded-2xl shadow-xs flex flex-col justify-between gap-6 relative"
    >
      <Quote className="size-8 text-primary/20 absolute top-6 right-6" />
      <CardContent className="p-0 pr-10 flex flex-col gap-4">
        <p className="text-sm text-foreground/90 leading-relaxed italic whitespace-pre-wrap break-words">
          {item.comment}
        </p>
      </CardContent>
      <div className="pt-4 border-t border-border">
        <div className="flex flex-col min-w-0 gap-0.5">
          <span className="text-sm font-semibold text-foreground font-serif truncate">
            {item.authorName}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
            <span className="truncate">{item.university}</span>
            <span className="size-1 rounded-full bg-muted-foreground/60 shrink-0" />
            <span>{resolveReviewYear(item)}</span>
          </div>
        </div>
      </div>
    </Card>
  );

  return (
    <section
      id="testimonials"
      className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
        <div className="flex flex-col gap-2 max-w-xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            {sectionTag}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-foreground tracking-tight">
            {sectionTitle}
          </h2>
        </div>
        <p className="text-sm text-muted-foreground max-w-md">{sectionSubtitle}</p>
      </div>

      {/* Approved Client Reviews */}
      {approvedTestimonials.length === 0 ? (
        <Card className="border-dashed border-border bg-card/50 p-8 rounded-2xl text-center">
          <div className="mx-auto max-w-md space-y-2">
            <Quote className="size-8 text-muted-foreground/40 mx-auto" />
            <p className="font-serif text-lg font-medium text-foreground">
              {tTesti("emptyApprovedTitle")}
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {tTesti("emptyApprovedDesc")}
            </p>
          </div>
        </Card>
      ) : (
        <>
          <SingleStepSwipeTrack className="md:hidden">
            {mobilePages.map((page) => (
              <div
                key={`mobile-page-${page.map((item) => item.id).join("-")}`}
                className="grid grid-cols-1 gap-4"
              >
                {page.map(renderTestimonialCard)}
              </div>
            ))}
          </SingleStepSwipeTrack>

          <SingleStepSwipeTrack className="hidden md:block">
            {desktopPages.map((page) => (
              <div
                key={`desktop-page-${page.map((item) => item.id).join("-")}`}
                className="grid grid-cols-3 gap-6"
              >
                {page.map(renderTestimonialCard)}
              </div>
            ))}
          </SingleStepSwipeTrack>
        </>
      )}

      {/* Open Client Testimonial Submission Form */}
      <TestimonialSubmissionForm className="mt-10" idPrefix="home-testimonial" />
    </section>
  );
}
