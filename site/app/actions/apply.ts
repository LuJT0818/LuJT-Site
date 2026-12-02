"use server";

import { SECTIONS } from "@/lib/access";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { allowAttempt } from "@/lib/rate-limit";

export type ApplyState = { error?: string; done?: boolean };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 不开放注册，只收申请。
 * 申请时就把口令定下来：审批通过后申请人直接用邮箱 + 这个口令进来，
 * 站主不需要线下传密码，也不需要接邮件服务。
 */
export async function applyAction(
  _prev: ApplyState,
  formData: FormData,
): Promise<ApplyState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const message = String(formData.get("message") ?? "").trim();

  const picked = formData
    .getAll("sections")
    .map(String)
    .filter((slug) => SECTIONS.some((s) => s.grantable && s.slug === slug));

  if (!EMAIL_RE.test(email)) return { error: "邮箱格式不对" };
  if (name.length < 1 || name.length > 24) return { error: "称呼写 1 到 24 个字" };
  if (password.length < 8) return { error: "口令至少 8 位" };
  if (picked.length === 0) return { error: "至少选一个想看的栏目" };

  if (!allowAttempt(`apply:${email}`)) {
    return { error: "提交太频繁了，过一会儿再试" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "这个邮箱已经有账号了，直接登录就行" };

  const pending = await prisma.accessRequest.findFirst({
    where: { email, status: "PENDING" },
  });
  if (pending) return { error: "这个邮箱已经递过申请，等站主批" };

  await prisma.accessRequest.create({
    data: {
      email,
      name,
      passwordHash: await hashPassword(password),
      message: message || null,
      sections: picked.join(","),
    },
  });

  return { done: true };
}
