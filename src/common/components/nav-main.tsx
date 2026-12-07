"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type * as React from "react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/common/components/ui/sidebar";

export interface NavMainItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface AdminNavGroup {
  label: string;
  labelKey: string;
  items: NavMainItem[];
}

export function isAdminNavItemActive(pathname: string, itemUrl: string): boolean {
  if (itemUrl === "/admin" || itemUrl === "/admin/content") {
    return pathname === itemUrl;
  }
  return pathname === itemUrl || pathname.startsWith(`${itemUrl}/`);
}

export function NavMain({ items, groups }: { items?: NavMainItem[]; groups?: AdminNavGroup[] }) {
  const tNav = useTranslations("adminNav");
  const pathname = usePathname();

  const renderedGroups: AdminNavGroup[] = groups ?? [
    {
      label: tNav("sectionOperations"),
      labelKey: "sectionOperations",
      items: items ?? [],
    },
  ];

  return (
    <>
      {renderedGroups.map((group) => (
        <SidebarGroup key={group.labelKey}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarMenu className="gap-1.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = isAdminNavItemActive(pathname, item.url);

              return (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={item.title}
                    className={
                      isActive
                        ? "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 font-semibold border border-amber-500/30 shadow-2xs hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-200 data-active:bg-amber-500/15 data-active:text-amber-700 dark:data-active:text-amber-300"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    }
                  >
                    <Link href={item.url}>
                      <Icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  );
}
