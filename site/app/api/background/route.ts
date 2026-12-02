import { readUpload } from "@/lib/media";
import { getSiteBackground } from "@/lib/settings";

/** 整站背景图：公开装饰，不含内容，不需要登录 */
export async function GET() {
  const background = await getSiteBackground();
  if (!background) return new Response("Not found", { status: 404 });

  const buffer = await readUpload(background.path);
  if (!buffer) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=300",
    },
  });
}
