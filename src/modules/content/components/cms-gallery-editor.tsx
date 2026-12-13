"use client";

import { cn } from "cn";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit2,
  Filter,
  GripVertical,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import Image from "next/image";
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
  CardFooter,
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
import type { GeneralSettings } from "@/modules/settings/schemas/general-settings.schema";
import { updateGalleryContentAction } from "../actions/update-gallery-content.action";
import {
  DEFAULT_GALLERY_CONTENT,
  DEFAULT_GALLERY_ITEMS,
  type GalleryCms,
  type GalleryPortfolioItem,
} from "../schemas/content-settings.schema";
import { normalizeListOrders, reorderListItems } from "../services/reorder-list.service";
import { GalleryJustifiedShowcase } from "./gallery-justified-showcase";
import { ImageUploaderField } from "./image-uploader-field";
import { LivePreviewFrame } from "./live-preview-frame";

interface CmsGalleryEditorProps {
  initialContent: GalleryCms;
  generalSettings?: GeneralSettings;
}

type SectionKey = "header" | "portfolio";

export function CmsGalleryEditor({ initialContent, generalSettings }: CmsGalleryEditorProps) {
  const tCms = useTranslations("adminCms");
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");

  const [content, setContent] = useState<GalleryCms>(initialContent);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const [savingSection, setSavingSection] = useState<SectionKey | null>(null);
  const [savedSection, setSavedSection] = useState<SectionKey | null>(null);
  const [resetConfirmSection, setResetConfirmSection] = useState<SectionKey | null>(null);

  // Item Add / Edit Modal state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemFormData, setItemFormData] = useState<Omit<GalleryPortfolioItem, "id" | "order">>({
    title: "",
    category: "Solo Graduation",
    description: "",
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
  });

  // Item Delete Confirmation & Drag-and-Drop state
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [itemsToDelete, setItemsToDelete] = useState<GalleryPortfolioItem[] | null>(null);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);

  const isMobile = device === "mobile";

  const handleHeaderChange = (field: "tag" | "title" | "subtitle", value: string) => {
    setContent((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveSection = async (section: SectionKey) => {
    setSavingSection(section);
    try {
      const res = await updateGalleryContentAction(content);
      if (res?.data) {
        setSavedSection(section);
        toast.success(tCms("sectionSavedSuccess"));
        setTimeout(() => setSavedSection((prev) => (prev === section ? null : prev)), 3000);
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    } finally {
      setSavingSection(null);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetConfirmSection) return;
    const targetSection = resetConfirmSection;
    setResetConfirmSection(null);

    let updatedContent: GalleryCms = { ...content };
    if (targetSection === "header") {
      updatedContent = {
        ...content,
        tag: DEFAULT_GALLERY_CONTENT.tag,
        title: DEFAULT_GALLERY_CONTENT.title,
        subtitle: DEFAULT_GALLERY_CONTENT.subtitle,
      };
    } else if (targetSection === "portfolio") {
      updatedContent = {
        ...content,
        items: JSON.parse(JSON.stringify(DEFAULT_GALLERY_ITEMS)),
      };
    }

    setContent(updatedContent);

    try {
      setSavingSection(targetSection);
      const res = await updateGalleryContentAction(updatedContent);
      if (res?.data) {
        setSavedSection(targetSection);
        toast.success(tCms("sectionSavedSuccess"));
        setTimeout(() => setSavedSection((prev) => (prev === targetSection ? null : prev)), 3000);
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    } finally {
      setSavingSection(null);
    }
  };

  const openAddItemModal = () => {
    setEditingItemId(null);
    setItemFormData({
      title: "",
      category: "Solo Graduation",
      description: "",
      imageUrl: "/logo-bg.jpg",
      aspectRatio: "portrait",
    });
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item: GalleryPortfolioItem) => {
    setEditingItemId(item.id);
    setItemFormData({
      title: item.title,
      category: item.category,
      description: item.description,
      imageUrl: item.imageUrl,
      aspectRatio: item.aspectRatio,
    });
    setIsItemModalOpen(true);
  };

  const handleSaveItemForm = () => {
    if (!itemFormData.title.trim() || !itemFormData.description.trim()) return;

    if (editingItemId) {
      // Update existing item
      setContent((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === editingItemId
            ? {
                ...it,
                ...itemFormData,
              }
            : it,
        ),
      }));
    } else {
      // Add new item
      const newItem: GalleryPortfolioItem = {
        id: `gallery-item-${Date.now()}`,
        ...itemFormData,
        order: 1,
      };
      setContent((prev) => ({
        ...prev,
        items: normalizeListOrders([newItem, ...prev.items]),
      }));
    }
    setIsItemModalOpen(false);
  };

  const handleMoveItem = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    setContent((prev) => ({
      ...prev,
      items: reorderListItems(prev.items, index, targetIndex),
    }));
  };

  const handleDropItem = (targetId: string) => {
    if (!draggedItemId || draggedItemId === targetId) {
      setDraggedItemId(null);
      setDragOverItemId(null);
      return;
    }

    setContent((prev) => {
      const fromIndex = prev.items.findIndex((it) => it.id === draggedItemId);
      const toIndex = prev.items.findIndex((it) => it.id === targetId);
      return {
        ...prev,
        items: reorderListItems(prev.items, fromIndex, toIndex),
      };
    });
    setDraggedItemId(null);
    setDragOverItemId(null);
  };

  const selectedItemSet = new Set(selectedItemIds);
  const selectedItems = content.items.filter((it) => selectedItemSet.has(it.id));
  const allItemsSelected =
    content.items.length > 0 && selectedItems.length === content.items.length;

  const handleToggleItemSelect = (id: string, checked: boolean) => {
    setSelectedItemIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id),
    );
  };

  const handleDeleteItems = async () => {
    if (!itemsToDelete || itemsToDelete.length === 0) return;
    const idsToRemove = new Set(itemsToDelete.map((it) => it.id));
    const nextContent: GalleryCms = {
      ...content,
      items: normalizeListOrders(content.items.filter((it) => !idsToRemove.has(it.id))),
    };
    setContent(nextContent);
    setSelectedItemIds((prev) => prev.filter((id) => !idsToRemove.has(id)));
    setItemsToDelete(null);

    try {
      const res = await updateGalleryContentAction(nextContent);
      if (res?.data) {
        setSavedSection("portfolio");
        toast.success(tCms("sectionSavedSuccess"));
        setTimeout(() => setSavedSection((prev) => (prev === "portfolio" ? null : prev)), 3000);
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    }
  };

  // Filter items for Live Preview
  const filteredPreviewItems = content.items.filter((it) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "solo") return it.category.toLowerCase().includes("solo");
    if (activeFilter === "cohort")
      return (
        it.category.toLowerCase().includes("cohort") ||
        it.category.toLowerCase().includes("besties") ||
        it.category.toLowerCase().includes("group")
      );
    if (activeFilter === "golden") return it.category.toLowerCase().includes("golden");
    if (activeFilter === "studio") return it.category.toLowerCase().includes("studio");
    return true;
  });

  return (
    <div className="space-y-6">
      {/* CMS Header & Actions Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {tCms("galleryTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{tCms("galleryDesc")}</p>
        </div>

        <div className="flex items-center gap-2">
          {savedSection && (
            <Badge
              variant="outline"
              className="gap-1 border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-xs"
            >
              <Check className="size-3" />
              <span>{tCms("sectionSavedSuccess")}</span>
            </Badge>
          )}
        </div>
      </div>

      {/* Main Split Grid: Editor (Left 5 cols) & Live Preview (Right 7 cols) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: Form Controls */}
        <div className="min-w-0 lg:col-span-5 space-y-4">
          {/* 1. GALLERY HEADER COPY CARD */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                {tCms("sectionGalleryHeader")}
              </CardTitle>
              <CardDescription className="text-xs">{tCms("galleryDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTag")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.tag}
                  onChange={(e) => handleHeaderChange("tag", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.title}
                  onChange={(e) => handleHeaderChange("title", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionSubtitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.subtitle}
                  onChange={(e) => handleHeaderChange("subtitle", e.target.value)}
                />
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setResetConfirmSection("header")}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetGalleryCopy")}</span>
              </Button>
              <div className="flex items-center gap-2">
                {savedSection === "header" && (
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {tCms("sectionSavedSuccess")}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={savingSection === "header"}
                  onClick={() => handleSaveSection("header")}
                >
                  {savingSection === "header" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Save className="size-3" />
                  )}
                  <span>
                    {savingSection === "header" ? tCms("btnSaving") : tCms("btnSaveGalleryCopy")}
                  </span>
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* 2. PORTFOLIO SHOWCASE COLLECTION CARD */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="text-sm font-semibold">
                  {tCms("sectionGalleryPortfolio")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {tCms("hintDragReorderGallery", { count: content.items.length })}
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                className="w-full sm:w-auto h-9 sm:h-7 text-xs gap-1 shadow-xs"
                onClick={openAddItemModal}
              >
                <Plus className="size-3.5" />
                <span>{tCms("btnAddPortfolioItem")}</span>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {content.items.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={
                        allItemsSelected ? true : selectedItems.length > 0 ? "indeterminate" : false
                      }
                      aria-label={tCommon("selectAllRows")}
                      onCheckedChange={(checked) => {
                        setSelectedItemIds(checked ? content.items.map((it) => it.id) : []);
                      }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {selectedItems.length > 0
                        ? tCommon("bulkSelectedCount", { count: selectedItems.length })
                        : tCommon("selectAllRows")}
                    </span>
                  </div>
                  {selectedItems.length > 0 ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => setSelectedItemIds([])}
                      >
                        {tCommon("btnClearSelection")}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-7 gap-1 text-xs font-semibold"
                        onClick={() => setItemsToDelete(selectedItems)}
                      >
                        <Trash2 className="size-3" />
                        <span>{tCommon("btnBulkRemove", { count: selectedItems.length })}</span>
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {content.items.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                  {tCms("noPortfolioItems")}
                </div>
              ) : (
                <ul className="divide-y divide-border/60 max-h-[380px] overflow-y-auto pr-1">
                  {content.items.map((item, index) => {
                    const isChecked = selectedItemSet.has(item.id);
                    const isDragged = draggedItemId === item.id;
                    const isDropTarget =
                      dragOverItemId === item.id && draggedItemId !== null && !isDragged;

                    return (
                      <li
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", item.id);
                          setDraggedItemId(item.id);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverItemId !== item.id) {
                            setDragOverItemId(item.id);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropItem(item.id);
                        }}
                        onDragEnd={() => {
                          setDraggedItemId(null);
                          setDragOverItemId(null);
                        }}
                        className={cn(
                          "py-2.5 px-1.5 flex items-center justify-between gap-2 group rounded-lg transition-colors cursor-grab active:cursor-grabbing",
                          isDragged && "opacity-50 bg-muted/40",
                          isDropTarget && "bg-primary/5 ring-1 ring-primary/40",
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="size-3.5 text-muted-foreground shrink-0" />
                          <Checkbox
                            checked={isChecked}
                            aria-label={tCommon("selectRowLabel", { name: item.title })}
                            onCheckedChange={(checked) =>
                              handleToggleItemSelect(item.id, Boolean(checked))
                            }
                          />
                          <div className="relative size-11 rounded-lg overflow-hidden bg-muted border shrink-0">
                            <Image
                              src={item.imageUrl || "/logo-bg.jpg"}
                              alt={item.title}
                              fill
                              unoptimized
                              referrerPolicy="no-referrer"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <h4 className="font-serif text-xs font-semibold truncate leading-tight">
                              {item.title}
                            </h4>
                            <p className="text-[10px] text-muted-foreground truncate leading-tight">
                              {item.description}
                            </p>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {`#${index + 1}`}
                              </span>
                              <Badge
                                variant="secondary"
                                className="text-[9px] px-1.5 py-0 h-4 border-border font-normal"
                              >
                                {item.category}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-7 p-0 text-muted-foreground hover:text-foreground"
                            disabled={index === 0}
                            onClick={() => handleMoveItem(index, "up")}
                            aria-label={tCms("btnMoveUp")}
                          >
                            <ArrowUp className="size-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-7 p-0 text-muted-foreground hover:text-foreground"
                            disabled={index === content.items.length - 1}
                            onClick={() => handleMoveItem(index, "down")}
                            aria-label={tCms("btnMoveDown")}
                          >
                            <ArrowDown className="size-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-7 p-0 text-muted-foreground hover:text-foreground"
                            onClick={() => openEditItemModal(item)}
                          >
                            <Edit2 className="size-3" />
                            <span className="sr-only">{tCms("btnEditPortfolioItem")}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-7 p-0 text-muted-foreground hover:text-destructive"
                            onClick={() => setItemsToDelete([item])}
                          >
                            <Trash2 className="size-3" />
                            <span className="sr-only">{tCms("btnDeletePortfolioItem")}</span>
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setResetConfirmSection("portfolio")}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetPortfolioCollection")}</span>
              </Button>
              <div className="flex items-center gap-2">
                {savedSection === "portfolio" && (
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {tCms("sectionSavedSuccess")}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={savingSection === "portfolio"}
                  onClick={() => handleSaveSection("portfolio")}
                >
                  {savingSection === "portfolio" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Save className="size-3" />
                  )}
                  <span>
                    {savingSection === "portfolio"
                      ? tCms("btnSaving")
                      : tCms("btnSavePortfolioCollection")}
                  </span>
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>

        {/* Right Column: Full 1-Page Gallery Live Preview */}
        <div className="min-w-0 lg:col-span-7 lg:sticky lg:top-20">
          <LivePreviewFrame
            url="gradsun.studio/gallery"
            device={device}
            onDeviceChange={setDevice}
            activeNav="gallery"
            branding={generalSettings?.branding}
            footer={generalSettings?.footer}
          >
            <div className="py-6 sm:py-8 px-4 sm:px-6 space-y-6">
              {/* Left-aligned Gallery Page Header matching /gallery */}
              <div
                className={`flex justify-between gap-4 pb-6 border-b border-border ${
                  isMobile ? "flex-col" : "flex-col md:flex-row md:items-end"
                }`}
              >
                <div className="flex flex-col gap-1.5 max-w-xl">
                  {content.tag ? (
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      {content.tag}
                    </span>
                  ) : null}
                  <h1 className="font-serif text-2xl sm:text-3xl text-foreground tracking-tight">
                    {content.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    {content.subtitle}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  className={`h-8 rounded-full shadow-xs gap-1.5 text-xs shrink-0 ${
                    isMobile ? "w-full" : "w-auto"
                  }`}
                >
                  <Sparkles className="size-3.5" />
                  <span>{tNav("bookSession")}</span>
                </Button>
              </div>

              {/* Left-aligned Filter Navigation Chips */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: "all", label: tCms("previewFilterAll") },
                  { key: "solo", label: tCms("previewFilterSolo") },
                  { key: "cohort", label: tCms("previewFilterCohort") },
                  { key: "golden", label: tCms("previewFilterGolden") },
                  { key: "studio", label: tCms("previewFilterStudio") },
                ].map((filter) => (
                  <Button
                    key={filter.key}
                    type="button"
                    variant={activeFilter === filter.key ? "default" : "outline"}
                    size="sm"
                    className="h-8 px-3.5 text-xs rounded-full border-border gap-1.5"
                    onClick={() => setActiveFilter(filter.key)}
                  >
                    {filter.key === "all" ? <Filter className="size-3" /> : null}
                    <span>{filter.label}</span>
                  </Button>
                ))}
              </div>

              {/* Authentic Justified Row Gallery Showcase matching /gallery */}
              {filteredPreviewItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  {tCms("noPortfolioItems")}
                </div>
              ) : (
                <GalleryJustifiedShowcase items={filteredPreviewItems} />
              )}
            </div>
          </LivePreviewFrame>
        </div>
      </div>

      {/* MODAL 1: ADD / EDIT PORTFOLIO ITEM DIALOG */}
      <Dialog open={isItemModalOpen} onOpenChange={setIsItemModalOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg">
              {editingItemId ? tCms("dialogEditPortfolioTitle") : tCms("dialogAddPortfolioTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {tCms("dialogPortfolioDesc")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <ImageUploaderField
              label={tCms("labelPhotoUpload")}
              value={itemFormData.imageUrl}
              onChange={(url) => setItemFormData((prev) => ({ ...prev, imageUrl: url }))}
              folder="gallery"
            />

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{tCms("labelPhotoTitle")}</Label>
              <Input
                className="h-8 text-xs"
                placeholder={tCms("placeholderPhotoTitle")}
                value={itemFormData.title}
                onChange={(e) => setItemFormData((prev) => ({ ...prev, title: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{tCms("labelPhotoCategory")}</Label>
              <Input
                className="h-8 text-xs"
                placeholder={tCms("placeholderPhotoCategory")}
                value={itemFormData.category}
                onChange={(e) => setItemFormData((prev) => ({ ...prev, category: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{tCms("labelPhotoDescription")}</Label>
              <Input
                className="h-8 text-xs"
                placeholder={tCms("placeholderPhotoDescription")}
                value={itemFormData.description}
                onChange={(e) =>
                  setItemFormData((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setIsItemModalOpen(false)}
            >
              <span>{tCms("btnCancel")}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs"
              onClick={handleSaveItemForm}
              disabled={!itemFormData.title.trim() || !itemFormData.description.trim()}
            >
              <Check className="size-3 mr-1" />
              <span>{tCms("btnSave")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: RESET CONFIRMATION DIALOG */}
      <Dialog
        open={resetConfirmSection !== null}
        onOpenChange={(open) => !open && setResetConfirmSection(null)}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg">
              {resetConfirmSection === "header"
                ? tCms("dialogResetGalleryCopyTitle")
                : tCms("dialogResetPortfolioTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {resetConfirmSection === "header"
                ? tCms("dialogResetGalleryCopyDesc")
                : tCms("dialogResetPortfolioDesc")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setResetConfirmSection(null)}
            >
              <span>{tCms("btnCancel")}</span>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-8 text-xs"
              onClick={handleConfirmReset}
            >
              <RotateCcw className="size-3 mr-1" />
              <span>{tCms("btnConfirmReset")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: DELETE CONFIRMATION DIALOG */}
      <ConfirmDeleteDialog
        open={Boolean(itemsToDelete)}
        onOpenChange={(open) => !open && setItemsToDelete(null)}
        title={tCms("dialogDeletePhotoTitle")}
        description={tCms("dialogDeletePhotoDesc")}
        itemLabels={itemsToDelete?.map((it) => it.title) ?? []}
        onConfirm={handleDeleteItems}
      />
    </div>
  );
}
