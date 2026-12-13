"use client";

import {
  KeyRound,
  Lightbulb,
  LightbulbOff,
  Lock,
  ShieldCheck,
  UserCheck,
  UserPen,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/common/components/ui/field";
import { Input } from "@/common/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/common/components/ui/select";
import { changeOwnPasswordAction } from "../actions/change-own-password.action";
import { resetAdminPasswordAction } from "../actions/reset-admin-password.action";
import { updateOwnProfileAction } from "../actions/update-own-profile.action";
import type { ResettableAdminUser } from "../repositories/auth.repository";

interface PasswordInputFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  showLabel: string;
  hideLabel: string;
  autoComplete?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

function PasswordInputField({
  id,
  label,
  value,
  placeholder,
  showLabel,
  hideLabel,
  autoComplete,
  disabled,
  onChange,
}: PasswordInputFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required
          className="h-9 pr-9 text-xs font-mono"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? hideLabel : showLabel}
          title={visible ? hideLabel : showLabel}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          {visible ? (
            <Lightbulb className="size-3.5 text-amber-500 fill-amber-500/20" />
          ) : (
            <LightbulbOff className="size-3.5" />
          )}
        </Button>
      </div>
    </Field>
  );
}

export interface PasswordManagementFormProps {
  currentUser: {
    userId: string;
    email: string;
    name: string;
  };
  canChangeOwnPassword: boolean;
  canResetAdminPassword: boolean;
  resettableAdmins: ResettableAdminUser[];
}

