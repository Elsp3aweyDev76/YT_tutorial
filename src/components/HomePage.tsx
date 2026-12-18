"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Flame,
  Play,
  Sparkles,
  Clock,
  Eye,
  Upload,
  RotateCcw,
  Radio,
  Trash2,
} from "lucide-react";
import {
  LIBRARY_STORAGE_KEYS,
  MOCK_VIDEOS,
  readStoredIds,
  writeStoredIds,
} from "@/data/videos";

const CATEGORIES = [
  { id: "الكل", label: "الكل", icon: Sparkles },
  { id: "برمجة وتقنية", label: "برمجة وتقنية", icon: Flame },
  { id: "تصميم الأنظمة", label: "تصميم الأنظمة", icon: Radio },
  { id: "ذكاء اصطناعي", label: "ذكاء اصطناعي", icon: Sparkles },
  { id: "تطوير الويب", label: "تطوير الويب", icon: Play },
  { id: "بودكاست", label: "بودكاست", icon: Clock },
];

const SORT_OPTIONS = [
  { id: "recommended", label: "مقترح لك" },
  { id: "trending", label: "الأكثر مشاهدة" },
  { id: "newest", label: "الأحدث" },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number]["id"];
type LibraryFilter =
  | "all"
  | "trending"
  | "subscriptions"
  | "history"
  | "liked"
  | "playlists";

const FILTER_TITLES: Record<Exclude<LibraryFilter, "all">, string> = {
  trending: "المحتوى الرائج",
  subscriptions: "الاشتراكات",
  history: "سجل المشاهدة",
  liked: "فيديوهات أعجبتني",
  playlists: "قوائم التشغيل والمحفوظات",
};

interface LibraryIds {
  history: string[];
  liked: string[];
  saved: string[];
  subscriptions: string[];
}

const EMPTY_LIBRARY_IDS: LibraryIds = {
  history: [],
  liked: [],
  saved: [],
  subscriptions: [],
};

function readLibraryIds(): LibraryIds {
  return {
    history: readStoredIds(LIBRARY_STORAGE_KEYS.history),
    liked: readStoredIds(LIBRARY_STORAGE_KEYS.liked),
    saved: readStoredIds(LIBRARY_STORAGE_KEYS.saved),
    subscriptions: readStoredIds(LIBRARY_STORAGE_KEYS.subscriptions),
  };
}

function formatViews(views: number) {
  if (views >= 1_000_000) {
    return `${(views / 1_000_000).toFixed(1)} مليون`;
  }
  if (views >= 1_000) {
    return `${(views / 1_000).toFixed(1)} ألف`;
  }
  return views.toString();
}

