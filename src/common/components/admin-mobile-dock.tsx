"use client";

import {
  CalendarCheck,
  CalendarDays,
  ExternalLink,
  FileText,
  Images,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { getAdminNavGroups } from "@/common/components/app-sidebar";
import { isAdminNavItemActive } from "@/common/components/nav-main";
import { getUserInitials } from "@/common/components/nav-user";
import {
  type MobileDockItem,
  MobileFloatingDock,
} from "@/common/components/shared/mobile-floating-dock";
import { Avatar, AvatarFallback } from "@/common/components/ui/avatar";
import { Button } from "@/common/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/common/components/ui/sheet";
import { authClient } from "@/infrastructure/auth/auth-client";

const SECONDARY_ADMIN_ROUTES = [
  "/admin/packages",
  "/admin/customers",
  "/admin/settings",
  "/admin/password",
  "/admin/galleries",
];

export function isAdminMobileMenuRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return SECONDARY_ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function getAdminMobileDockItems(
  pathname: string | null | undefined,
  tNav: (key: string) => string,
  onMenuClick?: () => void,
  isMenuOpen = false,
): MobileDockItem[] {
  const safePath = pathname ?? "/admin";

  return [
    {
      key: "overview",
      href: "/admin",
      label: tNav("mobileHome"),
      icon: LayoutDashboard,
      active: isAdminNavItemActive(safePath, "/admin"),
    },
    {
      key: "bookings",
      href: "/admin/bookings",
      label: tNav("mobileBookings"),
      icon: CalendarCheck,
      active: isAdminNavItemActive(safePath, "/admin/bookings"),
    },
    {
      key: "calendar",
      href: "/admin/calendar",
      label: tNav("mobileCalendar"),
      icon: CalendarDays,
      active: isAdminNavItemActive(safePath, "/admin/calendar"),
    },
    {
      key: "cms",
      href: "/admin/content",
      label: tNav("mobileCms"),
      icon: FileText,
      active: safePath === "/admin/content" || safePath.startsWith("/admin/content/"),
    },
    {
      key: "menu",
      label: tNav("mobileMenu"),
      icon: Menu,
      active: isMenuOpen || isAdminMobileMenuRoute(safePath),
      onClick: onMenuClick,
    },
  ];
}

export interface AdminMobileDockProps {
  currentUser?: {
    name: string;
    email: string;
  };
}

export function AdminMobileDock({ currentUser }: AdminMobileDockProps) {
  const pathname = usePathname();
  const router = useRouter();
  const tNav = useTranslations("adminNav");
  const tBrand = useTranslations("nav");

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const user = currentUser ?? {
    name: tNav("staffName"),
    email: tNav("staffEmail"),
  };
  const initials = getUserInitials(user.name);
  const navGroups = getAdminNavGroups(tNav);
  const dockItems = getAdminMobileDockItems(pathname, tNav, () => setIsMenuOpen(true), isMenuOpen);

  const storefrontLinks = [
    { href: "/", label: tNav("viewStorefront"), icon: ExternalLink },
    { href: "/gallery", label: tNav("viewGallery"), icon: Images },
    { href: "/packages", label: tNav("viewPackages"), icon: Layers },
    { href: "/track-order", label: tNav("viewTracking"), icon: Search },
  ];

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      setIsMenuOpen(false);
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <>
      <MobileFloatingDock ariaLabel={tNav("mobileNav")} items={dockItems} />

      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <SheetContent
          side="bottom"
          className="md:hidden max-h-[85dvh] rounded-t-3xl p-0 gap-0 overflow-hidden"
        >
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border shrink-0" />

          <SheetHeader className="px-5 pt-3 pb-3.5 border-b border-border/60 text-left">
            <div className="flex items-center justify-between gap-3 pr-8">
              <div className="flex items-center gap-2.5 min-w-0">
                <Image
                  src="/gradsun-no-bg.png"
                  alt={tBrand("brand")}
                  width={28}
                  height={28}
                  className="size-7 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <SheetTitle className="font-serif text-base font-semibold leading-tight truncate">
                    {tBrand("brand")}
                  </SheetTitle>
                  <SheetDescription className="text-[11px] uppercase tracking-wider truncate">
                    {tNav("title")}
                  </SheetDescription>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-full bg-muted/60 px-2.5 py-1 text-[10px] font-medium text-muted-foreground shrink-0">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                <span>{tNav("studioStatus")}</span>
              </div>
            </div>
          </SheetHeader>

          <div className="overflow-y-auto px-5 pb-7 pt-4 space-y-5">
            {navGroups.map((group) => (
              <div key={group.labelKey} className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = isAdminNavItemActive(pathname, item.url);
                    return (
                      <Button
                        key={item.url}
                        variant={isActive ? "default" : "outline"}
                        asChild
                        className="h-11 justify-start gap-2.5 px-3 rounded-xl text-xs"
                      >
                        <Link href={item.url} onClick={() => setIsMenuOpen(false)}>
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{item.title}</span>
                        </Link>
                      </Button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {tNav("sectionStorefront")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {storefrontLinks.map((linkItem) => {
                  const Icon = linkItem.icon;
                  return (
                    <Button
                      key={linkItem.href}
                      variant="ghost"
                      asChild
                      className="h-10 justify-start gap-2 px-3 rounded-xl text-xs border border-border/60 bg-muted/20"
                    >
                      <Link href={linkItem.href} onClick={() => setIsMenuOpen(false)}>
                        <Icon className="size-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate">{linkItem.label}</span>
                      </Link>
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/25 p-3.5 space-y-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="size-9 rounded-xl shrink-0">
                  <AvatarFallback className="rounded-xl bg-primary/10 text-primary font-semibold text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground truncate">{user.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={pathname.startsWith("/admin/password") ? "default" : "outline"}
                  asChild
                  className="h-10 justify-center gap-2 rounded-xl text-xs"
                >
                  <Link href="/admin/password" onClick={() => setIsMenuOpen(false)}>
                    <KeyRound className="size-3.5 shrink-0" />
                    <span className="truncate">{tNav("changePassword")}</span>
                  </Link>
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  disabled={isSigningOut}
                  onClick={() => void handleSignOut()}
                  className="h-10 justify-center gap-2 rounded-xl text-xs"
                >
                  <LogOut className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {isSigningOut ? tNav("signingOut") : tNav("signOut")}
                  </span>
                </Button>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
