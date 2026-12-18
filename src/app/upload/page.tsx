"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  Upload,
  Film,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  Sparkles,
  FlaskConical,
} from "lucide-react";

const CATEGORIES = [
  "برمجة وتقنية",
  "تصميم الأنظمة",
  "ذكاء اصطناعي",
  "تطوير الويب",
  "ألعاب فيديو",
  "بودكاست",
];

const MAX_VIDEO_BYTES = 500 * 1024 * 1024; // 500 MB
const MAX_THUMB_BYTES = 10 * 1024 * 1024; // 10 MB

type UploadStatus = "idle" | "uploading" | "success" | "error";

function formatFileSize(bytes: number) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function UploadPage() {
  const router = useRouter();
  const { getToken, isSignedIn, isLoaded } = useAuth();

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [detectedDuration, setDetectedDuration] = useState<string>("00:00");

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(
    null,
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [visibility, setVisibility] = useState<"public" | "unlisted">("public");

  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdVideoId, setCreatedVideoId] = useState<string | null>(null);
  const [isLocalFallback, setIsLocalFallback] = useState(false);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const simulatedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isUnmountedRef = useRef(false);

  const clearSimulatedTimer = () => {
    if (simulatedTimerRef.current !== null) {
      clearInterval(simulatedTimerRef.current);
      simulatedTimerRef.current = null;
    }
  };

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      clearSimulatedTimer();
      xhrRef.current?.abort();
      xhrRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  useEffect(() => {
    return () => {
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    };
  }, [thumbnailPreviewUrl]);

  const handleSelectVideo = (file: File | undefined) => {
    if (!file) return;
    setErrorMessage(null);
    setIsLocalFallback(false);

    if (!file.type.startsWith("video/")) {
      setErrorMessage("يرجى اختيار ملف فيديو صالح (مثل MP4 أو WebM أو MOV).");
      return;
    }

    if (file.size > MAX_VIDEO_BYTES) {
      setErrorMessage("حجم الفيديو أكبر من الحد المسموح (500 MB).");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoPreviewUrl(objectUrl);
    setStatus("idle");
    setProgress(0);

    if (!title.trim()) {
      const cleanName = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[_-]+/g, " ");
      setTitle(cleanName);
    }
  };

  const handleSelectThumbnail = (file: File | undefined) => {
    if (!file) return;
    setErrorMessage(null);

    if (!file.type.startsWith("image/")) {
      setErrorMessage("يرجى اختيار صورة مصغرة صالحة (PNG أو JPG أو WebP).");
      return;
    }

    if (file.size > MAX_THUMB_BYTES) {
      setErrorMessage("حجم الصورة المصغرة أكبر من 10 MB.");
      return;
    }

    setThumbnailFile(file);
    setThumbnailPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    handleSelectVideo(droppedFile);
  };

  const handleCancelUpload = () => {
    clearSimulatedTimer();
    xhrRef.current?.abort();
    xhrRef.current = null;
    setStatus("idle");
    setProgress(0);
    setIsLocalFallback(false);
  };

  const startSimulatedFallback = () => {
    clearSimulatedTimer();
    setIsLocalFallback(true);

    simulatedTimerRef.current = setInterval(() => {
      if (isUnmountedRef.current) {
        clearSimulatedTimer();
        return;
      }

      setProgress((prev) => {
        if (prev >= 100) {
          clearSimulatedTimer();
          setStatus("success");
          setCreatedVideoId(null);
          return 100;
        }
        return Math.min(100, prev + 10);
      });
    }, 180);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLocalFallback(false);
    setCreatedVideoId(null);

    if (!isLoaded) {
      setErrorMessage("جاري التحقق من حالة الجلسة، حاول مرة أخرى.");
      return;
    }

    if (!isSignedIn) {
      setStatus("error");
      setErrorMessage("يجب تسجيل الدخول عبر Clerk أولاً لرفع الفيديوهات.");
      return;
    }

    if (!videoFile) {
      setErrorMessage("اختر ملف فيديو أولاً قبل بدء الرفع.");
      return;
    }
    if (!title.trim()) {
      setErrorMessage("أدخل عنواناً واضحاً للفيديو.");
      return;
    }

    let token: string | null = null;
    try {
      token = await getToken();
    } catch {
      token = null;
    }

    if (!token) {
      setStatus("error");
      setErrorMessage("تعذر الحصول على توكن المصادقة، أعد تسجيل الدخول.");
      return;
    }

    clearSimulatedTimer();
    xhrRef.current?.abort();

    setStatus("uploading");
    setProgress(0);

    const formData = new FormData();
    formData.append("file", videoFile);
    if (thumbnailFile) formData.append("thumbnail", thumbnailFile);
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("category", category);
    formData.append("visibility", visibility);

    const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
    const uploadEndpoint = `${apiBase}/api/videos/upload`;

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && !isUnmountedRef.current) {
        const pct = Math.round((event.loaded / event.total) * 100);
        setProgress(pct);
      }
    };

    xhr.onload = () => {
      if (isUnmountedRef.current) return;

      if (xhr.status >= 200 && xhr.status < 300) {
        setProgress(100);
        setStatus("success");
        try {
          const data = JSON.parse(xhr.responseText);
          setCreatedVideoId(typeof data?.id === "string" ? data.id : null);
        } catch {
          setCreatedVideoId(null);
        }
        return;
      }

      let serverError = "تعذر إتمام رفع الفيديو، حاول مرة أخرى.";
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (typeof parsed?.error === "string") serverError = parsed.error;
        else if (typeof parsed?.detail === "string")
          serverError = parsed.detail;
      } catch {
        // تجاهل خطأ تحليل JSON
      }

      if (xhr.status === 404) {
        startSimulatedFallback();
      } else {
        setStatus("error");
        setErrorMessage(serverError);
      }
    };

    xhr.onerror = () => {
      if (isUnmountedRef.current) return;
      startSimulatedFallback();
    };

    xhr.onabort = () => {
      clearSimulatedTimer();
    };

    xhr.open("POST", uploadEndpoint);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.send(formData);
  };

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-6xl px-4 py-6 text-white sm:px-6"
    >
      {/* ترويسة الصفحة */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>استوديو StreamTube</span>
          </div>
          <h1 className="mt-2 text-xl font-bold sm:text-2xl">رفع فيديو جديد</h1>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            ارفع ملف الفيديو وحدد بياناته ليتم حفظه محلياً وتجهيزه للبث عبر HLS.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white sm:text-sm"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة للرئيسية</span>
        </Link>
      </div>

      {/* رسائل الخطأ أو النجاح */}
      {errorMessage && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span className="flex-1">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="إغلاق التنبيه"
            className="rounded-lg p-1 text-red-300 hover:bg-red-900/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {status === "success" && (
        <div
          className={`mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4 ${
            isLocalFallback
              ? "border-amber-500/40 bg-amber-950/30 text-amber-100"
              : "border-emerald-500/40 bg-emerald-950/30 text-emerald-100"
          }`}
        >
          <div className="flex items-center gap-3">
            {isLocalFallback ? (
              <FlaskConical className="h-6 w-6 shrink-0 text-amber-400" />
            ) : (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
            )}
            <div>
              <p className="text-sm font-semibold">
                {isLocalFallback
                  ? "اكتملت محاكاة الرفع فقط (لم يُنشر على الخادم)"
                  : "تم حفظ الفيديو وبياناته محلياً بنجاح!"}
              </p>
              <p className="text-xs opacity-85">
                {isLocalFallback
                  ? "تعذر الوصول إلى /api/videos/upload؛ أعد المحاولة بعد التأكد من تشغيل الخادم."
                  : createdVideoId
                    ? `معرّف المهمة: ${createdVideoId} — جاهز لربط عامل FFmpeg / RustFS.`
                    : "جاهز لربط عامل المعالجة."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isLocalFallback && createdVideoId && (
              <button
                type="button"
                onClick={() => router.push("/watch/1")}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
              >
                معاينة مشغل HLS التجريبي
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setProgress(0);
                setIsLocalFallback(false);
                setCreatedVideoId(null);
                setVideoFile(null);
                setVideoPreviewUrl(null);
                setThumbnailFile(null);
                setThumbnailPreviewUrl(null);
                setTitle("");
                setDescription("");
              }}
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              رفع فيديو آخر
            </button>
          </div>
        </div>
      )}

      {/* شريط التقدم أثناء الرفع */}
      {status === "uploading" && (
        <div className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
          <div className="mb-2 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-medium text-zinc-200">
              جاري رفع &ldquo;{videoFile?.name}&rdquo;...
            </span>
            <div className="flex items-center gap-3">
              <span className="font-bold text-red-400">{progress}%</span>
              <button
                type="button"
                onClick={handleCancelUpload}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-700 hover:text-white"
              >
                إلغاء
              </button>
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-linear-to-l from-red-500 to-red-600 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* العمود الأيمن: منطقة اختيار ومعاينة الفيديو */}
        <div className="space-y-4 lg:col-span-6">
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={(e) => handleSelectVideo(e.target.files?.[0])}
            className="hidden"
          />

          {!videoPreviewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => videoInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  videoInputRef.current?.click();
                }
              }}
              className={`flex min-h-80 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                isDragging
                  ? "border-red-500 bg-red-500/10"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600/15 text-red-400">
                <Upload className="h-7 w-7" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white sm:text-base">
                  اسحب ملف الفيديو وأفلته هنا، أو اضغط للاختيار
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  يدعم MP4 و WebM و MOV حتى 500 MB — معاينة فورية قبل الرفع
                </p>
              </div>
              <span className="mt-1 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-200">
                اختيار ملف فيديو
              </span>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70">
              <div className="relative aspect-video w-full bg-black">
                <video
                  src={videoPreviewUrl}
                  controls
                  onLoadedMetadata={(e) => {
                    setDetectedDuration(
                      formatDuration(e.currentTarget.duration),
                    );
                  }}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 shrink-0 text-red-400" />
                    <p className="truncate text-sm font-semibold text-white">
                      {videoFile?.name}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    الحجم: {videoFile ? formatFileSize(videoFile.size) : "—"} •
                    المدة: {detectedDuration}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  تغيير الفيديو
                </button>
              </div>
            </div>
          )}

          {/* الصورة المصغرة (اختياري) */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-200">
                <ImageIcon className="h-4 w-4 text-red-400" />
                <span>الصورة المصغرة (Thumbnail)</span>
              </label>
              <button
                type="button"
                onClick={() => thumbInputRef.current?.click()}
                className="text-xs font-medium text-red-400 hover:text-red-300"
              >
                {thumbnailFile ? "تغيير الصورة" : "رفع صورة"}
              </button>
            </div>

            <input
              ref={thumbInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleSelectThumbnail(e.target.files?.[0])}
              className="hidden"
            />

            {thumbnailPreviewUrl ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                <img
                  src={thumbnailPreviewUrl}
                  alt="معاينة الصورة المصغرة"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setThumbnailPreviewUrl(null);
                    setThumbnailFile(null);
                  }}
                  aria-label="إزالة الصورة المصغرة"
                  className="absolute top-2 left-2 rounded-lg bg-black/75 p-1.5 text-zinc-200 hover:bg-black hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                اختياري (حد أقصى 10 MB): إذا لم ترفع صورة، يمكن توليد غلاف
                تلقائي لاحقاً أثناء معالجة الفيديو.
              </p>
            )}
          </div>
        </div>

        {/* العمود الأيسر: تفاصيل الفيديو والإعدادات */}
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-6">
          <div>
            <label
              htmlFor="video-title"
              className="mb-1.5 block text-sm font-medium text-zinc-200"
            >
              عنوان الفيديو *
            </label>
            <input
              id="video-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: شرح إعداد RustFS مع Docker Compose"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="video-description"
              className="mb-1.5 block text-sm font-medium text-zinc-200"
            >
              الوصف
            </label>
            <textarea
              id="video-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب ملخصاً لمحتوى الفيديو والروابط أو الأدوات المستخدمة..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="video-category"
                className="mb-1.5 block text-sm font-medium text-zinc-200"
              >
                التصنيف
              </label>
              <select
                id="video-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="video-visibility"
                className="mb-1.5 block text-sm font-medium text-zinc-200"
              >
                الخصوصية
              </label>
              <select
                id="video-visibility"
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as "public" | "unlisted")
                }
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
              >
                <option value="public">عام (يظهر في الصفحة الرئيسية)</option>
                <option value="unlisted">غير مدرج (عبر الرابط فقط)</option>
              </select>
            </div>
          </div>

          <div className="pt-3">
            <button
              type="submit"
              disabled={status === "uploading"}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span>
                {status === "uploading"
                  ? `جاري الرفع (${progress}%)...`
                  : "نشر ورفع الفيديو"}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
