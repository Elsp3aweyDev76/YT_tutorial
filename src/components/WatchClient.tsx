"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Hls from "hls.js";
import {
  ThumbsUp,
  ThumbsDown,
  Share2,
  Bookmark,
  Check,
  Send,
  Eye,
  Clock,
  ChevronDown,
  ChevronUp,
  Play,
} from "lucide-react";
import { Video } from "@/types/video";

const MOCK_VIDEOS: Video[] = [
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

interface CommentItem {
  id: string;
  author: string;
  avatarUrl: string;
  content: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
}

const INITIAL_COMMENTS: CommentItem[] = [
  {
    id: "cm-1",
    author: "أحمد علي",
    avatarUrl:
      "https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&q=80",
    content: "شرح رائع ومرتب جداً، خصوصاً جزء تقسيم البث باستخدام FFmpeg!",
    createdAt: "منذ 3 ساعات",
    likes: 18,
  },
  {
    id: "cm-2",
    author: "سارة محمد",
    avatarUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80",
    content:
      "هل سيتم شرح ربط قاعدة بيانات PostgreSQL مع صفحة الرفع في الفيديو القادم؟",
    createdAt: "منذ يوم",
    likes: 7,
  },
];

function formatCount(num: number) {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)} مليون`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)} ألف`;
  return num.toString();
}

interface WatchClientProps {
  videoId: string;
}

