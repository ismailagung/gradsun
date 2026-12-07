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
  MessageSquareQuote,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { isAdminNavItemActive } from "@/common/components/nav-main";
import {
  type MobileDockItem,
  MobileFloatingDock,
} from "@/common/components/shared/mobile-floating-dock";
import { authClient } from "@/infrastructure/auth/auth-client";

export function getAdminMobileDockItems(
  pathname: string | null | undefined,
  tNav: (key: string) => string,
  options?: {
    onSignOut?: () => void;
    isSigningOut?: boolean;
  },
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
      key: "packages",
      href: "/admin/packages",
      label: tNav("mobilePackages"),
      icon: Layers,
      active: isAdminNavItemActive(safePath, "/admin/packages"),
    },
    {
      key: "customers",
      href: "/admin/customers",
      label: tNav("mobileCustomers"),
      icon: Users,
      active: isAdminNavItemActive(safePath, "/admin/customers"),
    },
    {
      key: "settings",
      href: "/admin/settings",
      label: tNav("mobileSettings"),
      icon: Settings,
      active: isAdminNavItemActive(safePath, "/admin/settings"),
    },
    {
      key: "cms-home",
      href: "/admin/content",
      label: tNav("mobileCmsHome"),
      icon: FileText,
      active: isAdminNavItemActive(safePath, "/admin/content"),
    },
    {
      key: "cms-gallery",
      href: "/admin/content/gallery",
      label: tNav("mobileCmsGallery"),
      icon: Images,
      active: isAdminNavItemActive(safePath, "/admin/content/gallery"),
    },
    {
      key: "cms-packages",
      href: "/admin/content/packages",
      label: tNav("mobileCmsPackages"),
      icon: Sparkles,
      active: isAdminNavItemActive(safePath, "/admin/content/packages"),
    },
    {
      key: "cms-reviews",
      href: "/admin/content/testimonials",
      label: tNav("mobileCmsReviews"),
      icon: MessageSquareQuote,
      active: isAdminNavItemActive(safePath, "/admin/content/testimonials"),
    },
    {
      key: "password",
      href: "/admin/password",
      label: tNav("mobilePassword"),
      icon: KeyRound,
      active: isAdminNavItemActive(safePath, "/admin/password"),
    },
    {
      key: "storefront",
      href: "/",
      label: tNav("mobileStorefront"),
      icon: ExternalLink,
      active: false,
    },
    {
      key: "signout",
      label: options?.isSigningOut ? tNav("mobileLoggingOut") : tNav("mobileSignOut"),
      icon: LogOut,
      active: false,
      tone: "destructive",
      disabled: options?.isSigningOut,
      onClick: options?.onSignOut,
    },
  ];
}

export function AdminMobileDock() {
  const pathname = usePathname();
  const router = useRouter();
  const tNav = useTranslations("adminNav");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  const items = getAdminMobileDockItems(pathname, tNav, {
    onSignOut: () => void handleSignOut(),
    isSigningOut,
  });

  return <MobileFloatingDock ariaLabel={tNav("mobileNav")} items={items} scrollable />;
}
