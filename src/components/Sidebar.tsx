"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
} from "@/components/ui/sidebar";

const MAIN_ITEMS = [
  { label: "الرئيسية", href: "/", icon: Home },
  { label: "المحتوى الرائج", href: "/?filter=trending", icon: Flame },
  { label: "الاشتراكات", href: "/?filter=subscriptions", icon: PlaySquare },
];

const LIBRARY_ITEMS = [
  { label: "السجل", href: "/?filter=history", icon: Clock },
  { label: "فيديوهات أعجبتني", href: "/?filter=liked", icon: ThumbsUp },
  { label: "قوائم التشغيل", href: "/?filter=playlists", icon: FolderHeart },
  { label: "رفع فيديو", href: "/upload", icon: Upload },
];

export default function Sidebar() {
  const pathname = usePathname();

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
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      render={<Link href={item.href} />}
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
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      render={<Link href={item.href} />}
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
