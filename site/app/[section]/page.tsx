import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlurredLines } from "@/components/BlurredLines";
import { InterestIndex } from "@/components/InterestIndex";
import { INTERESTS } from "@/content/interests";
import { canView, getSection } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toShape } from "@/lib/shape";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = {
  SPARK: "闪光",
  WORLDVIEW: "体系",
};

function fmt(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

type Row = { key: string; meta?: string; title: string; body: string };

async function loadRows(slug: string): Promise<Row[]> {
  if (slug === "interests") {
    return INTERESTS.map((entry) => ({
      key: entry.slug,
      meta: entry.index,
      title: entry.title,
      body: entry.body,
    }));
  }

  if (slug === "timeline") {
    const items = await prisma.timelineItem.findMany({ orderBy: { date: "desc" } });
    return items.map((item) => ({
      key: item.id,
      meta: fmt(item.date),
      title: item.title,
      body: item.body ?? "",
    }));
  }

  if (slug === "thoughts") {
    const items = await prisma.thought.findMany({ orderBy: { createdAt: "desc" } });
    return items.map((item) => ({
      key: item.id,
      meta: KIND_LABEL[item.kind] ?? "",
      title: item.title ?? "无题",
      body: item.body,
    }));
  }

  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  const def = getSection(section);
  return { title: def ? def.title : "未找到" };
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const def = getSection(section);
  if (!def) notFound();

  const user = await getCurrentUser();
  const open = await canView(user, def.slug);
  const isVault = def.slug === "vault";
  const rows = isVault || def.slug === "interests" ? [] : await loadRows(def.slug);

  return (
    <div className="wrap">
      <Link href="/" className="crumb">
        ← 首页
      </Link>

      <header className="page-head">
        <h1>{def.title}</h1>
        <p>{def.summary}</p>
      </header>

      {isVault ? (
        <p className="notice">
          {user?.role === "OWNER"
            ? "这一栏还没开始建。它只对自己开放，不会进入任何授权流程。"
            : "这一栏不对访客开放，也不会出现在授权名单里。"}
        </p>
      ) : (
        <>
          {!open && (
            <p className="notice">
              {user ? (
                "已登录，但这个栏目还没对你开放，等站主授权。"
              ) : (
                <>
                  这栏内容需要登录、并经站主授权。
                  <Link href={`/login?next=/${def.slug}`}> 先登录</Link>
                </>
              )}
            </p>
          )}

          {def.slug === "interests" ? (
            <InterestIndex entries={INTERESTS} open={open} />
          ) : rows.length === 0 ? (
            <p className="empty">这一栏还空着。</p>
          ) : (
            rows.map((row) =>
              open ? (
                <article className="entry" key={row.key}>
                  {row.meta ? <div className="entry-meta">{row.meta}</div> : null}
                  <h2 className="entry-title">{row.title}</h2>
                  {row.body ? <p className="entry-body">{row.body}</p> : null}
                </article>
              ) : (
                <article className="entry" key={row.key} aria-label="未授权内容">
                  <BlurredLines lines={toShape(row.title, { maxLines: 1, lineBudget: 15 })} />
                  {row.body ? (
                    <BlurredLines lines={toShape(row.body, { maxLines: 3 })} />
                  ) : null}
                </article>
              ),
            )
          )}
        </>
      )}
    </div>
  );
}
