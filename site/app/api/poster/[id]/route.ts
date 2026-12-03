import { canView } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readUpload } from "@/lib/media";

/**
 * 赛事海报。存在私有目录里，只有能看马拉松栏的人才拿得到。
 * 未授权一律 403，不区分"没有海报"和"不许看"。
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new Response("Forbidden", { status: 403 });
  if (!(await canView(user, "interests.marathon"))) {
    return new Response("Forbidden", { status: 403 });
  }

  const { id } = await params;
  const event = await prisma.event.findUnique({
    where: { id },
    select: { posterPath: true },
  });
  if (!event?.posterPath) return new Response("Not found", { status: 404 });

  const buffer = await readUpload(event.posterPath);
  if (!buffer) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      Vary: "Cookie",
    },
  });
}
