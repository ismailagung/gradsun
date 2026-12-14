"use client";

import {
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Link2,
  Loader2,
  MessageSquareQuote,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useMemo, useState } from "react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/common/components/ui/tabs";
import { Textarea } from "@/common/components/ui/textarea";
import { approveTestimonialsAction } from "../actions/approve-testimonials.action";
import { createAdminTestimonialAction } from "../actions/create-admin-testimonial.action";
import { deleteTestimonialsAction } from "../actions/delete-testimonials.action";
import type { TestimonialRecord } from "../repositories/testimonial.repository";
import { createAdminTestimonialSchema } from "../schemas/create-admin-testimonial.schema";
import {
  partitionTestimonialsByStatus,
  requiresTestimonialDeleteKeyword,
  TESTIMONIAL_STATUSES,
} from "../services/testimonial-moderation.service";

interface AdminTestimonialsManagerProps {
  initialTestimonials: TestimonialRecord[];
}

type ModerationFilter = "PENDING" | "APPROVED" | "ALL";

function formatSubmittedDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function AdminTestimonialsManager({ initialTestimonials }: AdminTestimonialsManagerProps) {
  const t = useTranslations("adminTestimonials");
  const tCommon = useTranslations("common");

  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>(initialTestimonials);
  const [activeTab, setActiveTab] = useState<ModerationFilter>("PENDING");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const [isBulkApproving, setIsBulkApproving] = useState(false);

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [authorNameInput, setAuthorNameInput] = useState("");
  const [universityInput, setUniversityInput] = useState("");
  const [commentInput, setCommentInput] = useState("");
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [targetsToDelete, setTargetsToDelete] = useState<TestimonialRecord[] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [hasCopiedLink, setHasCopiedLink] = useState(false);

  const handleCopyFormLink = async () => {
    try {
      const url = `${window.location.origin}/testimonial`;
      await navigator.clipboard.writeText(url);
      setHasCopiedLink(true);
      toast.success(t("toastLinkCopied"));
      setTimeout(() => setHasCopiedLink(false), 2000);
    } catch {
      toast.error(t("toastLinkCopyError"));
    }
  };

  const { pending, approved } = useMemo(
    () => partitionTestimonialsByStatus(testimonials),
    [testimonials],
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const base =
      activeTab === "PENDING" ? pending : activeTab === "APPROVED" ? approved : testimonials;

    if (!query) return base;
    return base.filter(
      (item) =>
        item.authorName.toLowerCase().includes(query) ||
        item.university.toLowerCase().includes(query) ||
        item.comment.toLowerCase().includes(query),
    );
  }, [activeTab, approved, pending, searchQuery, testimonials]);

  const filteredIds = useMemo(() => filteredItems.map((item) => item.id), [filteredItems]);

  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));

  const selectedRecords = useMemo(
    () => testimonials.filter((item) => selectedIds.includes(item.id)),
    [selectedIds, testimonials],
  );
  const selectedPendingIds = useMemo(
    () =>
      selectedRecords
        .filter((item) => item.status === TESTIMONIAL_STATUSES.PENDING)
        .map((item) => item.id),
    [selectedRecords],
  );

  const handleTabChange = (nextTab: string) => {
    setActiveTab(nextTab as ModerationFilter);
    setSelectedIds([]);
  };

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredIds);
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectItem = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id),
    );
  };

  const handleApproveIds = async (ids: string[], isBulk = false) => {
    if (ids.length === 0) return;
    if (isBulk) {
      setIsBulkApproving(true);
    } else {
      setPendingActionId(ids[0] ?? null);
    }

    try {
      const result = await approveTestimonialsAction({ ids });
      if (result?.serverError || !result?.data) {
        toast.error(result?.serverError ?? t("toastError"));
        return;
      }

      const approvedSet = new Set(result.data.approvedIds);
      const now = new Date();
      setTestimonials((prev) =>
        prev.map((item) =>
          approvedSet.has(item.id)
            ? { ...item, status: TESTIMONIAL_STATUSES.APPROVED, approvedAt: item.approvedAt ?? now }
            : item,
        ),
      );
      setSelectedIds((prev) => prev.filter((id) => !approvedSet.has(id)));
      toast.success(
        isBulk ? t("toastBulkApproved", { count: result.data.approvedCount }) : t("toastApproved"),
      );
    } catch {
      toast.error(t("toastError"));
    } finally {
      setIsBulkApproving(false);
      setPendingActionId(null);
    }
  };

  const openDeleteConfirmation = (records: TestimonialRecord[]) => {
    setDeleteError(null);
    setTargetsToDelete(records);
  };

  const handleConfirmDelete = async (confirmationText: string) => {
    if (!targetsToDelete || targetsToDelete.length === 0) return;
    setIsDeleting(true);
    setDeleteError(null);

    const includesApproved = requiresTestimonialDeleteKeyword(targetsToDelete);

    try {
      const result = await deleteTestimonialsAction({
        ids: targetsToDelete.map((item) => item.id),
        confirmationText: includesApproved ? confirmationText : undefined,
      });

      if (result?.serverError || !result?.data) {
        const message = result?.serverError ?? t("toastError");
        setDeleteError(message);
        toast.error(message);
        return;
      }

      const deletedSet = new Set(result.data.deletedIds);
      setTestimonials((prev) => prev.filter((item) => !deletedSet.has(item.id)));
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setTargetsToDelete(null);

      toast.success(
        includesApproved
          ? t("toastDeleted", { count: result.data.deletedCount })
          : t("toastRejected", { count: result.data.deletedCount }),
      );
    } catch {
      const message = t("toastError");
      setDeleteError(message);
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const resetCreateForm = () => {
    setAuthorNameInput("");
    setUniversityInput("");
    setCommentInput("");
    setPublishImmediately(true);
    setCreateError(null);
  };

  const handleOpenAddDialog = () => {
    resetCreateForm();
    setIsAddDialogOpen(true);
  };

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreateError(null);

    const parsed = createAdminTestimonialSchema.safeParse({
      authorName: authorNameInput,
      university: universityInput,
      comment: commentInput,
      publishImmediately,
    });

    if (!parsed.success) {
      const message = t("formValidationError");
      setCreateError(message);
      toast.error(message);
      return;
    }

    setIsCreating(true);
    try {
      const result = await createAdminTestimonialAction(parsed.data);
      if (result?.serverError || !result?.data) {
        const message = result?.serverError ?? t("toastError");
        setCreateError(message);
        toast.error(message);
        return;
      }

      const created = result.data;
      setTestimonials((prev) => [created, ...prev]);
      setActiveTab(created.status === TESTIMONIAL_STATUSES.APPROVED ? "APPROVED" : "PENDING");
      setSelectedIds([]);
      setIsAddDialogOpen(false);
      resetCreateForm();
      toast.success(
        created.status === TESTIMONIAL_STATUSES.APPROVED
          ? t("toastCreatedApproved")
          : t("toastCreatedPending"),
      );
    } catch {
      const message = t("toastError");
      setCreateError(message);
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  };

  const deleteIncludesApproved = targetsToDelete
    ? requiresTestimonialDeleteKeyword(targetsToDelete)
    : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-serif font-semibold tracking-tight flex items-center gap-2">
            <MessageSquareQuote className="size-5 text-primary" />
            <span>{t("title")}</span>
          </h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 w-full sm:h-8 sm:w-auto gap-1.5 text-xs"
            onClick={handleCopyFormLink}
          >
            {hasCopiedLink ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
            <span>{t("btnCopyFormLink")}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-11 w-full sm:h-8 sm:w-auto gap-1.5 text-xs"
            onClick={handleOpenAddDialog}
          >
            <Plus className="size-3.5" />
            <span>{t("btnAddTestimonial")}</span>
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Clock className="size-3.5 text-muted-foreground" />
              <span>{t("metricPending")}</span>
            </CardDescription>
            <CardTitle className="text-2xl font-serif font-semibold tabular-nums">
              {pending.length}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-muted-foreground" />
              <span>{t("metricApproved")}</span>
            </CardDescription>
            <CardTitle className="text-2xl font-serif font-semibold tabular-nums">
              {approved.length}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs flex items-center gap-1.5">
              <GraduationCap className="size-3.5 text-muted-foreground" />
              <span>{t("metricTotal")}</span>
            </CardDescription>
            <CardTitle className="text-2xl font-serif font-semibold tabular-nums">
              {testimonials.length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filter Toolbar & Moderation Table */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-4 border-b space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full lg:w-auto">
              <TabsList className="h-8 w-full sm:w-auto max-w-full overflow-x-auto">
                <TabsTrigger value="PENDING" className="text-xs gap-1.5 h-7">
                  <span>{t("tabPending")}</span>
                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px] tabular-nums">
                    {pending.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="APPROVED" className="text-xs gap-1.5 h-7">
                  <span>{t("tabApproved")}</span>
                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px] tabular-nums">
                    {approved.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="ALL" className="text-xs gap-1.5 h-7">
                  <span>{t("tabAll")}</span>
                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px] tabular-nums">
                    {testimonials.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full lg:w-72">
              <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>

          {selectedRecords.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2">
              <span className="text-xs font-medium">
                {t("selectedCount", { count: selectedRecords.length })}
              </span>
              <div className="flex items-center gap-2">
                {selectedPendingIds.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs gap-1.5"
                    disabled={isBulkApproving}
                    onClick={() => handleApproveIds(selectedPendingIds, true)}
                  >
                    {isBulkApproving ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    <span>{t("btnBulkApprove", { count: selectedPendingIds.length })}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => openDeleteConfirmation(selectedRecords)}
                >
                  <Trash2 className="size-3.5" />
                  <span>
                    {requiresTestimonialDeleteKeyword(selectedRecords)
                      ? t("btnBulkRemove")
                      : t("btnBulkReject")}
                  </span>
                </Button>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 px-4 text-center space-y-2">
              <MessageSquareQuote className="size-8 text-muted-foreground/40" />
              <p className="text-sm font-medium text-foreground">{t("emptyTitle")}</p>
              <p className="text-xs text-muted-foreground max-w-sm">{t("emptyDesc")}</p>
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-3 p-4">
                {filteredItems.map((item) => {
                  const isPending = item.status === TESTIMONIAL_STATUSES.PENDING;
                  const isBusy = pendingActionId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border bg-background/60 p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Checkbox
                            aria-label={item.authorName}
                            checked={selectedIds.includes(item.id)}
                            onCheckedChange={(checked) =>
                              toggleSelectItem(item.id, Boolean(checked))
                            }
                            className="mt-0.5"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-foreground truncate">
                              {item.authorName}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {item.university}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={isPending ? "outline" : "default"}
                          className="shrink-0 text-[10px] font-medium"
                        >
                          {isPending ? t("statusPending") : t("statusApproved")}
                        </Badge>
                      </div>

                      <p className="text-xs text-foreground/90 whitespace-pre-wrap break-words leading-relaxed rounded-md bg-muted/40 p-2.5">
                        {item.comment}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {formatSubmittedDate(item.createdAt)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isPending ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                className="h-9 text-xs gap-1"
                                disabled={isBusy}
                                onClick={() => handleApproveIds([item.id])}
                              >
                                {isBusy ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <Check className="size-3.5" />
                                )}
                                <span>{t("btnApprove")}</span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-9 text-xs gap-1 text-destructive hover:text-destructive"
                                disabled={isBusy}
                                onClick={() => openDeleteConfirmation([item])}
                              >
                                <X className="size-3.5" />
                                <span>{t("btnReject")}</span>
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 text-xs gap-1 text-destructive hover:text-destructive"
                              onClick={() => openDeleteConfirmation([item])}
                            >
                              <Trash2 className="size-3.5" />
                              <span>{t("btnDelete")}</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10 pl-4">
                        <Checkbox
                          aria-label={t("selectAllLabel")}
                          checked={allFilteredSelected}
                          onCheckedChange={(checked) => toggleSelectAll(Boolean(checked))}
                        />
                      </TableHead>
                      <TableHead className="w-[220px]">{t("colClient")}</TableHead>
                      <TableHead>{t("colComment")}</TableHead>
                      <TableHead className="w-[120px]">{t("colStatus")}</TableHead>
                      <TableHead className="w-[120px]">{t("colDate")}</TableHead>
                      <TableHead className="w-[180px] text-right pr-4">{t("colActions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.map((item) => {
                      const isPending = item.status === TESTIMONIAL_STATUSES.PENDING;
                      const isBusy = pendingActionId === item.id;
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="pl-4 align-top pt-3.5">
                            <Checkbox
                              aria-label={item.authorName}
                              checked={selectedIds.includes(item.id)}
                              onCheckedChange={(checked) =>
                                toggleSelectItem(item.id, Boolean(checked))
                              }
                            />
                          </TableCell>
                          <TableCell className="align-top pt-3">
                            <div className="space-y-0.5">
                              <div className="font-medium text-xs text-foreground">
                                {item.authorName}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {item.university}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="align-top pt-3 max-w-md">
                            <p className="text-xs text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
                              {item.comment}
                            </p>
                          </TableCell>
                          <TableCell className="align-top pt-3">
                            <Badge
                              variant={isPending ? "outline" : "default"}
                              className="text-[10px] font-medium"
                            >
                              {isPending ? t("statusPending") : t("statusApproved")}
                            </Badge>
                          </TableCell>
                          <TableCell className="align-top pt-3 text-xs text-muted-foreground tabular-nums">
                            {formatSubmittedDate(item.createdAt)}
                          </TableCell>
                          <TableCell className="align-top pt-2.5 pr-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isPending ? (
                                <>
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="h-8 text-xs gap-1"
                                    disabled={isBusy}
                                    onClick={() => handleApproveIds([item.id])}
                                  >
                                    {isBusy ? (
                                      <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                      <Check className="size-3.5" />
                                    )}
                                    <span>{t("btnApprove")}</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 text-xs gap-1 text-destructive hover:text-destructive"
                                    disabled={isBusy}
                                    onClick={() => openDeleteConfirmation([item])}
                                  >
                                    <X className="size-3.5" />
                                    <span>{t("btnReject")}</span>
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-xs gap-1 text-destructive hover:text-destructive"
                                  onClick={() => openDeleteConfirmation([item])}
                                >
                                  <Trash2 className="size-3.5" />
                                  <span>{t("btnDelete")}</span>
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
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
        title={deleteIncludesApproved ? t("dialogDeleteTitle") : t("dialogRejectTitle")}
        description={deleteIncludesApproved ? t("dialogDeleteDesc") : t("dialogRejectDesc")}
        itemLabels={targetsToDelete?.map((item) => `${item.authorName} · ${item.university}`)}
        requireKeyword={deleteIncludesApproved}
        warningText={deleteIncludesApproved ? t("dialogDeleteWarning") : null}
        errorMessage={deleteError}
        isPending={isDeleting}
        confirmLabel={deleteIncludesApproved ? t("dialogConfirmDelete") : t("dialogConfirmReject")}
        onConfirm={handleConfirmDelete}
      />

      {/* Admin Add Testimonial Dialog */}
      <Dialog
        open={isAddDialogOpen}
        onOpenChange={(open) => {
          setIsAddDialogOpen(open);
          if (!open) resetCreateForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg">{t("dialogAddTitle")}</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              {t("dialogAddDesc")}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="admin-testimonial-author" className="text-xs font-medium">
                  {t("labelAuthorName")}
                </Label>
                <Input
                  id="admin-testimonial-author"
                  className="h-8 text-xs"
                  maxLength={80}
                  value={authorNameInput}
                  onChange={(e) => setAuthorNameInput(e.target.value)}
                  placeholder={t("placeholderAuthorName")}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-testimonial-university" className="text-xs font-medium">
                  {t("labelUniversity")}
                </Label>
                <Input
                  id="admin-testimonial-university"
                  className="h-8 text-xs"
                  maxLength={120}
                  value={universityInput}
                  onChange={(e) => setUniversityInput(e.target.value)}
                  placeholder={t("placeholderUniversity")}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="admin-testimonial-comment" className="text-xs font-medium">
                  {t("labelComment")}
                </Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {t("commentCharCounter", { count: commentInput.length, max: 600 })}
                </span>
              </div>
              <Textarea
                id="admin-testimonial-comment"
                className="min-h-[100px] text-xs leading-relaxed resize-y"
                maxLength={600}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={t("placeholderComment")}
                required
              />
            </div>

            <div className="flex items-center gap-2.5 rounded-lg border bg-muted/30 px-3 py-2.5">
              <Checkbox
                id="admin-testimonial-publish"
                checked={publishImmediately}
                onCheckedChange={(checked) => setPublishImmediately(Boolean(checked))}
              />
              <Label
                htmlFor="admin-testimonial-publish"
                className="text-xs font-medium cursor-pointer"
              >
                {t("labelPublishImmediately")}
              </Label>
            </div>

            {createError && (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {createError}
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                disabled={isCreating}
                onClick={() => setIsAddDialogOpen(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button
                type="submit"
                size="sm"
                className="h-11 w-full sm:h-8 sm:w-auto text-xs gap-1.5"
                disabled={isCreating}
              >
                {isCreating ? <Loader2 className="size-3.5 animate-spin" /> : null}
                <span>{isCreating ? t("btnSavingTestimonial") : t("btnSaveTestimonial")}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
