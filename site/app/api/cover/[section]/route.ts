import { canView } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readUpload } from "@/lib/media";

function imageResponse(buffer: Buffer, cacheControl: string): Response {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/webp",
      // 同一 URL 会按身份返回不同内容，绝不能被任何中间层缓存
      "Cache-Control": cacheControl,
      Vary: "Cookie",
    },
  });
}

/**
 * 卡片封面。
 * 关键点：未授权时返回的是上传时预生成的强模糊版，原图根本不出这个函数。
 * 所以即便有人把 URL 贴给未授权的人，也只能看到一团颜色。
 *
 * `?variant=original` 只给站主，用于后台"重新裁剪"，其他身份一律 403。
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ section: string }> },
) {
  const { section } = await params;

  const cover = await prisma.moduleCover.findUnique({ where: { section } });
  if (!cover) return new Response("Not found", { status: 404 });

  const user = await getCurrentUser();

  if (new URL(request.url).searchParams.get("variant") === "original") {
    if (user?.role !== "OWNER" || !cover.originalPath) {
      return new Response("Forbidden", { status: 403 });
    }
    const original = await readUpload(cover.originalPath);
    if (!original) return new Response("Not found", { status: 404 });
    return imageResponse(original, "private, no-store");
  }

  const open = await canView(user, section);
  const buffer = await readUpload(open ? cover.imagePath : cover.blurPath);
  if (!buffer) return new Response("Not found", { status: 404 });

  return imageResponse(buffer, "private, no-store");
}