export function PasswordManagementForm({
  currentUser,
  canChangeOwnPassword,
  canResetAdminPassword,
  resettableAdmins,
}: PasswordManagementFormProps) {
  const t = useTranslations("adminPassword");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [displayName, setDisplayName] = useState(currentUser.name);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newOwnPassword, setNewOwnPassword] = useState("");
  const [confirmOwnPassword, setConfirmOwnPassword] = useState("");

  const [selectedAdminId, setSelectedAdminId] = useState(resettableAdmins[0]?.id ?? "");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [confirmAdminPassword, setConfirmAdminPassword] = useState("");

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      toast.error(t("displayNameTooShortError"));
      return;
    }

    if (trimmedName.length > 80) {
      toast.error(t("displayNameTooLongError"));
      return;
    }

    startTransition(async () => {
      try {
        const res = await updateOwnProfileAction({
          name: trimmedName,
        });

        if (res?.serverError || res?.validationErrors || !res?.data) {
          toast.error(res?.serverError || t("profileUpdateError"));
          return;
        }

        setDisplayName(res.data.name);
        toast.success(t("profileUpdateSuccess"));
        router.refresh();
      } catch {
        toast.error(t("profileUpdateError"));
      }
    });
  };

  const handleOwnPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (newOwnPassword.length < 8) {
      toast.error(t("passwordTooShortError"));
      return;
    }

    if (newOwnPassword !== confirmOwnPassword) {
      toast.error(t("passwordMismatchError"));
      return;
    }

    startTransition(async () => {
      try {
        const res = await changeOwnPasswordAction({
          currentPassword,
          newPassword: newOwnPassword,
          confirmPassword: confirmOwnPassword,
        });

        if (res?.serverError || res?.validationErrors || !res?.data) {
          toast.error(res?.serverError || t("genericError"));
          return;
        }

        setCurrentPassword("");
        setNewOwnPassword("");
        setConfirmOwnPassword("");
        toast.success(t("changeSuccess"));
      } catch {
        toast.error(t("genericError"));
      }
    });
  };

  const handleResetAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (newAdminPassword.length < 8) {
      toast.error(t("passwordTooShortError"));
      return;
    }

    if (newAdminPassword !== confirmAdminPassword) {
      toast.error(t("passwordMismatchError"));
      return;
    }

    startTransition(async () => {
      try {
        const res = await resetAdminPasswordAction({
          targetUserId: selectedAdminId,
          newPassword: newAdminPassword,
          confirmPassword: confirmAdminPassword,
        });

        if (res?.serverError || res?.validationErrors || !res?.data) {
          toast.error(res?.serverError || t("genericError"));
          return;
        }

        setNewAdminPassword("");
        setConfirmAdminPassword("");
        toast.success(t("resetSuccess", { email: res.data.targetEmail }));
      } catch {
        toast.error(t("genericError"));
      }
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* Active Account Overview */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted/50 text-primary">
              {canResetAdminPassword ? (
                <Lock className="size-4" />
              ) : (
                <UserCheck className="size-4" />
              )}
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("activeAccountLabel")}</p>
              <p className="text-sm font-semibold text-foreground">{currentUser.name}</p>
              <p className="font-mono text-xs text-muted-foreground">{currentUser.email}</p>
            </div>
          </div>
          <Badge
            variant={canResetAdminPassword ? "secondary" : "outline"}
            className="w-fit gap-1.5"
          >
            {canResetAdminPassword ? (
              <ShieldCheck className="size-3.5 text-primary" />
            ) : (
              <KeyRound className="size-3.5 text-primary" />
            )}
            <span>{canResetAdminPassword ? t("protectedBadge") : t("editableBadge")}</span>
          </Badge>
        </CardContent>
      </Card>

      {/* Account Display Name */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-serif text-base">
            <UserPen className="size-4 text-primary" />
            <span>{t("profileTitle")}</span>
          </CardTitle>
          <CardDescription className="text-xs">{t("profileDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="displayName">{t("displayNameLabel")}</FieldLabel>
                <Input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t("displayNamePlaceholder")}
                  maxLength={80}
                  disabled={isPending}
                  required
                  className="h-9 text-xs"
                />
              </Field>
            </FieldGroup>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                size="sm"
                className="h-11 w-full sm:h-8 sm:w-auto gap-1.5 text-xs"
                disabled={isPending}
              >
                <UserPen className="size-3.5" />
                <span>{isPending ? t("savingBtn") : t("submitProfileBtn")}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Protected Superadmin Lock Notice */}
      {canResetAdminPassword && !canChangeOwnPassword && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
              <Lock className="size-4 shrink-0" />
              <span>{t("superadminLockTitle")}</span>
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed text-amber-700/90 dark:text-amber-300/80">
              {t("superadminLockDesc")}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Standard Admin Self-Service Password Change */}
      {canChangeOwnPassword && !canResetAdminPassword && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-base">
              <KeyRound className="size-4 text-primary" />
              <span>{t("changeOwnTitle")}</span>
            </CardTitle>
            <CardDescription className="text-xs">{t("changeOwnDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleOwnPasswordSubmit} className="space-y-4">
              <FieldGroup>
                <PasswordInputField
                  id="currentPassword"
                  label={t("currentPasswordLabel")}
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  placeholder={t("currentPasswordPlaceholder")}
                  showLabel={t("showPassword")}
                  hideLabel={t("hidePassword")}
                  autoComplete="current-password"
                  disabled={isPending}
                />
                <PasswordInputField
                  id="newOwnPassword"
                  label={t("newPasswordLabel")}
                  value={newOwnPassword}
                  onChange={setNewOwnPassword}
                  placeholder={t("newPasswordPlaceholder")}
                  showLabel={t("showPassword")}
                  hideLabel={t("hidePassword")}
                  autoComplete="new-password"
                  disabled={isPending}
                />
                <PasswordInputField
                  id="confirmOwnPassword"
                  label={t("confirmPasswordLabel")}
                  value={confirmOwnPassword}
                  onChange={setConfirmOwnPassword}
                  placeholder={t("confirmPasswordPlaceholder")}
                  showLabel={t("showPassword")}
                  hideLabel={t("hidePassword")}
                  autoComplete="new-password"
                  disabled={isPending}
                />
              </FieldGroup>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  size="sm"
                  className="h-11 w-full sm:h-8 sm:w-auto gap-1.5 text-xs"
                  disabled={isPending}
                >
                  <KeyRound className="size-3.5" />
                  <span>{isPending ? t("savingBtn") : t("submitChangeBtn")}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Superadmin Recovery Reset Form for Admin Accounts */}
      {canResetAdminPassword && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-base">
              <ShieldCheck className="size-4 text-primary" />
              <span>{t("resetAdminTitle")}</span>
            </CardTitle>
            <CardDescription className="text-xs">{t("resetAdminDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            {resettableAdmins.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("noResettableAdmins")}</p>
            ) : (
              <form onSubmit={handleResetAdminSubmit} className="space-y-4">
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="targetAdminSelect">{t("targetAdminLabel")}</FieldLabel>
                    <Select
                      value={selectedAdminId}
                      onValueChange={setSelectedAdminId}
                      disabled={isPending}
                    >
                      <SelectTrigger id="targetAdminSelect" className="h-9 text-xs font-mono">
                        <SelectValue placeholder={t("targetAdminPlaceholder")} />
                      </SelectTrigger>
                      <SelectContent>
                        {resettableAdmins.map((admin) => (
                          <SelectItem key={admin.id} value={admin.id} className="text-xs font-mono">
                            {admin.name ? `${admin.name} (${admin.email})` : admin.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <PasswordInputField
                    id="newAdminPassword"
                    label={t("newAdminPasswordLabel")}
                    value={newAdminPassword}
                    onChange={setNewAdminPassword}
                    placeholder={t("newAdminPasswordPlaceholder")}
                    showLabel={t("showPassword")}
                    hideLabel={t("hidePassword")}
                    autoComplete="new-password"
                    disabled={isPending}
                  />
                  <PasswordInputField
                    id="confirmAdminPassword"
                    label={t("confirmAdminPasswordLabel")}
                    value={confirmAdminPassword}
                    onChange={setConfirmAdminPassword}
                    placeholder={t("confirmAdminPasswordPlaceholder")}
                    showLabel={t("showPassword")}
                    hideLabel={t("hidePassword")}
                    autoComplete="new-password"
                    disabled={isPending}
                  />
                </FieldGroup>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    size="sm"
                    className="h-11 w-full sm:h-8 sm:w-auto gap-1.5 text-xs"
                    disabled={isPending || !selectedAdminId}
                  >
                    <ShieldCheck className="size-3.5" />
                    <span>{isPending ? t("resettingBtn") : t("submitResetBtn")}</span>
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
