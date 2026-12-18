import { Video } from "@/types/video";

export const LIBRARY_STORAGE_KEYS = {
  history: "streamtube_history_v1",
  liked: "streamtube_liked_v1",
  saved: "streamtube_saved_v1",
  subscriptions: "streamtube_subscriptions_v1",
} as const;

export const MOCK_VIDEOS: Video[] = [
  {
    id: "1",
    title: "بناء منصة بث فيديو كاملة من الصفر باستخدام Next.js و FastAPI",
    description:
      "في هذا الدرس العملي سنبني معاً منصة بث فيديو متكاملة تدعم اللغة العربية (RTL) من الصفر:\n\n• إعداد الواجهة الأمامية باستخدام Next.js App Router و Tailwind CSS.\n• تصميم شريط تنقل ذكي وقائمة جانبية قابلة للطي.\n• تجهيز تخزين الملفات المحلي عبر RustFS و Docker Compose.\n• بث الفيديو بجودات متعددة عبر بروتوكول HLS و FFmpeg.\n\nشاركنا رأيك أو أسئلتك في التعليقات!",
    category: "برمجة وتقنية",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    views: 14200,
    createdAt: "منذ يومين",
    duration: "18:45",
    channel: {
      id: "c1",
      name: "أكاديمية البرمجة",
      avatarUrl:
        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
      subscribersCount: 5200,
    },
  },
  {
    id: "2",
    title: "كيف يعمل بروتوكول HLS وتقطيع الفيديو باستخدام FFmpeg؟",
    description:
      "شرح تفصيلي لبروتوكول HTTP Live Streaming وكيفية تحويل ملف MP4 إلى مقاطع .ts وملف .m3u8 مع دعم تعدد الجودات (Adaptive Bitrate).",
    category: "تصميم الأنظمة",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    views: 8900,
    createdAt: "منذ 5 أيام",
    duration: "24:10",
    channel: {
      id: "c2",
      name: "معمارية البرمجيات",
      avatarUrl:
        "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=100&q=80",
      subscribersCount: 12400,
    },
  },
  {
    id: "3",
    title: "شرح Docker و Docker Compose للمطورين خطوة بخطوة",
    description:
      "تعلم كيفية تشغيل PostgreSQL و Redis و RustFS داخل حاويات معزولة مع حفظ البيانات عبر Volumes.",
    category: "تطوير الويب",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1605745341112-85968b19335b?w=800&q=80",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    views: 31500,
    createdAt: "منذ أسبوع",
    duration: "32:05",
    channel: {
      id: "c3",
      name: "سحابة المطورين",
      avatarUrl:
        "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&q=80",
      subscribersCount: 28000,
    },
  },
  {
    id: "4",
    title: "بناء وكلاء الذكاء الاصطناعي وربطهم بتطبيقات الويب الحديثة",
    description:
      "تطبيقات عملية للذكاء الاصطناعي في المشاريع البرمجية الحديثة مع أمثلة واقعية.",
    category: "ذكاء اصطناعي",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    views: 45100,
    createdAt: "منذ أسبوعين",
    duration: "15:20",
    channel: {
      id: "c4",
      name: "مختبر AI",
      avatarUrl:
        "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&q=80",
      subscribersCount: 41000,
    },
  },
];

export function readStoredIds(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function writeStoredIds(key: string, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const uniqueIds = Array.from(new Set(ids));
    window.localStorage.setItem(key, JSON.stringify(uniqueIds));
  } catch {
    // تجاهل أخطاء التخزين المحلي (مثل وضع التصفح الخاص أو امتلاء المساحة)
  }
}