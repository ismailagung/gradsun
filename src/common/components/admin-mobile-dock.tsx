"use client";

import { CalendarCheck, CalendarDays, FileText, LayoutDashboard, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { isAdminNavItemActive } from "@/common/components/nav-main";
import {
  type MobileDockItem,
  MobileFloatingDock,
} from "@/common/components/shared/mobile-floating-dock";
import { useSidebar } from "@/common/components/ui/sidebar";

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
      active: isAdminMobileMenuRoute(safePath),
      onClick: onMenuClick,
    },
  ];
}

export function AdminMobileDock() {
  const pathname = usePathname();
  const tNav = useTranslations("adminNav");
  const { toggleSidebar } = useSidebar();
  const items = getAdminMobileDockItems(pathname, tNav, toggleSidebar);

  return <MobileFloatingDock ariaLabel={tNav("mobileNav")} items={items} />;
}
