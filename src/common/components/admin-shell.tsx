"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type * as React from "react";
import { AdminMobileDock } from "@/common/components/admin-mobile-dock";
import { AppSidebar } from "@/common/components/app-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/common/components/ui/breadcrumb";
import { Separator } from "@/common/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/common/components/ui/sidebar";
import { TooltipProvider } from "@/common/components/ui/tooltip";

export interface AdminShellUser {
  name: string;
  email: string;
}

export function AdminShell({
  children,
  currentUser,
}: {
  children: React.ReactNode;
  currentUser: AdminShellUser;
}) {
  const tNav = useTranslations("adminNav");
  const tBrand = useTranslations("nav");
  const pathname = usePathname();

  const getPageTitle = () => {
    if (pathname === "/admin") return tNav("dashboard");
    if (pathname.startsWith("/admin/bookings")) return tNav("bookings");
    if (pathname.startsWith("/admin/calendar")) return tNav("calendar");
    if (pathname.startsWith("/admin/packages")) return tNav("packages");
    if (pathname.startsWith("/admin/settings")) return tNav("generalSettings");
    if (pathname.startsWith("/admin/password")) return tNav("changePassword");
    if (pathname.startsWith("/admin/galleries")) return tNav("galleries");
    if (pathname.startsWith("/admin/customers")) return tNav("customers");
    if (pathname === "/admin/content" || pathname.startsWith("/admin/content/home"))
      return tNav("contentHome");
    if (pathname.startsWith("/admin/content/gallery")) return tNav("contentGallery");
    if (pathname.startsWith("/admin/content/packages")) return tNav("contentPackages");
    if (pathname.startsWith("/admin/content/testimonials")) return tNav("contentTestimonials");
    if (pathname.startsWith("/admin/content/track-order")) return tNav("contentTrackOrder");
    return tNav("dashboard");
  };

  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar currentUser={currentUser} />
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/80 px-4 backdrop-blur-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <SidebarTrigger className="hidden md:inline-flex -ml-1 shrink-0" />
              <Separator orientation="vertical" className="hidden md:block mr-2 h-4 shrink-0" />
              <Link href="/admin" className="md:hidden shrink-0">
                <Image
                  src="/gradsun-no-bg.png"
                  alt={tBrand("brand")}
                  width={28}
                  height={28}
                  className="size-7 object-contain"
                />
              </Link>
              <Breadcrumb className="min-w-0">
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden sm:block">
                    <BreadcrumbLink href="/admin">{tNav("title")}</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden sm:block" />
                  <BreadcrumbItem className="min-w-0">
                    <BreadcrumbPage className="truncate font-serif md:font-sans">
                      {getPageTitle()}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </header>

          <main className="flex-1 min-w-0 p-4 pb-24 md:pb-4 lg:p-8">{children}</main>
          <AdminMobileDock currentUser={currentUser} />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