export default function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawFilter = searchParams.get("filter");
  const activeFilter: LibraryFilter =
    rawFilter === "trending" ||
    rawFilter === "subscriptions" ||
    rawFilter === "history" ||
    rawFilter === "liked" ||
    rawFilter === "playlists"
      ? rawFilter
      : "all";

  const searchQuery = (searchParams.get("q") ?? "").trim();

  const [selectedCategory, setSelectedCategory] = useState<string>("الكل");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [hoveredVideoId, setHoveredVideoId] = useState<string | null>(null);
  const [libraryIds, setLibraryIds] = useState<LibraryIds>(EMPTY_LIBRARY_IDS);

  useEffect(() => {
    const syncLibrary = () => setLibraryIds(readLibraryIds());
    syncLibrary();

    const handleStorage = (e: StorageEvent) => {
      if (
        !e.key ||
        Object.values(LIBRARY_STORAGE_KEYS).includes(e.key as never)
      ) {
        syncLibrary();
      }
    };

    window.addEventListener("focus", syncLibrary);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("focus", syncLibrary);
      window.removeEventListener("storage", handleStorage);
    };
  }, [activeFilter]);

  const featuredVideo = MOCK_VIDEOS[0];

  const displayedVideos = useMemo(() => {
    let list = [...MOCK_VIDEOS];

    if (activeFilter === "subscriptions") {
      const channelSet = new Set(libraryIds.subscriptions);
      list = list.filter((video) => channelSet.has(video.channel.id));
    } else if (activeFilter === "history") {
      const orderMap = new Map(
        libraryIds.history.map((id, index) => [id, index]),
      );
      list = list
        .filter((video) => orderMap.has(video.id))
        .sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
    } else if (activeFilter === "liked") {
      const likedSet = new Set(libraryIds.liked);
      list = list.filter((video) => likedSet.has(video.id));
    } else if (activeFilter === "playlists") {
      const savedSet = new Set(libraryIds.saved);
      list = list.filter((video) => savedSet.has(video.id));
    }

    if (selectedCategory !== "الكل") {
      list = list.filter((video) => video.category === selectedCategory);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (video) =>
          video.title.toLowerCase().includes(q) ||
          video.description.toLowerCase().includes(q) ||
          video.category.toLowerCase().includes(q) ||
          video.channel.name.toLowerCase().includes(q),
      );
    }

    if (activeFilter === "trending" || sortBy === "trending") {
      list.sort((a, b) => b.views - a.views);
    } else if (sortBy === "newest") {
      list.reverse();
    }

    return list;
  }, [activeFilter, libraryIds, searchQuery, selectedCategory, sortBy]);

  const sectionTitle = useMemo(() => {
    if (searchQuery) {
      return `نتائج البحث عن "${searchQuery}"`;
    }
    if (activeFilter !== "all") {
      return FILTER_TITLES[activeFilter];
    }
    return selectedCategory === "الكل" ? "أحدث الفيديوهات" : selectedCategory;
  }, [activeFilter, searchQuery, selectedCategory]);

  const handleResetFilters = () => {
    setSelectedCategory("الكل");
    setSortBy("recommended");
    router.push("/");
  };

  const handleClearHistory = () => {
    writeStoredIds(LIBRARY_STORAGE_KEYS.history, []);
    setLibraryIds(readLibraryIds());
  };

  const showFeaturedBanner =
    selectedCategory === "الكل" && activeFilter === "all" && !searchQuery;

  return (
    <div
      dir="rtl"
      className="flex w-full min-w-0 flex-col bg-zinc-950 text-white"
    >
      {/* شريط التصنيفات الذكي + الفرز */}
      <div className="sticky top-16 z-30 flex w-full flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            const isSelected = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all ${
                  isSelected
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{category.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-1 text-xs">
          {SORT_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setSortBy(option.id)}
              className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                sortBy === option.id
                  ? "bg-red-600 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full space-y-8 px-4 py-6 sm:px-6">
        {/* بطاقة فيديو مميزة ذكية في الأعلى */}
        {showFeaturedBanner && (
          <section className="relative overflow-hidden rounded-2xl border border-zinc-800/90 bg-linear-to-l from-zinc-900 via-zinc-900/90 to-zinc-950 p-5 sm:p-6">
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>مختارات المنصة اليوم</span>
                </div>

                <h1 className="text-xl font-bold leading-snug text-white sm:text-2xl">
                  {featuredVideo.title}
                </h1>

                <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
                  {featuredVideo.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-zinc-400">
                  <span className="font-medium text-zinc-200">
                    {featuredVideo.channel.name}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {formatViews(featuredVideo.views)} مشاهدة
                  </span>
                  <span>{featuredVideo.createdAt}</span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href={`/watch/${featuredVideo.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>مشاهدة الآن</span>
                  </Link>
                  <Link
                    href="/upload"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
                  >
                    <Upload className="h-4 w-4 text-red-400" />
                    <span>رفع فيديو جديد</span>
                  </Link>
                </div>
              </div>

              <Link
                href={`/watch/${featuredVideo.id}`}
                className="group relative aspect-video overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 lg:col-span-5"
              >
                <img
                  src={featuredVideo.thumbnailUrl}
                  alt={featuredVideo.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 rounded-md bg-black/85 px-2 py-1 text-xs font-semibold text-white">
                  {featuredVideo.duration}
                </span>
              </Link>
            </div>
          </section>
        )}

        {/* شبكة الفيديوهات */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-white sm:text-lg">
              {sectionTitle}
            </h2>

            <div className="flex items-center gap-3">
              {activeFilter === "history" && libraryIds.history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-red-500/40 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>مسح السجل</span>
                </button>
              )}

              {(activeFilter !== "all" || searchQuery) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>العودة للكل</span>
                </button>
              )}

              <span className="text-xs text-zinc-400">
                {displayedVideos.length} فيديو
              </span>
            </div>
          </div>

          {displayedVideos.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 py-16 text-center">
              <p className="text-sm font-medium text-zinc-300">
                {searchQuery
                  ? `لا توجد نتائج مطابقة لـ "${searchQuery}".`
                  : activeFilter !== "all"
                    ? `لا توجد فيديوهات في قسم "${FILTER_TITLES[activeFilter]}" حالياً.`
                    : `لا توجد فيديوهات في تصنيف "${selectedCategory}" حالياً.`}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة ضبط الفلاتر</span>
              </button>
            </div>
          ) : (
            <div className="grid w-full grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displayedVideos.map((video) => {
                const isHovered = hoveredVideoId === video.id;
                return (
                  <Link
                    key={video.id}
                    href={`/watch/${video.id}`}
                    onMouseEnter={() => setHoveredVideoId(video.id)}
                    onMouseLeave={() => setHoveredVideoId(null)}
                    className="group flex min-w-0 flex-col gap-3 text-right"
                  >
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900">
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        className={`h-full w-full object-cover transition-transform duration-300 ${
                          isHovered ? "scale-105 brightness-90" : ""
                        }`}
                      />

                      <span className="absolute top-2.5 right-2.5 rounded-md bg-zinc-950/80 px-2 py-0.5 text-[11px] font-medium text-zinc-200 backdrop-blur-xs">
                        {video.category}
                      </span>

                      <span className="absolute bottom-2 left-2 rounded-md bg-black/85 px-1.5 py-0.5 text-xs font-medium text-white">
                        {video.duration}
                      </span>

                      <div
                        className={`absolute inset-0 flex items-center justify-center bg-black/25 transition-opacity ${
                          isHovered ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600/95 text-white shadow-lg">
                          <Play className="h-5 w-5 fill-current" />
                        </span>
                      </div>
                    </div>

                    <div className="flex min-w-0 items-start gap-3">
                      <img
                        src={video.channel.avatarUrl}
                        alt={video.channel.name}
                        className="h-9 w-9 shrink-0 rounded-full border border-zinc-700 bg-zinc-800 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-white transition-colors group-hover:text-red-400">
                          {video.title}
                        </h3>
                        <p className="mt-1 truncate text-xs text-zinc-400 transition-colors group-hover:text-zinc-200">
                          {video.channel.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-zinc-500">
                          {formatViews(video.views)} مشاهدة • {video.createdAt}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
