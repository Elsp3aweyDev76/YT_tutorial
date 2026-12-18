"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Home,
  Flame,
  PlaySquare,
  Clock,
  ThumbsUp,
  FolderHeart,
  Upload,
} from "lucide-react";
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";

type NavItem = {
  label: string;
  href: string;
  icon: typeof Home;
  match: (pathname: string, filter: string | null) => boolean;
};

const MAIN_ITEMS: NavItem[] = [
  {
    label: "الرئيسية",
    href: "/",
    icon: Home,
    match: (pathname, filter) => pathname === "/" && !filter,
  },
  {
    label: "المحتوى الرائج",
    href: "/?filter=trending",
    icon: Flame,
    match: (pathname, filter) => pathname === "/" && filter === "trending",
  },
  {
    label: "الاشتراكات",
    href: "/?filter=subscriptions",
    icon: PlaySquare,
    match: (pathname, filter) => pathname === "/" && filter === "subscriptions",
  },
];

const LIBRARY_ITEMS: NavItem[] = [
  {
    label: "السجل",
    href: "/?filter=history",
    icon: Clock,
    match: (pathname, filter) => pathname === "/" && filter === "history",
  },
  {
    label: "فيديوهات أعجبتني",
    href: "/?filter=liked",
    icon: ThumbsUp,
    match: (pathname, filter) => pathname === "/" && filter === "liked",
  },
  {
    label: "قوائم التشغيل",
    href: "/?filter=playlists",
    icon: FolderHeart,
    match: (pathname, filter) =>
      pathname === "/" && (filter === "playlists" || filter === "saved"),
  },
  {
    label: "رفع فيديو",
    href: "/upload",
    icon: Upload,
    match: (pathname) =>
      pathname === "/upload" || pathname.startsWith("/upload/"),
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentFilter = searchParams.get("filter");
  const { isMobile, setOpenMobile } = useSidebar();

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <ShadcnSidebar
      side="right"
      dir="rtl"
      className="border-l border-zinc-800 bg-zinc-950 text-white"
    >
      <SidebarContent className="bg-zinc-950 pt-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {MAIN_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.match(pathname, currentFilter);
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      render={
                        <Link href={item.href} onClick={handleLinkClick} />
                      }
                      className="h-10 rounded-xl px-3 text-right text-zinc-200 hover:bg-zinc-800/80 hover:text-white data-active:bg-zinc-800 data-active:text-white"
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="my-2 bg-zinc-800" />

        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-xs font-semibold text-zinc-400">
            مكتبتك
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="mt-1 gap-1">
              {LIBRARY_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.match(pathname, currentFilter);
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      render={
                        <Link href={item.href} onClick={handleLinkClick} />
                      }
                      className="h-10 rounded-xl px-3 text-right text-zinc-200 hover:bg-zinc-800/80 hover:text-white data-active:bg-zinc-800 data-active:text-white"
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </ShadcnSidebar>
  );
}