export default function WatchClient({ videoId }: WatchClientProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const currentVideo = useMemo(
    () => MOCK_VIDEOS.find((v) => v.id === videoId) ?? MOCK_VIDEOS[0],
    [videoId],
  );

  const suggestedVideos = useMemo(
    () => MOCK_VIDEOS.filter((v) => v.id !== currentVideo.id),
    [currentVideo.id],
  );

  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  const [comments, setComments] = useState<CommentItem[]>(INITIAL_COMMENTS);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const url = currentVideo.streamUrl;
    const isHls = url.includes(".m3u8");
    let hlsInstance: Hls | null = null;

    if (isHls && Hls.isSupported()) {
      hlsInstance = new Hls({ enableWorker: true });
      hlsInstance.loadSource(url);
      hlsInstance.attachMedia(videoEl);
    } else {
      videoEl.src = url;
    }

    return () => {
      hlsInstance?.destroy();
    };
  }, [currentVideo.id, currentVideo.streamUrl]);

  const likeCount = 1240 + (liked ? 1 : 0);

  const handleToggleLike = () => {
    setLiked((prev) => !prev);
    if (disliked) setDisliked(false);
  };

  const handleToggleDislike = () => {
    setDisliked((prev) => !prev);
    if (liked) setLiked(false);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // تجاهل في حال عدم توفر صلاحية الحافظة
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newComment.trim();
    if (!trimmed) return;

    const item: CommentItem = {
      id: `cm-${Date.now()}`,
      author: "أنت",
      avatarUrl:
        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80",
      content: trimmed,
      createdAt: "الآن",
      likes: 0,
      likedByMe: false,
    };

    setComments((prev) => [item, ...prev]);
    setNewComment("");
  };

  const handleLikeComment = (id: string) => {
    setComments((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextLiked = !c.likedByMe;
        return {
          ...c,
          likedByMe: nextLiked,
          likes: c.likes + (nextLiked ? 1 : -1),
        };
      }),
    );
  };

  return (
    <div
      dir="rtl"
      className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-6 px-4 py-6 text-white sm:px-6 lg:grid-cols-12"
    >
      {/* العمود الرئيسي: المشغل + التفاصيل + التعليقات */}
      <div className="min-w-0 space-y-4 lg:col-span-8">
        {/* مشغل الفيديو */}
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-2xl">
          <video
            ref={videoRef}
            key={currentVideo.id}
            poster={currentVideo.thumbnailUrl}
            controls
            playsInline
            className="h-full w-full object-contain"
          />
        </div>

        {/* عنوان الفيديو */}
        <div className="space-y-3">
          <h1 className="text-lg font-bold leading-snug text-white sm:text-xl">
            {currentVideo.title}
          </h1>

          {/* شريط القناة والإجراءات */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={currentVideo.channel.avatarUrl}
                alt={currentVideo.channel.name}
                className="h-10 w-10 rounded-full border border-zinc-700 object-cover"
              />
              <div>
                <p className="text-sm font-semibold text-white">
                  {currentVideo.channel.name}
                </p>
                <p className="text-xs text-zinc-400">
                  {formatCount(
                    currentVideo.channel.subscribersCount +
                      (subscribed ? 1 : 0),
                  )}{" "}
                  مشترك
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSubscribed((prev) => !prev)}
                className={`mr-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  subscribed
                    ? "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                    : "bg-white text-zinc-950 hover:bg-zinc-200"
                }`}
              >
                {subscribed ? "مشترك" : "اشتراك"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center overflow-hidden rounded-full border border-zinc-800 bg-zinc-900">
                <button
                  type="button"
                  onClick={handleToggleLike}
                  className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition-colors hover:bg-zinc-800 ${
                    liked ? "text-red-400" : "text-zinc-200"
                  }`}
                >
                  <ThumbsUp
                    className={`h-4 w-4 ${liked ? "fill-current" : ""}`}
                  />
                  <span>{formatCount(likeCount)}</span>
                </button>
                <div className="h-5 w-px bg-zinc-800" />
                <button
                  type="button"
                  onClick={handleToggleDislike}
                  aria-label="لم يعجبني"
                  className={`px-3 py-2 text-xs transition-colors hover:bg-zinc-800 ${
                    disliked ? "text-red-400" : "text-zinc-300"
                  }`}
                >
                  <ThumbsDown
                    className={`h-4 w-4 ${disliked ? "fill-current" : ""}`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-400">تم نسخ الرابط</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    <span>مشاركة</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSaved((prev) => !prev)}
                className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                  saved
                    ? "border-red-500/40 bg-red-600/15 text-red-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${saved ? "fill-current" : ""}`}
                />
                <span>{saved ? "محفوظ" : "حفظ"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* صندوق الوصف */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-4 text-sm">
          <div className="mb-2 flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-300">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-zinc-400" />
              {formatCount(currentVideo.views)} مشاهدة
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              {currentVideo.createdAt}
            </span>
            <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
              {currentVideo.category}
            </span>
          </div>

          <p
            className={`whitespace-pre-line text-sm leading-relaxed text-zinc-200 ${
              descriptionExpanded ? "" : "line-clamp-3"
            }`}
          >
            {currentVideo.description}
          </p>

          <button
            type="button"
            onClick={() => setDescriptionExpanded((prev) => !prev)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-white"
          >
            {descriptionExpanded ? (
              <>
                <ChevronUp className="h-4 w-4" />
                <span>عرض أقل</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                <span>عرض المزيد</span>
              </>
            )}
          </button>
        </div>

        {/* قسم التعليقات */}
        <section className="space-y-4 pt-2">
          <h2 className="text-base font-bold text-white">
            التعليقات ({comments.length})
          </h2>

          <form onSubmit={handleAddComment} className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-200">
              أ
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="أضف تعليقاً..."
                className="w-full border-b border-zinc-800 bg-transparent py-2 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
              />
              {newComment.trim() && (
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setNewComment("")}
                    className="rounded-full px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>تعليق</span>
                  </button>
                </div>
              )}
            </div>
          </form>

          <div className="space-y-4 pt-2">
            {comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-3">
                <img
                  src={comment.avatarUrl}
                  alt={comment.author}
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white">
                      {comment.author}
                    </span>
                    <span className="text-zinc-500">{comment.createdAt}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-zinc-200">
                    {comment.content}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleLikeComment(comment.id)}
                    className={`inline-flex items-center gap-1 text-xs transition-colors ${
                      comment.likedByMe
                        ? "text-red-400"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <ThumbsUp
                      className={`h-3.5 w-3.5 ${
                        comment.likedByMe ? "fill-current" : ""
                      }`}
                    />
                    <span>{comment.likes}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* العمود الجانبي: الفيديوهات المقترحة */}
      <aside className="space-y-3 lg:col-span-4">
        <h2 className="text-sm font-bold text-zinc-200">فيديوهات مقترحة</h2>

        <div className="space-y-3">
          {suggestedVideos.map((video) => (
            <Link
              key={video.id}
              href={`/watch/${video.id}`}
              className="group flex gap-3 rounded-xl p-1.5 transition-colors hover:bg-zinc-900/80"
            >
              <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute bottom-1.5 left-1.5 rounded bg-black/85 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {video.duration}
                </span>
                <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
                  <Play className="h-5 w-5 fill-white text-white" />
                </div>
              </div>

              <div className="min-w-0 flex-1 py-0.5">
                <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-white group-hover:text-red-400 sm:text-sm">
                  {video.title}
                </h3>
                <p className="mt-1 truncate text-xs text-zinc-400">
                  {video.channel.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                  {formatCount(video.views)} مشاهدة • {video.createdAt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </aside>
    </div>
  );
}
