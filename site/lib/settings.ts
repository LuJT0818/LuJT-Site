import { prisma } from "./db";

export const SITE_BACKGROUND_KEY = "site.background";
/** 裁剪前的整张背景原图，仅站主可经鉴权接口读取，用于重新裁剪 */
export const SITE_BACKGROUND_ORIGINAL_KEY = "site.background.original";

export async function getSetting(key: string): Promise<string | null> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string | null): Promise<void> {
  if (value === null) {
    await prisma.setting.deleteMany({ where: { key } });
    return;
  }
  await prisma.setting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

/** 返回路径与版本号（updatedAt），版本号用于让浏览器缓存失效 */
export async function getSiteBackground(): Promise<{
  path: string;
  version: number;
  originalPath: string | null;
} | null> {
  const [row, original] = await Promise.all([
    prisma.setting.findUnique({ where: { key: SITE_BACKGROUND_KEY } }),
    prisma.setting.findUnique({ where: { key: SITE_BACKGROUND_ORIGINAL_KEY } }),
  ]);
  if (!row) return null;
  return {
    path: row.value,
    version: row.updatedAt.getTime(),
    originalPath: original?.value ?? null,
  };
}
