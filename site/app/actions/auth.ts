"use server";

import { redirect } from "next/navigation";
import { createSession, destroyCurrentSession, pruneExpiredSessions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { allowAttempt, clearAttempts } from "@/lib/rate-limit";

export type LoginState = { error?: string };

/** 只允许跳回站内路径，挡掉 //evil.com 这类开放重定向 */
function safeNext(raw: string): string {
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? "/"));

  if (!email || !password) {
    return { error: "邮箱和口令都要填" };
  }

  const key = `login:${email}`;
  if (!allowAttempt(key)) {
    return { error: "尝试次数过多，请十五分钟后再来" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;

  // 不区分"用户不存在"和"口令错误"，避免被用来探测账号
  if (!user || !ok) {
    return { error: "邮箱或口令不正确" };
  }

  clearAttempts(key);
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });
  await pruneExpiredSessions();
  await createSession(user.id);

  redirect(next);
}

export async function logoutAction(): Promise<void> {
  await destroyCurrentSession();
  redirect("/");
}
