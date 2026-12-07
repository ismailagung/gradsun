"use client";

import { CheckCircle2, Loader2, MessageSquarePlus, Quote, Send, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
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
import { Textarea } from "@/common/components/ui/textarea";
import { submitTestimonialAction } from "../actions/submit-testimonial.action";
import type { TestimonialRecord } from "../repositories/testimonial.repository";
import { submitTestimonialSchema } from "../schemas/submit-testimonial.schema";
import { extractTestimonialInitials } from "../services/testimonial-moderation.service";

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

  const [authorName, setAuthorName] = useState("");
  const [university, setUniversity] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSubmittedSuccess(false);

    const parsed = submitTestimonialSchema.safeParse({
      authorName,
      university,
      comment,
      website,
    });

    if (!parsed.success) {
      setErrorMessage(tTesti("formValidationError"));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitTestimonialAction(parsed.data);
      if (result?.serverError || result?.validationErrors) {
        setErrorMessage(result.serverError ?? tTesti("formSubmitError"));
        return;
      }

      setAuthorName("");
      setUniversity("");
      setComment("");
      setWebsite("");
      setSubmittedSuccess(true);
    } catch {
      setErrorMessage(tTesti("formSubmitError"));
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {approvedTestimonials.map((item) => (
            <Card
              key={item.id}
              className="border-border bg-card p-6 rounded-2xl shadow-xs flex flex-col justify-between gap-6 relative"
            >
              <Quote className="size-8 text-primary/20 absolute top-6 right-6" />
              <CardContent className="p-0 flex flex-col gap-4">
                <div className="flex items-center gap-1 text-primary">
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed italic whitespace-pre-wrap break-words">
                  {item.comment}
                </p>
              </CardContent>
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <div className="size-10 rounded-full bg-secondary flex items-center justify-center font-serif text-sm font-semibold text-primary shrink-0">
                  {extractTestimonialInitials(item.authorName)}
                </div>
                <div className="flex flex-col min-w-0">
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
          ))}
        </div>
      )}

      {/* Open Client Testimonial Submission Form */}
      <Card className="mt-10 border-border bg-card rounded-2xl shadow-xs">
        <CardHeader className="pb-4 border-b">
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
              <MessageSquarePlus className="size-4 text-foreground" />
            </div>
            <div className="space-y-1">
              <CardTitle className="font-serif text-xl font-medium">
                {tTesti("formTitle")}
              </CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                {tTesti("formSubtitle")}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Hidden honeypot input for anti-spam */}
            <Input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="sr-only"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="testimonial-author-name" className="text-xs font-medium">
                  {tTesti("labelName")}
                </Label>
                <Input
                  id="testimonial-author-name"
                  className="h-9 text-sm"
                  maxLength={80}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={tTesti("placeholderName")}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="testimonial-university" className="text-xs font-medium">
                  {tTesti("labelUniversity")}
                </Label>
                <Input
                  id="testimonial-university"
                  className="h-9 text-sm"
                  maxLength={120}
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder={tTesti("placeholderUniversity")}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="testimonial-comment" className="text-xs font-medium">
                  {tTesti("labelComment")}
                </Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {tTesti("commentCharCounter", { count: comment.length, max: 600 })}
                </span>
              </div>
              <Textarea
                id="testimonial-comment"
                className="min-h-[100px] text-sm leading-relaxed resize-y"
                maxLength={600}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={tTesti("placeholderComment")}
                required
              />
            </div>

            {errorMessage && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive">
                {errorMessage}
              </div>
            )}

            {submittedSuccess && (
              <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-foreground flex items-start gap-2">
                <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                <span>{tTesti("formSubmitSuccess")}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-muted-foreground">{tTesti("formModerationNote")}</p>
              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="w-full sm:w-auto gap-2 text-xs font-medium"
              >
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                <span>{isSubmitting ? tTesti("btnSubmitting") : tTesti("btnSubmit")}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
