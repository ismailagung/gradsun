"use client";

import { Copy, ExternalLink, Images, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/common/components/shared/confirm-delete-dialog";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { Checkbox } from "@/common/components/ui/checkbox";
import { Input } from "@/common/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { deleteGalleriesAction } from "../actions/delete-galleries.action";
import { uploadPhotosAction } from "../actions/upload-photos.action";

export interface GalleryRecord {
  id: string;
  bookingCode: string;
  client: string;
  photos: string;
  statusKey: "statusApproved" | "statusSelecting";
  statusVariant: "default" | "secondary";
  watermarkKey: "watermarkActive";
  refUrl: string;
}

interface AdminGalleriesManagerProps {
  initialGalleries?: GalleryRecord[];
}

export function AdminGalleriesManager({ initialGalleries = [] }: AdminGalleriesManagerProps) {
  const tGalleries = useTranslations("adminGalleries");
  const tCommon = useTranslations("common");
  const [galleries, setGalleries] = useState<GalleryRecord[]>(initialGalleries);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetsToDelete, setTargetsToDelete] = useState<GalleryRecord[] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleCopy = (id: string, code: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(`${window.location.origin}/track-order?ref=${code}`);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleTriggerUpload = async () => {
    setIsProcessing(true);
    try {
      const res = await uploadPhotosAction({
        galleryId: "gal-1",
        reservationId: "res-demo",
        action: "generate-urls",
        fileNames: ["sample-proof.jpg"],
      });
      if (res?.serverError || res?.validationErrors) {
        toast.error(res.serverError || tGalleries("uploadError"));
      } else {
        toast.success(tGalleries("uploadSuccess"));
      }
    } catch {
      toast.error(tGalleries("uploadError"));
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredGalleries = galleries.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.bookingCode.toLowerCase().includes(q) ||
      item.client.toLowerCase().includes(q) ||
      item.photos.toLowerCase().includes(q)
    );
  });

  const selectedSet = new Set(selectedIds);
  const visibleSelectedCount = filteredGalleries.filter((g) => selectedSet.has(g.id)).length;
  const allVisibleSelected =
    filteredGalleries.length > 0 && visibleSelectedCount === filteredGalleries.length;
  const selectedTargets = galleries.filter((g) => selectedSet.has(g.id));

  const handleToggleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id),
    );
  };

  const handleConfirmDelete = (confirmationText: string) => {
    if (!targetsToDelete || targetsToDelete.length === 0) return;
    const ids = targetsToDelete.map((g) => g.id);
    setDeleteError(null);

    startTransition(async () => {
      try {
        const res = await deleteGalleriesAction({ ids, confirmationText });
        if (res?.serverError || !res?.data) {
          const message = res?.serverError || tGalleries("deleteError");
          setDeleteError(message);
          toast.error(message);
          return;
        }

        const deletedSet = new Set(res.data.deletedIds);
        setGalleries((prev) => prev.filter((g) => !deletedSet.has(g.id)));
        setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
        setTargetsToDelete(null);
        toast.success(tGalleries("deleteSuccess", { count: res.data.deletedCount }));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : tGalleries("deleteError");
        setDeleteError(message);
        toast.error(message);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {tGalleries("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{tGalleries("subtitle")}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="h-11 w-full sm:h-8 sm:w-auto gap-1.5 text-xs"
            disabled={isProcessing}
            onClick={handleTriggerUpload}
          >
            <Plus className="size-3.5" />
            <span>{isProcessing ? tCommon("loading") : tGalleries("btnNewGallery")}</span>
          </Button>
        </div>
      </div>

      {/* Search Input Bar */}
      <Card className="bg-card shadow-xs">
        <CardContent className="p-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="gallerySearch" className="sr-only">
              {tGalleries("searchPlaceholder")}
            </label>
            <Input
              id="gallerySearch"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tGalleries("searchPlaceholder")}
              className="h-8 pl-8 text-xs bg-background"
            />
          </div>
        </CardContent>
      </Card>

      {/* Galleries Table */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Images className="size-4 text-primary" />
            <CardTitle className="font-serif text-base font-medium">
              {tGalleries("title")}
            </CardTitle>
          </div>
          <CardDescription className="text-xs">{tGalleries("subtitle")}</CardDescription>

          {selectedTargets.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Trash2 className="size-3.5 text-destructive" />
                <span>{tCommon("bulkSelectedCount", { count: selectedTargets.length })}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setSelectedIds([])}
                  disabled={isPending}
                >
                  {tCommon("btnClearSelection")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="h-8 gap-1.5 text-xs font-semibold"
                  onClick={() => {
                    setDeleteError(null);
                    setTargetsToDelete(selectedTargets);
                  }}
                  disabled={isPending}
                >
                  <Trash2 className="size-3.5" />
                  <span>{tCommon("btnBulkRemove", { count: selectedTargets.length })}</span>
                </Button>
              </div>
            </div>
          ) : null}
        </CardHeader>
        <CardContent>
          <div className="md:hidden space-y-3">
            {filteredGalleries.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                {tGalleries("emptyGalleries")}
              </div>
            ) : (
              filteredGalleries.map((item) => {
                const isChecked = selectedSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-3.5 space-y-3 ${isChecked ? "bg-muted/30 border-primary/40" : "bg-background/60"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Checkbox
                          checked={isChecked}
                          disabled={isPending}
                          aria-label={tCommon("selectRowLabel", { name: item.bookingCode })}
                          onCheckedChange={(checked) =>
                            handleToggleSelect(item.id, Boolean(checked))
                          }
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <Link
                            href={item.refUrl}
                            className="font-mono text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                          >
                            <span>{item.bookingCode}</span>
                            <ExternalLink className="size-3 opacity-70" />
                          </Link>
                          <p className="text-sm font-medium text-foreground truncate">
                            {item.client}
                          </p>
                        </div>
                      </div>
                      <Badge variant={item.statusVariant} className="shrink-0 text-[11px]">
                        {tGalleries(item.statusKey)}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted-foreground rounded-md bg-muted/40 px-2.5 py-2">
                      <span>{item.photos}</span>
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="size-3.5 text-emerald-600" />
                        {tGalleries(item.watermarkKey)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 flex-1 gap-1.5 text-xs"
                        onClick={() => handleCopy(item.id, item.bookingCode)}
                      >
                        <Copy className="size-3.5" />
                        <span>
                          {copiedId === item.id ? tCommon("completed") : tGalleries("btnCopyLink")}
                        </span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive"
                        aria-label={tCommon("delete")}
                        disabled={isPending}
                        onClick={() => {
                          setDeleteError(null);
                          setTargetsToDelete([item]);
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={
                        allVisibleSelected
                          ? true
                          : visibleSelectedCount > 0
                            ? "indeterminate"
                            : false
                      }
                      disabled={filteredGalleries.length === 0 || isPending}
                      aria-label={tCommon("selectAllRows")}
                      onCheckedChange={(checked) => {
                        const visibleIds = filteredGalleries.map((g) => g.id);
                        if (checked) {
                          setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
                        } else {
                          const visibleSet = new Set(visibleIds);
                          setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
                        }
                      }}
                    />
                  </TableHead>
                  <TableHead>{tGalleries("thBookingCode")}</TableHead>
                  <TableHead>{tGalleries("thClient")}</TableHead>
                  <TableHead>{tGalleries("thPhotoCount")}</TableHead>
                  <TableHead>{tGalleries("thProofStatus")}</TableHead>
                  <TableHead>{tGalleries("thWatermark")}</TableHead>
                  <TableHead className="text-right">{tGalleries("thLink")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGalleries.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-32 text-center text-xs text-muted-foreground"
                    >
                      {tGalleries("emptyGalleries")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredGalleries.map((item) => {
                    const isChecked = selectedSet.has(item.id);
                    return (
                      <TableRow key={item.id} className={isChecked ? "bg-muted/30" : undefined}>
                        <TableCell>
                          <Checkbox
                            checked={isChecked}
                            disabled={isPending}
                            aria-label={tCommon("selectRowLabel", { name: item.bookingCode })}
                            onCheckedChange={(checked) =>
                              handleToggleSelect(item.id, Boolean(checked))
                            }
                          />
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold text-primary">
                          <Link
                            href={item.refUrl}
                            className="hover:underline flex items-center gap-1"
                          >
                            <span>{item.bookingCode}</span>
                            <ExternalLink className="size-2.5 opacity-60" />
                          </Link>
                        </TableCell>
                        <TableCell className="font-medium text-foreground">{item.client}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.photos}
                        </TableCell>
                        <TableCell>
                          <Badge variant={item.statusVariant} className="text-xs">
                            {tGalleries(item.statusKey)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <ShieldCheck className="size-3.5 text-emerald-600" />
                            <span>{tGalleries(item.watermarkKey)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 text-xs"
                              onClick={() => handleCopy(item.id, item.bookingCode)}
                            >
                              <Copy className="size-3" />
                              <span>
                                {copiedId === item.id
                                  ? tCommon("completed")
                                  : tGalleries("btnCopyLink")}
                              </span>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                              aria-label={tCommon("delete")}
                              disabled={isPending}
                              onClick={() => {
                                setDeleteError(null);
                                setTargetsToDelete([item]);
                              }}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={Boolean(targetsToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setTargetsToDelete(null);
            setDeleteError(null);
          }
        }}
        title={tGalleries("dialogDeleteTitle")}
        description={tGalleries("dialogDeleteDesc", { count: targetsToDelete?.length ?? 0 })}
        itemLabels={targetsToDelete?.map((g) => `${g.bookingCode} (${g.client})`) ?? []}
        errorMessage={deleteError}
        isPending={isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
