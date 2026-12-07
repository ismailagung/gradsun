"use client";

import { Edit, Layers, Loader2, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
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
import { createPackageAction } from "../actions/create-package.action";
import { deletePackagesAction } from "../actions/delete-packages.action";
import { updatePackageAction } from "../actions/update-package.action";
import type { PackageWithAddons } from "../repositories/package.repository";

interface AdminPackagesManagerProps {
  initialPackages: PackageWithAddons[];
}

export function AdminPackagesManager({ initialPackages }: AdminPackagesManagerProps) {
  const tPackages = useTranslations("adminPackages");
  const tCommon = useTranslations("common");

  const [packages, setPackages] = useState<PackageWithAddons[]>(initialPackages);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [packagesToDelete, setPackagesToDelete] = useState<PackageWithAddons[] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [codePrefix, setCodePrefix] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [basePrice, setBasePrice] = useState(1500000);
  const [editQuota, setEditQuota] = useState(5);
  const [downPaymentPercent, setDownPaymentPercent] = useState(30);
  const [isActive, setIsActive] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setTitle("");
    setSlug("");
    setCodePrefix("");
    setDescription("");
    setDurationMinutes(45);
    setBasePrice(1500000);
    setEditQuota(5);
    setDownPaymentPercent(30);
    setIsActive(true);
    setEditingPackageId(null);
    setErrorMessage(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (pkg: PackageWithAddons) => {
    setEditingPackageId(pkg.id);
    setTitle(pkg.title);
    setSlug(pkg.slug);
    setCodePrefix(pkg.codePrefix ?? "");
    setDescription(pkg.description ?? "");
    setDurationMinutes(pkg.durationMinutes);
    setBasePrice(pkg.basePrice);
    setEditQuota(pkg.editQuota);
    setDownPaymentPercent(pkg.downPaymentPercent);
    setIsActive(pkg.isActive);
    setErrorMessage(null);
    setIsDialogOpen(true);
  };

  const openDeleteDialog = (targets: PackageWithAddons[]) => {
    setDeleteError(null);
    setPackagesToDelete(targets);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingPackageId) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, ""),
      );
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !slug.trim()) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      if (editingPackageId) {
        const res = await updatePackageAction({
          id: editingPackageId,
          title: title.trim(),
          slug: slug.trim(),
          codePrefix: codePrefix.trim().toUpperCase() || null,
          description: description.trim() || null,
          durationMinutes,
          basePrice,
          editQuota,
          downPaymentPercent,
          isActive,
          addons: [],
        });

        if (res?.data) {
          setPackages((prev) => prev.map((p) => (p.id === editingPackageId ? res.data : p)));
          setIsDialogOpen(false);
          toast.success(tPackages("saveSuccess"));
        } else {
          const msg = res?.serverError || tPackages("actionError");
          setErrorMessage(msg);
          toast.error(msg);
        }
      } else {
        const res = await createPackageAction({
          title: title.trim(),
          slug: slug.trim(),
          codePrefix: codePrefix.trim().toUpperCase() || null,
          description: description.trim() || null,
          durationMinutes,
          basePrice,
          editQuota,
          downPaymentPercent,
          isActive,
          addons: [],
        });

        if (res?.data) {
          setPackages((prev) => [...prev, res.data]);
          setIsDialogOpen(false);
          toast.success(tPackages("saveSuccess"));
        } else {
          const msg = res?.serverError || tPackages("actionError");
          setErrorMessage(msg);
          toast.error(msg);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tPackages("actionError");
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedSet = new Set(selectedIds);
  const allSelected = packages.length > 0 && selectedIds.length === packages.length;
  const selectedTargets = packages.filter((p) => selectedSet.has(p.id));

  const handleToggleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id),
    );
  };

  const handleDelete = async (confirmationText: string) => {
    if (!packagesToDelete || packagesToDelete.length === 0) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await deletePackagesAction({
        ids: packagesToDelete.map((p) => p.id),
        confirmationText,
      });
      if (res?.data) {
        const deletedSet = new Set(res.data.deletedIds);
        setPackages((prev) => prev.filter((p) => !deletedSet.has(p.id)));
        setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
        setPackagesToDelete(null);
        toast.success(tPackages("deleteSuccess", { count: deletedSet.size }));
      } else {
        const msg = res?.serverError || tPackages("actionError");
        setDeleteError(msg);
        toast.error(msg);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tPackages("actionError");
      setDeleteError(msg);
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {tPackages("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{tPackages("subtitle")}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" className="gap-1.5 h-8 text-xs" onClick={openCreateDialog}>
            <Plus className="size-3.5" />
            <span>{tPackages("btnCreatePackage")}</span>
          </Button>
        </div>
      </div>

      {/* Service Packages Table */}
      <Card className="bg-card shadow-xs">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-primary" />
            <CardTitle className="font-serif text-lg font-medium">
              {tPackages("packagesCatalogTitle")}
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            {packages.length}{" "}
            {packages.length === 1
              ? "package tier configured."
              : "package tiers configured in PostgreSQL database."}
          </CardDescription>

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
                  disabled={isDeleting}
                >
                  {tCommon("btnClearSelection")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="h-8 gap-1.5 text-xs font-semibold"
                  onClick={() => openDeleteDialog(selectedTargets)}
                  disabled={isDeleting}
                >
                  <Trash2 className="size-3.5" />
                  <span>{tCommon("btnBulkRemove", { count: selectedTargets.length })}</span>
                </Button>
              </div>
            </div>
          ) : null}
        </CardHeader>
        <CardContent>
          {packages.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              {tPackages("emptyPackages")}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={
                        allSelected ? true : selectedTargets.length > 0 ? "indeterminate" : false
                      }
                      disabled={packages.length === 0 || isDeleting}
                      aria-label={tCommon("selectAllRows")}
                      onCheckedChange={(checked) => {
                        setSelectedIds(checked ? packages.map((p) => p.id) : []);
                      }}
                    />
                  </TableHead>
                  <TableHead>{tPackages("thName")}</TableHead>
                  <TableHead>{tPackages("thDuration")}</TableHead>
                  <TableHead>{tPackages("thPrice")}</TableHead>
                  <TableHead>{tPackages("thQuota")}</TableHead>
                  <TableHead>{tPackages("thIsActive")}</TableHead>
                  <TableHead className="text-right">{tPackages("thActions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packages.map((pkg) => {
                  const isChecked = selectedSet.has(pkg.id);
                  return (
                    <TableRow key={pkg.id} className={isChecked ? "bg-muted/30" : undefined}>
                      <TableCell>
                        <Checkbox
                          checked={isChecked}
                          disabled={isDeleting}
                          aria-label={tCommon("selectRowLabel", { name: pkg.title })}
                          onCheckedChange={(checked) =>
                            handleToggleSelect(pkg.id, Boolean(checked))
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-foreground">{pkg.title}</span>
                            {pkg.codePrefix ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] font-mono py-0 px-1.5"
                              >
                                {pkg.codePrefix}
                              </Badge>
                            ) : null}
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {pkg.slug}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {pkg.durationMinutes} {tPackages("minutesSuffix")}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold">
                        {formatPrice(pkg.basePrice)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {pkg.editQuota} {tPackages("photosSuffix")}
                      </TableCell>
                      <TableCell>
                        {pkg.isActive ? (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs"
                          >
                            {tPackages("statusActive")}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs">
                            {tPackages("statusArchived")}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => openEditDialog(pkg)}
                            aria-label={tPackages("btnEdit")}
                          >
                            <Edit className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            onClick={() => openDeleteDialog([pkg])}
                            aria-label={tPackages("btnDelete")}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-x-hidden overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {editingPackageId ? tPackages("dialogEditTitle") : tPackages("dialogCreateTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs font-sans">
              {tPackages("dialogDesc")}
            </DialogDescription>
          </DialogHeader>

          {errorMessage && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
              {errorMessage}
            </div>
          )}

          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-title" className="text-xs font-medium">
                  {tPackages("fieldTitle")}
                </Label>
                <Input
                  id="pkg-title"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="h-8 text-xs font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-slug" className="text-xs font-medium">
                  {tPackages("fieldSlug")}
                </Label>
                <Input
                  id="pkg-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-code-prefix" className="text-xs font-medium">
                {tPackages("fieldCodePrefix")}
              </Label>
              <Input
                id="pkg-code-prefix"
                value={codePrefix}
                placeholder={tPackages("placeholderCodePrefix")}
                maxLength={10}
                onChange={(e) =>
                  setCodePrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                }
                className="h-8 text-xs font-mono uppercase"
              />
              <p className="text-[11px] text-muted-foreground">{tPackages("hintCodePrefix")}</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-desc" className="text-xs font-medium">
                {tPackages("fieldDescription")}
              </Label>
              <Input
                id="pkg-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-8 text-xs font-sans"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-price" className="text-xs font-medium">
                  {tPackages("fieldPrice")}
                </Label>
                <Input
                  id="pkg-price"
                  type="number"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  className="h-8 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-duration" className="text-xs font-medium">
                  {tPackages("fieldDuration")}
                </Label>
                <Input
                  id="pkg-duration"
                  type="number"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="h-8 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-quota" className="text-xs font-medium">
                  {tPackages("fieldQuota")}
                </Label>
                <Input
                  id="pkg-quota"
                  type="number"
                  value={editQuota}
                  onChange={(e) => setEditQuota(Number(e.target.value))}
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setIsDialogOpen(false)}
            >
              {tPackages("btnCancel")}
            </Button>
            <Button
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving && <Loader2 className="size-3.5 animate-spin" />}
              <span>{isSaving ? tPackages("saving") : tPackages("btnSave")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDeleteDialog
        open={Boolean(packagesToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setPackagesToDelete(null);
            setDeleteError(null);
          }
        }}
        title={tPackages("dialogDeleteTitle")}
        description={tPackages("dialogDeleteDesc")}
        itemLabels={packagesToDelete?.map((p) => `${p.title} (${p.slug})`) ?? []}
        errorMessage={deleteError}
        isPending={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
