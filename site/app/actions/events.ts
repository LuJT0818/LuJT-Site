"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { canView } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { requireOwner } from "@/lib/guard";
import { isImage, saveImage } from "@/lib/media";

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

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 日期字段：空字符串视为"没填"，格式不对要单独报错 */
function parseDate(raw: FormDataEntryValue | null): { ok: boolean; value: Date | null } {
  const text = String(raw ?? "").trim();
  if (!text) return { ok: true, value: null };
  if (!DATE_RE.test(text)) return { ok: false, value: null };
  const value = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(value.getTime())) return { ok: false, value: null };
  return { ok: true, value };
}

export type CreateEventResult =
  | { ok: true; id: string; date: string }
  | { ok: false; error: string };

/**
 * 新增赛事。只给站主用。
 * 先存海报再建记录：文件名用随机串，不依赖数据库 id，避免"记录建了一半图没存上"。
 */
export async function createEvent(formData: FormData): Promise<CreateEventResult> {
  await requireOwner();

  const name = String(formData.get("name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const intro = String(formData.get("intro") ?? "").trim();
  const cityIntro = String(formData.get("cityIntro") ?? "").trim();
  const officialUrl = String(formData.get("officialUrl") ?? "").trim();

  if (!name) return { ok: false, error: "赛事名称不能为空" };
  if (name.length > 80) return { ok: false, error: "赛事名称最多 80 字" };
  if (!city) return { ok: false, error: "地点不能为空" };
  if (city.length > 40) return { ok: false, error: "地点最多 40 字" };
  if (intro.length > 2000 || cityIntro.length > 2000) {
    return { ok: false, error: "介绍文字最多 2000 字" };
  }

  const eventDate = parseDate(formData.get("eventDate"));
  if (!eventDate.ok) return { ok: false, error: "比赛时间的格式不对" };
  if (!eventDate.value) return { ok: false, error: "请填比赛时间" };

  const signupStart = parseDate(formData.get("signupStart"));
  const signupEnd = parseDate(formData.get("signupEnd"));
  if (!signupStart.ok || !signupEnd.ok) return { ok: false, error: "报名时间的格式不对" };
  if (signupStart.value && signupEnd.value && signupEnd.value < signupStart.value) {
    return { ok: false, error: "报名截止不能早于报名开始" };
  }

  if (officialUrl && !/^https?:\/\//i.test(officialUrl)) {
    return { ok: false, error: "官网链接要以 http:// 或 https:// 开头" };
  }

  let posterPath: string | null = null;
  const poster = formData.get("poster");
  if (poster instanceof File && poster.size > 0) {
    if (!isImage(poster)) {
      return { ok: false, error: "海报只收 jpeg / png / webp / avif / gif" };
    }
    posterPath = await saveImage(poster, `events/${randomUUID()}.webp`, {
      width: 1000,
      quality: 82,
    });
  }

  const created = await prisma.event.create({
    data: {
      name,
      city,
      eventDate: eventDate.value,
      signupStart: signupStart.value,
      signupEnd: signupEnd.value,
      officialUrl: officialUrl || null,
      intro: intro || null,
      cityIntro: cityIntro || null,
      posterPath,
    },
    select: { id: true, eventDate: true },
  });

  revalidatePath("/interests/marathon");
  return { ok: true, id: created.id, date: created.eventDate.toISOString().slice(0, 10) };
}
