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
import { useTranslations } from "next-intl";
import type * as React from "react";
import { type AdminNavGroup, NavMain } from "@/common/components/nav-main";
import { NavUser } from "@/common/components/nav-user";
import { TeamSwitcher } from "@/common/components/team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/common/components/ui/sidebar";

export function getAdminNavGroups(tNav: (key: string) => string): AdminNavGroup[] {
  return [
    {
      label: tNav("sectionOperations"),
      labelKey: "sectionOperations",
      items: [
        { title: tNav("dashboard"), url: "/admin", icon: LayoutDashboard },
        { title: tNav("bookings"), url: "/admin/bookings", icon: CalendarCheck },
        { title: tNav("calendar"), url: "/admin/calendar", icon: CalendarDays },
        { title: tNav("packages"), url: "/admin/packages", icon: Layers },
        { title: tNav("customers"), url: "/admin/customers", icon: Users },
        { title: tNav("finance"), url: "/admin/finance", icon: Wallet },
        { title: tNav("generalSettings"), url: "/admin/settings", icon: Settings },
      ],
    },
    {
      label: tNav("sectionContent"),
      labelKey: "sectionContent",
      items: [
        { title: tNav("contentHome"), url: "/admin/content", icon: FileText },
        { title: tNav("contentGallery"), url: "/admin/content/gallery", icon: Images },
        { title: tNav("contentPackages"), url: "/admin/content/packages", icon: Sparkles },
        {
          title: tNav("contentTestimonials"),
          url: "/admin/content/testimonials",
          icon: MessageSquareQuote,
        },
      ],
    },
  ];
}

export interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  currentUser?: {
    name: string;
    email: string;
  };
}

export function AppSidebar({ currentUser, ...props }: AppSidebarProps) {
  const tNav = useTranslations("adminNav");
  const navGroups = getAdminNavGroups(tNav);

  const user = currentUser ?? {
    name: tNav("staffName"),
    email: tNav("staffEmail"),
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={navGroups} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
