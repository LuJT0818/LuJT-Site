"use server";

import { revalidatePath } from "next/cache";
import { canView } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * 关注 / 取消关注一场赛事。
 * 关注是按用户存的，所以右侧「报名赛事」每个人看到的都是自己的清单。
 */
export async function toggleEventFollow(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  // 能看见这一栏才谈得上关注
  if (!(await canView(user, "interests.marathon"))) return;

  const eventId = String(formData.get("eventId") ?? "");
  if (!eventId) return;

  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return;

  const existing = await prisma.eventFollow.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
    select: { id: true },
  });

  if (existing) {
    await prisma.eventFollow.delete({ where: { id: existing.id } });
  } else {
    await prisma.eventFollow.create({ data: { eventId, userId: user.id } });
  }

  revalidatePath("/interests/marathon");
}
