"use client";

import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import {
  DELETE_CONFIRMATION_KEYWORD,
  matchesDeleteConfirmationKeyword,
} from "@/common/utils/delete-confirmation";

export interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  itemLabels?: string[];
  /** Requires typing `HAPUS` before deletion (true by default; set false only for cancelled bookings). */
  requireKeyword?: boolean;
  warningText?: string | null;
  errorMessage?: string | null;
  isPending?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: (confirmationText: string) => void;
}

const MAX_BADGE_PREVIEW = 6;

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  itemLabels = [],
  requireKeyword = true,
  warningText,
  errorMessage,
  isPending = false,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const tCommon = useTranslations("common");
  const [keywordInput, setKeywordInput] = React.useState("");

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setKeywordInput("");
    }
    onOpenChange(nextOpen);
  };

  const canConfirm =
    !isPending && (!requireKeyword || matchesDeleteConfirmationKeyword(keywordInput));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-destructive flex items-center gap-2">
            <Trash2 className="size-5 shrink-0" />
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription className="text-xs pt-1 leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {itemLabels.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 rounded-md border bg-muted/30 p-2.5">
              {itemLabels.slice(0, MAX_BADGE_PREVIEW).map((label) => (
                <Badge key={label} variant="secondary" className="font-mono text-[11px]">
                  {label}
                </Badge>
              ))}
              {itemLabels.length > MAX_BADGE_PREVIEW ? (
                <Badge variant="outline" className="text-[11px]">
                  {tCommon("moreCountBadge", { count: itemLabels.length - MAX_BADGE_PREVIEW })}
                </Badge>
              ) : null}
            </div>
          ) : null}

          {warningText || requireKeyword ? (
            <div className="space-y-2.5 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
              {warningText ? (
                <div className="flex items-start gap-2 text-xs text-destructive">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{warningText}</span>
                </div>
              ) : null}
              {requireKeyword ? (
                <div className="space-y-1.5">
                  <Label htmlFor="confirmDeleteKeywordInput" className="text-xs font-medium">
                    {tCommon("deleteKeywordLabel", { keyword: DELETE_CONFIRMATION_KEYWORD })}
                  </Label>
                  <Input
                    id="confirmDeleteKeywordInput"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    placeholder={tCommon("deleteKeywordPlaceholder", {
                      keyword: DELETE_CONFIRMATION_KEYWORD,
                    })}
                    className="h-8 text-xs font-mono uppercase bg-background"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {errorMessage ? (
            <p className="text-[11px] font-medium text-destructive">{errorMessage}</p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => handleOpenChange(false)}
            disabled={isPending}
          >
            {cancelLabel ?? tCommon("cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="h-8 text-xs font-semibold gap-1.5"
            disabled={!canConfirm}
            onClick={() => onConfirm(keywordInput)}
          >
            {isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            <span>{confirmLabel ?? tCommon("btnConfirmDelete")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
