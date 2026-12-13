"use client";

import { KeyRound, LogOut } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { AdminMobileDock } from "@/common/components/admin-mobile-dock";
import { AppSidebar } from "@/common/components/app-sidebar";
import { getUserInitials } from "@/common/components/nav-user";
import { Avatar, AvatarFallback } from "@/common/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/common/components/ui/breadcrumb";
import { Button } from "@/common/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/common/components/ui/dropdown-menu";
import { Separator } from "@/common/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/common/components/ui/sidebar";
import { TooltipProvider } from "@/common/components/ui/tooltip";
import { authClient } from "@/infrastructure/auth/auth-client";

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
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const initials = getUserInitials(currentUser.name);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  const getPageTitle = () => {
    if (pathname === "/admin") return tNav("dashboard");
    if (pathname.startsWith("/admin/bookings")) return tNav("bookings");
    if (pathname.startsWith("/admin/calendar")) return tNav("calendar");
    if (pathname.startsWith("/admin/packages")) return tNav("packages");
    if (pathname.startsWith("/admin/settings")) return tNav("generalSettings");
    if (pathname.startsWith("/admin/password")) return tNav("changePassword");
    if (pathname.startsWith("/admin/galleries")) return tNav("galleries");
    if (pathname.startsWith("/admin/customers")) return tNav("customers");
    if (pathname.startsWith("/admin/finance")) return tNav("finance");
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
        <SidebarInset className="min-w-0 overflow-x-clip">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/80 px-4 backdrop-blur-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <SidebarTrigger className="hidden md:inline-flex -ml-1 shrink-0" />
              <Separator orientation="vertical" className="hidden md:block mr-2 h-4 shrink-0" />
              <Link href="/admin" className="md:hidden shrink-0">
                <Image
                  src="/gradsun-no-bg.png"
                  alt={tBrand("brand")}
                  width={40}
                  height={40}
                  className="size-10 object-contain"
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

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={currentUser.name}
                  className="md:hidden h-auto flex items-center gap-2 rounded-full border border-border bg-background/80 py-1 pl-1 pr-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-accent"
                >
                  <Avatar className="size-7 rounded-full">
                    <AvatarFallback className="rounded-full bg-primary/10 text-primary font-semibold text-[11px]">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="max-w-[110px] truncate">{currentUser.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={6} className="w-56 rounded-lg">
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-2 py-1.5 text-left text-sm">
                    <Avatar className="size-8 rounded-lg">
                      <AvatarFallback className="rounded-lg bg-primary/10 text-primary font-semibold text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-medium">{currentUser.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {currentUser.email}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin/password" className="flex items-center gap-2 cursor-pointer">
                    <KeyRound className="size-4 text-muted-foreground" />
                    <span>{tNav("changePassword")}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  disabled={isSigningOut}
                  className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" />
                  <span>{isSigningOut ? tNav("signingOut") : tNav("signOut")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

          <main className="flex-1 min-w-0 p-4 pb-24 md:pb-4 lg:p-8">{children}</main>
          <AdminMobileDock />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
