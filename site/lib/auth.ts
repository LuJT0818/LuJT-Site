import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./db";

const SESSION_DAYS = 30;
const COOKIE_NAME = process.env.SESSION_COOKIE || "lujt_sid";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "OWNER" | "GUEST";
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** 会话 token 只以哈希形式入库；cookie 里放原文，库被读走也无法直接冒充 */
export async function createSession(userId: string, userAgent?: string | null): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: { id: hashToken(token), userId, expiresAt, userAgent: userAgent ?? null },
  });

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroyCurrentSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  }
  jar.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  const role = session.user.role === "OWNER" ? "OWNER" : "GUEST";
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role,
  };
}

/** 顺手清理过期会话，登录时调用即可 */
export async function pruneExpiredSessions(): Promise<void> {
  await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
}
