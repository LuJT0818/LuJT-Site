/**
 * 重设某个账号的口令（只改哈希，不动其他字段），并清掉该用户的全部会话。
 *
 * 用法：
 *   node prisma/set-password.mjs owner@example.com "新的强口令"
 *
 * 为什么需要它：prisma/seed.mjs 的 upsert 在 update 分支只写 role，
 * 改 .env 里的 OWNER_PASSWORD 再重跑 seed 并不会改已有账号的口令。
 */
import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);

// 与 seed.mjs 一样手动读 .env，避免为一个脚本多装 dotenv
const envUrl = new URL("../.env", import.meta.url);
try {
  for (const line of readFileSync(envUrl, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
} catch {
  // 没有 .env 就用已经存在的环境变量
}

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error('用法: node prisma/set-password.mjs <邮箱> <新口令>');
  process.exit(1);
}

if (password.length < 12) {
  console.error("口令至少 12 位，别再用开发期的弱口令。");
  process.exit(1);
}

const salt = randomBytes(16);
const derived = await scrypt(password, salt, 64);
const passwordHash = `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;

const prisma = new PrismaClient();

try {
  const user = await prisma.user.update({
    where: { email: email.trim().toLowerCase() },
    data: { passwordHash },
  });

  // 改密后让旧会话全部失效
  const killed = await prisma.session.deleteMany({ where: { userId: user.id } });

  console.log(`已更新口令：${user.email}（角色 ${user.role}），失效会话 ${killed.count} 条`);
} catch (error) {
  console.error("更新失败，确认邮箱是否存在：", error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
