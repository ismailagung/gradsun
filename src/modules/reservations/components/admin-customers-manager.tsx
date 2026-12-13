"use client";

import { MapPin, MessageCircle, Phone, Search, Trash2, Users } from "lucide-react";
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
import { deleteCustomersAction } from "../actions/delete-customers.action";
import type { CustomerDirectoryItem } from "../use-cases/get-customers-directory.use-case";

interface AdminCustomersManagerProps {
  initialCustomers: CustomerDirectoryItem[];
}

export function AdminCustomersManager({ initialCustomers }: AdminCustomersManagerProps) {
  const tCustomers = useTranslations("adminCustomers");
  const tCommon = useTranslations("common");

  const [customers, setCustomers] = useState<CustomerDirectoryItem[]>(initialCustomers);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetsToDelete, setTargetsToDelete] = useState<CustomerDirectoryItem[] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredCustomers = customers.filter((client) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      client.name.toLowerCase().includes(q) ||
      client.phone.toLowerCase().includes(q) ||
      client.instagram.toLowerCase().includes(q) ||
      client.lastLocation.toLowerCase().includes(q)
    );
  });

  const selectedSet = new Set(selectedIds);
  const visibleSelectedCount = filteredCustomers.filter((c) => selectedSet.has(c.id)).length;
  const allVisibleSelected =
    filteredCustomers.length > 0 && visibleSelectedCount === filteredCustomers.length;
  const selectedTargets = customers.filter((c) => selectedSet.has(c.id));

  const handleToggleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id),
    );
  };

  const handleConfirmDelete = (confirmationText: string) => {
    if (!targetsToDelete || targetsToDelete.length === 0) return;
    const customerIds = targetsToDelete.map((c) => c.id);
    setDeleteError(null);

    startTransition(async () => {
      try {
        const res = await deleteCustomersAction({ customerIds, confirmationText });
        if (res?.serverError || !res?.data) {
          const message = res?.serverError || tCustomers("deleteError");
          setDeleteError(message);
          toast.error(message);
          return;
        }

        const deletedSet = new Set(res.data.deletedCustomerIds);
        setCustomers((prev) => prev.filter((c) => !deletedSet.has(c.id)));
        setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
        setTargetsToDelete(null);
        toast.success(tCustomers("deleteSuccess", { count: res.data.deletedCustomerIds.length }));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : tCustomers("deleteError");
        setDeleteError(message);
        toast.error(message);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
          {tCustomers("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground font-sans">{tCustomers("subtitle")}</p>
      </div>

      {/* Search Input Bar */}
      <Card className="bg-card shadow-xs">
        <CardContent className="p-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="customerSearch" className="sr-only">
              {tCustomers("searchPlaceholder")}
            </label>
            <Input
              id="customerSearch"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tCustomers("searchPlaceholder")}
              className="h-8 pl-8 text-xs bg-background"
            />
          </div>
        </CardContent>
      </Card>

      {/* Customers Table */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            <CardTitle className="font-serif text-base font-medium">
              {tCustomers("title")}
            </CardTitle>
          </div>
          <CardDescription className="text-xs">{tCustomers("description")}</CardDescription>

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
            {filteredCustomers.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                {tCustomers("emptyCustomers")}
              </div>
            ) : (
              filteredCustomers.map((client) => {
                const isChecked = selectedSet.has(client.id);
                return (
                  <div
                    key={client.id}
                    className={`rounded-lg border p-3.5 space-y-3 ${isChecked ? "bg-muted/30 border-primary/40" : "bg-background/60"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Checkbox
                          checked={isChecked}
                          disabled={isPending}
                          aria-label={tCommon("selectRowLabel", { name: client.name })}
                          onCheckedChange={(checked) =>
                            handleToggleSelect(client.id, Boolean(checked))
                          }
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">
                            {client.name}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground truncate">
                            {client.phone}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-xs font-mono">
                        {client.orders}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground">
                          {tCustomers("thLastLocation")}
                        </p>
                        <p className="truncate font-medium">{client.lastLocation}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground">{tCustomers("thSpent")}</p>
                        <p className="font-mono font-semibold">{client.spent}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 flex-1 gap-1.5 text-xs"
                        asChild
                      >
                        <a
                          href={`https://wa.me/${client.phone.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <MessageCircle className="size-3.5" />
                          <span>{tCustomers("btnContact")}</span>
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive"
                        aria-label={tCustomers("btnDelete")}
                        disabled={isPending}
                        onClick={() => {
                          setDeleteError(null);
                          setTargetsToDelete([client]);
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
                      disabled={filteredCustomers.length === 0 || isPending}
                      aria-label={tCommon("selectAllRows")}
                      onCheckedChange={(checked) => {
                        const visibleIds = filteredCustomers.map((c) => c.id);
                        if (checked) {
                          setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
                        } else {
                          const visibleSet = new Set(visibleIds);
                          setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
                        }
                      }}
                    />
                  </TableHead>
                  <TableHead>{tCustomers("thClient")}</TableHead>
                  <TableHead>{tCustomers("thPhone")}</TableHead>
                  <TableHead>{tCustomers("thInstagram")}</TableHead>
                  <TableHead>{tCustomers("thLastLocation")}</TableHead>
                  <TableHead>{tCustomers("thOrders")}</TableHead>
                  <TableHead>{tCustomers("thSpent")}</TableHead>
                  <TableHead className="text-right">{tCustomers("thAction")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-32 text-center text-xs text-muted-foreground"
                    >
                      {tCustomers("emptyCustomers")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCustomers.map((client) => {
                    const isChecked = selectedSet.has(client.id);
                    return (
                      <TableRow key={client.id} className={isChecked ? "bg-muted/30" : undefined}>
                        <TableCell>
                          <Checkbox
                            checked={isChecked}
                            disabled={isPending}
                            aria-label={tCommon("selectRowLabel", { name: client.name })}
                            onCheckedChange={(checked) =>
                              handleToggleSelect(client.id, Boolean(checked))
                            }
                          />
                        </TableCell>
                        <TableCell className="font-medium text-foreground">{client.name}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Phone className="size-3 text-muted-foreground" />
                            <span>{client.phone}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {client.instagram !== "-" ? (
                            <a
                              href={`https://instagram.com/${client.instagram.replace(/^@/, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:underline hover:text-foreground transition-colors"
                            >
                              {client.instagram}
                            </a>
                          ) : (
                            <span>{"-"}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="size-3 text-primary shrink-0" />
                            <span>{client.lastLocation}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs font-mono">
                            {client.orders}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">
                          {client.spent}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 text-xs"
                              asChild
                            >
                              <a
                                href={`https://wa.me/${client.phone.replace(/[^0-9]/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <MessageCircle className="size-3" />
                                <span>{tCustomers("btnContact")}</span>
                              </a>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                              aria-label={tCustomers("btnDelete")}
                              disabled={isPending}
                              onClick={() => {
                                setDeleteError(null);
                                setTargetsToDelete([client]);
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
        title={tCustomers("dialogDeleteTitle")}
        description={tCustomers("dialogDeleteDesc", { count: targetsToDelete?.length ?? 0 })}
        itemLabels={targetsToDelete?.map((c) => `${c.name} (${c.phone})`) ?? []}
        warningText={tCustomers("dialogDeleteWarning")}
        errorMessage={deleteError}
        isPending={isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
