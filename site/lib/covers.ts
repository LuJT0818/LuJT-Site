import { prisma } from "./db";

export type Cover = {
  section: string;
  imagePath: string;
  blurPath: string;
  /** 裁剪前的整张原图，可能为空（旧数据或未提供） */
  originalPath: string | null;
};

/** 首页一次取全部封面，避免 4 次查询 */
export async function getCovers(): Promise<Map<string, Cover>> {
  const rows = await prisma.moduleCover.findMany();
  return new Map(rows.map((row) => [row.section, row]));
}
