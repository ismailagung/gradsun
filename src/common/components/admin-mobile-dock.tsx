"use client";

import {
  CalendarCheck,
  CalendarDays,
  FileText,
  Images,
  Layers,
  LayoutDashboard,
  MessageSquareQuote,
  Settings,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { isAdminNavItemActive } from "@/common/components/nav-main";
import {
  type MobileDockItem,
  MobileFloatingDock,
} from "@/common/components/shared/mobile-floating-dock";

export function getAdminMobileDockItems(
  pathname: string | null | undefined,
  tNav: (key: string) => string,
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
      key: "finance",
      href: "/admin/finance",
      label: tNav("mobileFinance"),
      icon: Wallet,
      active: isAdminNavItemActive(safePath, "/admin/finance"),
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
      dividerBefore: true,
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
  ];
}

export function AdminMobileDock() {
  const pathname = usePathname();
  const tNav = useTranslations("adminNav");
  const items = getAdminMobileDockItems(pathname, tNav);

  return <MobileFloatingDock ariaLabel={tNav("mobileNav")} items={items} scrollable />;
}
