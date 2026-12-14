"use client";

import { cn } from "cn";
import { CheckCircle2, Loader2, MessageSquarePlus, RotateCcw, Send } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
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
import { submitTestimonialSchema } from "../schemas/submit-testimonial.schema";

interface TestimonialSubmissionFormProps {
  className?: string;
  idPrefix?: string;
  showSuccessState?: boolean;
}

export function TestimonialSubmissionForm({
  className,
  idPrefix = "testimonial",
  showSuccessState = false,
}: TestimonialSubmissionFormProps) {
  const tTesti = useTranslations("testimonials");

  const [authorName, setAuthorName] = useState("");
  const [university, setUniversity] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = submitTestimonialSchema.safeParse({
      authorName,
      university,
      comment,
    });

    if (!parsed.success) {
      toast.error(tTesti("formValidationError"));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitTestimonialAction(parsed.data);
      if (result?.serverError || result?.validationErrors) {
        toast.error(result.serverError ?? tTesti("formSubmitError"));
        return;
      }

      setAuthorName("");
      setUniversity("");
      setComment("");
      if (showSuccessState) {
        setIsSubmitted(true);
      }
      toast.success(tTesti("formSubmitSuccess"));
    } catch {
      toast.error(tTesti("formSubmitError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showSuccessState && isSubmitted) {
    return (
      <Card className={cn("border-border bg-card rounded-2xl shadow-xs", className)}>
        <CardContent className="py-10 px-6 text-center space-y-5">
          <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <CheckCircle2 className="size-6" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              {tTesti("successCardTitle")}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {tTesti("successCardDesc")}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setIsSubmitted(false)}
              className="w-full sm:w-auto gap-2 text-xs font-medium"
            >
              <RotateCcw className="size-4" />
              <span>{tTesti("btnSubmitAnother")}</span>
            </Button>
            <Button asChild size="lg" className="w-full sm:w-auto text-xs font-medium">
              <Link href="/">{tTesti("btnBackHome")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-border bg-card rounded-2xl shadow-xs", className)}>
      <CardHeader className="pb-4 border-b">
        <div className="flex items-start gap-3">
          <div className="size-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
            <MessageSquarePlus className="size-4 text-foreground" />
          </div>
          <div className="space-y-1">
            <CardTitle className="font-serif text-xl font-medium">{tTesti("formTitle")}</CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              {tTesti("formSubtitle")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-author-name`} className="text-xs font-medium">
                {tTesti("labelName")}
              </Label>
              <Input
                id={`${idPrefix}-author-name`}
                className="h-9 text-sm"
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={tTesti("placeholderName")}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-university`} className="text-xs font-medium">
                {tTesti("labelUniversity")}
              </Label>
              <Input
                id={`${idPrefix}-university`}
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
              <Label htmlFor={`${idPrefix}-comment`} className="text-xs font-medium">
                {tTesti("labelComment")}
              </Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {tTesti("commentCharCounter", { count: comment.length, max: 600 })}
              </span>
            </div>
            <Textarea
              id={`${idPrefix}-comment`}
              className="min-h-[100px] text-sm leading-relaxed resize-y"
              maxLength={600}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={tTesti("placeholderComment")}
              required
            />
          </div>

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
  );
}
