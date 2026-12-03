import { prisma } from "./db";
import type { SessionUser } from "./auth";

export type SectionDef = {
  slug: string;
  index: string;
  title: string;
  summary: string;
  /** 是否可对外授权；私人信息这一栏永远为 false */
  grantable: boolean;
  /** 公开栏目：任何人（含未登录）都能读，且不再进入授权流程 */
  public?: boolean;
};

/**
 * 栏目是固定的五个（首页 + 四个内容栏），所以用常量而不是表。
 * 授权用点号分层：授予 interests 即覆盖 interests.marathon 等子栏目。
 */
export const SECTIONS: SectionDef[] = [
  {
    slug: "interests",
    index: "01",
    title: "兴趣爱好",
    summary: "跑步、乐队、游戏、代码，还有一些没列完的",
    grantable: false,
    public: true,
  },
  {
    slug: "timeline",
    index: "02",
    title: "成长时间线",
    summary: "走到今天经过的那些节点",
    grantable: true,
  },
  {
    slug: "thoughts",
    index: "03",
    title: "胡思乱想",
    summary: "零散的闪光，和已经想成体系的部分",
    grantable: true,
  },
  {
    slug: "vault",
    index: "04",
    title: "私人信息",
    summary: "只对我自己开放",
    grantable: false,
  },
];

export function getSection(slug: string): SectionDef | undefined {
  return SECTIONS.find((s) => s.slug === slug);
}

/** 栏目是否对所有人开放（含其子条目） */
export function isPublicSection(section: string): boolean {
  return SECTIONS.some(
    (def) => def.public && (section === def.slug || section.startsWith(`${def.slug}.`)),
  );
}

/**
 * 判断某个用户能否读取某个栏目。
 * 顺序：公开栏目直接放行 → 站主全通 → 私人信息永不外放 → 其余看 Grant（含子栏目前缀）。
 */
export async function canView(user: SessionUser | null, section: string): Promise<boolean> {
  if (isPublicSection(section)) return true;
  if (!user) return false;
  if (user.role === "OWNER") return true;
  if (section === "vault" || section.startsWith("vault.")) return false;

  const grants = await prisma.grant.findMany({
    where: { userId: user.id },
    select: { section: true },
  });

  return grants.some((g) => section === g.section || section.startsWith(`${g.section}.`));
}
