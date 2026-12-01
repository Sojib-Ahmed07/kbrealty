// src/app/api/admin/blob-upload/route.js
// Gives the admin's browser a one-time permission to upload a property video straight to Vercel Blob (so big videos
// don't pass through Vercel's 4.5 MB request limit). Only logged-in Admin / Super Admin, only videos, only
// property/videos/<random id>.<ext>. The video is attached to the property afterwards by the attachVideo action.
import { handleUpload } from "@vercel/blob/client";
import { authorize } from "@/lib/auth/session";

export async function POST(request) {
  const body = await request.json();
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const { error } = await authorize("admin");
        if (error) throw new Error(error);
        if (!/^property\/videos\/[0-9a-f-]{36}\.(mp4|webm|mov|avi|mpeg|mkv)$/i.test(pathname)) throw new Error("Not allowed");
        return {
          allowedContentTypes: ["video/mp4", "video/x-msvideo", "video/mpeg", "video/quicktime", "video/webm", "video/x-matroska"],
          maximumSizeInBytes: 2 * 1024 * 1024 * 1024,
          addRandomSuffix: false,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(json);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
