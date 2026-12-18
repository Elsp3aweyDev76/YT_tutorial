import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const runtime = "nodejs";

const MAX_VIDEO_BYTES = 500 * 1024 * 1024; // 500 MB للرفع المحلي التجريبي
const MAX_THUMB_BYTES = 10 * 1024 * 1024; // 10 MB

function sanitizeExtension(filename: string, fallback: string): string {
  const ext = path.extname(filename).toLowerCase().replace(/[^a-z0-9.]/g, "");
  return ext || fallback;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const videoEntry = formData.get("video");
    const thumbEntry = formData.get("thumbnail");
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const category = String(formData.get("category") ?? "برمجة وتقنية").trim();
    const visibility =
      String(formData.get("visibility") ?? "public") === "unlisted"
        ? "unlisted"
        : "public";

    if (!(videoEntry instanceof File) || videoEntry.size === 0) {
      return NextResponse.json(
        { error: "ملف الفيديو مطلوب." },
        { status: 400 },
      );
    }

    if (!videoEntry.type.startsWith("video/")) {
      return NextResponse.json(
        { error: "نوع ملف الفيديو غير مدعوم." },
        { status: 415 },
      );
    }

    if (videoEntry.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: "حجم الفيديو يتجاوز الحد المسموح للرفع المحلي (500 MB)." },
        { status: 413 },
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: "عنوان الفيديو مطلوب." },
        { status: 400 },
      );
    }

    const videoId = crypto.randomUUID();
    const uploadDir = path.join(process.cwd(), "uploads", "videos", videoId);
    await mkdir(uploadDir, { recursive: true });

    const videoExt = sanitizeExtension(videoEntry.name, ".mp4");
    const videoBuffer = Buffer.from(await videoEntry.arrayBuffer());
    const videoStoredPath = path.join(uploadDir, `source${videoExt}`);
    await writeFile(videoStoredPath, videoBuffer);

    let thumbnailSaved: string | null = null;
    if (thumbEntry instanceof File && thumbEntry.size > 0) {
      if (!thumbEntry.type.startsWith("image/")) {
        return NextResponse.json(
          { error: "نوع الصورة المصغرة غير مدعوم." },
          { status: 415 },
        );
      }
      if (thumbEntry.size > MAX_THUMB_BYTES) {
        return NextResponse.json(
          { error: "حجم الصورة المصغرة يتجاوز 10 MB." },
          { status: 413 },
        );
      }
      const thumbExt = sanitizeExtension(thumbEntry.name, ".jpg");
      const thumbBuffer = Buffer.from(await thumbEntry.arrayBuffer());
      const thumbStoredPath = path.join(uploadDir, `thumbnail${thumbExt}`);
      await writeFile(thumbStoredPath, thumbBuffer);
      thumbnailSaved = `uploads/videos/${videoId}/thumbnail${thumbExt}`;
    }

    const metadata = {
      id: videoId,
      title,
      description,
      category,
      visibility,
      originalFileName: videoEntry.name,
      sizeBytes: videoEntry.size,
      videoPath: `uploads/videos/${videoId}/source${videoExt}`,
      thumbnailPath: thumbnailSaved,
      createdAt: new Date().toISOString(),
    };

    await writeFile(
      path.join(uploadDir, "metadata.json"),
      JSON.stringify(metadata, null, 2),
      "utf8",
    );

    return NextResponse.json(
      {
        id: videoId,
        mode: "local-upload",
        message: "تم حفظ الفيديو محلياً؛ بانتظار ربط عامل المعالجة / RustFS.",
        metadata,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("Upload route error:", err);
    return NextResponse.json(
      { error: "حدث خطأ أثناء حفظ الملفات على الخادم." },
      { status: 500 },
    );
  }
}