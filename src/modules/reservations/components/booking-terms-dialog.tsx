"use client";

import { FileText, Loader2, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/common/components/ui/button";
import { Checkbox } from "@/common/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Label } from "@/common/components/ui/label";

export interface BookingTermsDialogLabels {
  title: string;
  subtitle: string;
  checkboxLabel: string;
  cancelCta: string;
  confirmCta: string;
}

export interface BookingTermsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  termsText: string;
  onConfirm: () => void;
  isSubmitting?: boolean;
  labels: BookingTermsDialogLabels;
}

export function BookingTermsDialog({
  open,
  onOpenChange,
  termsText,
  onConfirm,
  isSubmitting = false,
  labels,
}: BookingTermsDialogProps) {
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (open) {
      setAgreed(false);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl p-4 sm:p-6">
        <DialogHeader className="pb-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <ShieldAlert className="size-4" />
            </div>
            <div>
              <DialogTitle className="font-serif text-base font-bold text-foreground">
                {labels.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {labels.subtitle}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Terms Content */}
        <div className="py-2">
          <div className="rounded-xl border border-border/80 bg-muted/30 p-4 max-h-60 overflow-y-auto text-xs leading-relaxed text-foreground whitespace-pre-line font-sans space-y-2">
            {termsText}
          </div>
        </div>

        {/* Checkbox Agreement */}
        <div className="flex items-start gap-2.5 pt-2 pb-1">
          <Checkbox
            id="terms-agreement-checkbox"
            checked={agreed}
            onCheckedChange={(checked) => setAgreed(checked === true)}
            className="mt-0.5"
          />
          <Label
            htmlFor="terms-agreement-checkbox"
            className="text-xs text-foreground cursor-pointer font-medium leading-snug"
          >
            {labels.checkboxLabel}
          </Label>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-border/60 mx-0 mb-0 bg-transparent p-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto h-11 sm:h-8 text-xs"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            {labels.cancelCta}
          </Button>

          <Button
            type="button"
            size="sm"
            className="w-full sm:w-auto h-11 sm:h-8 gap-1.5 text-xs font-semibold"
            disabled={!agreed || isSubmitting}
            onClick={onConfirm}
          >
            {isSubmitting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <FileText className="size-3.5" />
            )}
            <span>{labels.confirmCta}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
