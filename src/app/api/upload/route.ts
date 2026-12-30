import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/session";
import crypto from "crypto";

/**
 * POST /api/upload — staff only.
 * Accepts multipart/form-data with field `files` (one or many).
 *
 * STORAGE:
 *  - Production (Vercel): Uses Vercel Blob (requires BLOB_READ_WRITE_TOKEN)
 *  - Local dev (no Blob token): Saves to /public/uploads
 *
 * If BLOB_READ_WRITE_TOKEN is not set on Vercel, uploads will fail with
 * a clear error message. Set it up in Vercel → Storage → Create Blob Store.
 */

// Only these file extensions may be stored (checked after the MIME check)
const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "svg", "avif"]);
const VIDEO_EXT = new Set(["mp4", "webm", "mov", "m4v"]);

function safeExt(file: File, isVideo: boolean): string {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (isVideo ? VIDEO_EXT.has(ext) : IMAGE_EXT.has(ext)) return ext;
  return isVideo ? "mp4" : "jpg"; // unknown/unsafe ext → neutral default
}

export async function POST(req: NextRequest) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return NextResponse.json({ error: "No files" }, { status: 400 });

  const MAX = 10 * 1024 * 1024; // 10MB per file
  const results: { url: string; type: "IMAGE" | "VIDEO"; name: string }[] = [];

  const hasBlobToken = !!process.env.BLOB_READ_WRITE_TOKEN;
  const isVercel = process.env.VERCEL === "1" || !!process.env.VERCEL_URL;

  for (const file of files) {
    if (file.size > MAX) {
      return NextResponse.json(
        { error: `${file.name} exceeds 10MB limit` },
        { status: 413 }
      );
    }
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      return NextResponse.json(
        { error: `${file.name} is not an image or video` },
        { status: 415 }
      );
    }

    // Use Vercel Blob if token is configured
    if (hasBlobToken) {
      try {
        const { put } = await import("@vercel/blob");
        const ext = safeExt(file, isVideo);
        const blobName = `uploads/${crypto.randomBytes(12).toString("hex")}.${ext}`;
        const blob = await put(blobName, file, {
          access: "public",
          contentType: file.type,
          addRandomSuffix: false,
        });
        results.push({ url: blob.url, type: isVideo ? "VIDEO" : "IMAGE", name: file.name });
        continue;
      } catch (e: any) {
        console.error("Blob upload failed:", e);
        return NextResponse.json(
          { error: `Blob upload failed: ${e.message}. Check that your Blob store is connected to this project in Vercel.` },
          { status: 500 }
        );
      }
    }

    // No Blob token — on Vercel this is an error (filesystem is read-only)
    if (isVercel) {
      return NextResponse.json(
        { error: "Image uploads require Vercel Blob. Go to Vercel Dashboard → your project → Storage → Create Blob Store → connect it to your project. This sets BLOB_READ_WRITE_TOKEN automatically." },
        { status: 500 }
      );
    }

    // Local dev fallback — save to /public/uploads
    try {
      const { writeFile, mkdir } = await import("fs/promises");
      const path = await import("path");
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });
      const ext = safeExt(file, isVideo);
      const name = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
      await writeFile(path.join(uploadDir, name), Buffer.from(await file.arrayBuffer()));
      results.push({ url: `/uploads/${name}`, type: isVideo ? "VIDEO" : "IMAGE", name: file.name });
    } catch (e: any) {
      return NextResponse.json(
        { error: `Upload failed: ${e.message}` },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ files: results });
}
