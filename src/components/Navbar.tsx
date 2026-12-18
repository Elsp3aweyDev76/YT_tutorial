"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser, UserButton } from "@clerk/nextjs";
import {
  Search,
  Upload,
  Video as VideoIcon,
  Bell,
  Menu,
  User,
  X,
  History,
  TrendingUp,
  Sparkles,
  LogIn,
  Tv,
  ArrowRight,
} from "lucide-react";

interface NavbarProps {
  onToggleSidebar?: () => void;
  onSearch?: (query: string) => void;
}

const TRENDING_SEARCHES = [
  "بناء منصة بث فيديو Next.js",
  "شرح Docker و FFmpeg",
  "وكلاء الذكاء الاصطناعي",
  "معمارية الأنظمة الموزعة",
];

export default function Navbar({ onToggleSidebar, onSearch }: NavbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const { isSignedIn, isLoaded, user } = useUser();

  const [draftQuery, setDraftQuery] = useState("");
  const [isEditingSearch, setIsEditingSearch] = useState(false);
  const searchQuery = isEditingSearch ? draftQuery : urlQuery;

  const [recentSearches, setRecentSearches] = useState<string[]>([
    "HLS streaming",
    "PostgreSQL و Redis",
  ]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY < 64) {
        setIsVisible(true);
      } else if (currentY > lastScrollY.current + 8 && !isSearchFocused) {
        setIsVisible(false);
        setShowNotifications(false);
        setShowProfileMenu(false);
      } else if (currentY < lastScrollY.current - 8) {
        setIsVisible(true);
      }
      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isSearchFocused]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingInInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (
        (e.key === "/" && !isTypingInInput) ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchFocused(true);
      } else if (e.key === "Escape") {
        setIsEditingSearch(false);
        setIsSearchFocused(false);
        setShowNotifications(false);
        setShowProfileMenu(false);
        setMobileSearchOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(target)
      ) {
        setIsEditingSearch(false);
        setIsSearchFocused(false);
      }
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setShowNotifications(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const executeSearch = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    setIsEditingSearch(false);
    setIsSearchFocused(false);
    setMobileSearchOpen(false);

    if (trimmed) {
      setRecentSearches((prev) =>
        [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, 5),
      );
    }

    if (onSearch) {
      onSearch(trimmed);
    } else if (trimmed) {
      router.push(`/?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  const handleClearSearch = () => {
    setDraftQuery("");
    setIsEditingSearch(false);
    if (onSearch) {
      onSearch("");
    } else if (urlQuery) {
      router.push("/");
    }
    searchInputRef.current?.focus();
  };

  const suggestions = searchQuery.trim()
    ? [...recentSearches, ...TRENDING_SEARCHES].filter((item) =>
        item.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : [];

  const displayName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress ||
    "حساب المطور";

  return (
    <header
      dir="rtl"
      className={`sticky top-0 z-50 h-16 w-full border-b border-zinc-800/80 bg-zinc-950/90 px-4 backdrop-blur-md transition-transform duration-300 ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      {mobileSearchOpen ? (
        <div className="flex h-full items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsEditingSearch(false);
              setMobileSearchOpen(false);
            }}
            aria-label="رجوع"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            <ArrowRight className="h-5 w-5" />
          </button>

          <form onSubmit={handleSubmit} className="flex flex-1 items-center">
            <input
              ref={searchInputRef}
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                setDraftQuery(e.target.value);
                setIsEditingSearch(true);
              }}
              placeholder="ابحث في StreamTube..."
              className="h-10 w-full rounded-r-full border border-zinc-700 bg-zinc-900 px-4 text-sm text-white placeholder-zinc-400 focus:border-red-500 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="تنفيذ البحث"
              className="flex h-10 items-center justify-center rounded-l-full border border-r-0 border-zinc-700 bg-zinc-800 px-4 text-zinc-200 hover:bg-zinc-700"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex h-full items-center justify-between gap-4">
          {/* اليمين: القائمة الجانبية + الشعار */}
          <div className="flex shrink-0 items-center gap-2">
            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="تبديل القائمة الجانبية"
                className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            <Link
              href="/"
              className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-lg font-bold tracking-tight text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-linear-to-br from-red-500 to-red-700 shadow-md shadow-red-950/50 transition-transform group-hover:scale-105">
                <VideoIcon className="h-4 w-4 text-white" />
              </span>
              <span className="hidden sm:inline">
                Stream<span className="text-red-500">Tube</span>
              </span>
            </Link>
          </div>

          {/* الوسط: شريط البحث الذكي */}
          <div
            ref={searchContainerRef}
            className="relative hidden max-w-xl flex-1 md:block"
          >
            <form onSubmit={handleSubmit} className="flex w-full items-center">
              <div className="relative flex flex-1 items-center">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onChange={(e) => {
                    setDraftQuery(e.target.value);
                    setIsEditingSearch(true);
                    setIsSearchFocused(true);
                  }}
                  placeholder="ابحث عن فيديوهات أو قنوات..."
                  className="h-10 w-full rounded-r-full border border-zinc-800 bg-zinc-900/90 pr-4 pl-16 text-sm text-white placeholder-zinc-400 transition-colors focus:border-red-500/80 focus:bg-zinc-900 focus:outline-none"
                />

                {searchQuery ? (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="مسح نص البحث"
                    className="absolute left-2.5 flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <kbd
                    title="اضغط / للبحث السريع"
                    className="pointer-events-none absolute left-3 hidden rounded border border-zinc-700/80 bg-zinc-800/80 px-1.5 py-0.5 text-[11px] font-medium text-zinc-400 lg:inline-block"
                  >
                    /
                  </kbd>
                )}
              </div>

              <button
                type="submit"
                aria-label="بحث"
                className="flex h-10 items-center justify-center rounded-l-full border border-r-0 border-zinc-800 bg-zinc-800/90 px-5 text-zinc-200 transition-colors hover:bg-zinc-700 hover:text-white"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {isSearchFocused && (
              <div className="absolute top-12 right-0 left-0 z-50 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/95 p-2 shadow-2xl backdrop-blur-md">
                {searchQuery.trim() ? (
                  <div>
                    <div className="px-3 py-1.5 text-xs font-medium text-zinc-400">
                      اقتراحات مطابقة
                    </div>
                    {suggestions.length > 0 ? (
                      suggestions.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setDraftQuery(item);
                            setIsEditingSearch(false);
                            executeSearch(item);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-right text-sm text-zinc-200 transition-colors hover:bg-zinc-800"
                        >
                          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
                          <span className="truncate">{item}</span>
                        </button>
                      ))
                    ) : (
                      <button
                        type="button"
                        onClick={() => executeSearch(searchQuery)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right text-sm text-zinc-300 hover:bg-zinc-800"
                      >
                        <Sparkles className="h-4 w-4 text-red-400" />
                        <span>بحث عن &ldquo;{searchQuery.trim()}&rdquo;</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between px-3 py-1 text-xs font-medium text-zinc-400">
                          <span>عمليات البحث الأخيرة</span>
                          <button
                            type="button"
                            onClick={() => setRecentSearches([])}
                            className="text-[11px] text-zinc-400 hover:text-red-400"
                          >
                            مسح الكل
                          </button>
                        </div>
                        {recentSearches.map((item) => (
                          <div
                            key={item}
                            className="flex items-center justify-between rounded-xl px-3 py-1.5 hover:bg-zinc-800"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setDraftQuery(item);
                                setIsEditingSearch(false);
                                executeSearch(item);
                              }}
                              className="flex flex-1 items-center gap-3 text-right text-sm text-zinc-200"
                            >
                              <History className="h-4 w-4 shrink-0 text-zinc-400" />
                              <span className="truncate">{item}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRecentSearches((prev) =>
                                  prev.filter((x) => x !== item),
                                )
                              }
                              aria-label="حذف من السجل"
                              className="rounded p-1 text-zinc-500 hover:text-zinc-200"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div>
                      <div className="px-3 py-1 text-xs font-medium text-zinc-400">
                        الأكثر بحثاً الآن
                      </div>
                      {TRENDING_SEARCHES.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setDraftQuery(item);
                            setIsEditingSearch(false);
                            executeSearch(item);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-right text-sm text-zinc-200 transition-colors hover:bg-zinc-800"
                        >
                          <TrendingUp className="h-4 w-4 shrink-0 text-red-400" />
                          <span className="truncate">{item}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* اليسار: أدوات الرفع والإشعارات ومصادقة Clerk */}
          <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="بحث"
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white md:hidden"
            >
              <Search className="h-5 w-5" />
            </button>

            <Link
              href="/upload"
              className="flex items-center gap-2 rounded-full border border-zinc-700/80 bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:border-red-500/50 hover:bg-zinc-800"
            >
              <Upload className="h-4 w-4 text-red-500" />
              <span className="hidden sm:inline">رفع فيديو</span>
            </Link>

            {/* الإشعارات */}
            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications((prev) => !prev);
                  setShowProfileMenu(false);
                }}
                aria-label="الإشعارات"
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-zinc-950" />
              </button>

              {showNotifications && (
                <div className="absolute top-12 left-0 z-50 w-80 rounded-2xl border border-zinc-800 bg-zinc-900 p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-zinc-800 pb-2">
                    <span className="text-sm font-semibold text-white">
                      الإشعارات
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-xs text-zinc-400 hover:text-white"
                    >
                      إغلاق
                    </button>
                  </div>
                  <div className="space-y-2 py-1">
                    <div className="rounded-xl bg-zinc-800/50 p-2.5 text-xs text-zinc-300">
                      مرحباً بك في{" "}
                      <span className="font-semibold text-white">
                        StreamTube
                      </span>{" "}
                      — جاهز لرفع أول فيديو وتجربة بث HLS.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* حالة المصادقة عبر Clerk */}
            {!isLoaded ? (
              <div className="h-9 w-9 animate-pulse rounded-full bg-zinc-800" />
            ) : isSignedIn ? (
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "h-9 w-9 border border-zinc-700",
                  },
                }}
              />
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/sign-in"
                  className="flex h-9 items-center gap-1.5 rounded-full border border-red-500/40 bg-red-600/15 px-3.5 text-xs font-medium text-red-200 transition-colors hover:bg-red-600/25 hover:text-white"
                >
                  <LogIn className="h-4 w-4 text-red-400" />
                  <span>دخول</span>
                </Link>

                <div ref={profileMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu((prev) => !prev);
                      setShowNotifications(false);
                    }}
                    aria-label="حساب المستخدم"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-zinc-700"
                  >
                    <User className="h-4 w-4" />
                  </button>

                  {showProfileMenu && (
                    <div className="absolute top-12 left-0 z-50 w-60 rounded-2xl border border-zinc-800 bg-zinc-900 p-2 shadow-2xl">
                      <div className="border-b border-zinc-800 px-3 py-2.5">
                        <p className="truncate text-sm font-semibold text-white">
                          {displayName}
                        </p>
                        <p className="text-xs text-zinc-400">
                          غير مسجل الدخول حالياً
                        </p>
                      </div>

                      <div className="mt-1 space-y-1">
                        <Link
                          href="/upload"
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
                        >
                          <Tv className="h-4 w-4 text-zinc-400" />
                          <span>استوديو القنوات والرفع</span>
                        </Link>

                        <Link
                          href="/sign-in"
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-emerald-400 hover:bg-zinc-800"
                        >
                          <LogIn className="h-4 w-4" />
                          <span>تسجيل الدخول</span>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
