import { getCurrentUser } from "@/lib/auth";
import { readUpload } from "@/lib/media";
import { getSiteBackground } from "@/lib/settings";

/**
 * 整站背景图：公开装饰，不含内容，不需要登录。
 * `?variant=original` 只给站主，用于后台"重新裁剪"。
 */
export async function GET(request: Request) {
  const background = await getSiteBackground();
  if (!background) return new Response("Not found", { status: 404 });

  if (new URL(request.url).searchParams.get("variant") === "original") {
    const user = await getCurrentUser();
    if (user?.role !== "OWNER" || !background.originalPath) {
      return new Response("Forbidden", { status: 403 });
    }
    const original = await readUpload(background.originalPath);
    if (!original) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(original), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        Vary: "Cookie",
      },
    });
  }

  const buffer = await readUpload(background.path);
  if (!buffer) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=300",
    },
  });
}
