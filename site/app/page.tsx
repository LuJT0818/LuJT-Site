/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BlurredLines } from "@/components/BlurredLines";
import { CardRail } from "@/components/CardRail";
import { INTERESTS } from "@/content/interests";
import { site } from "@/content/site";
import { canView, SECTIONS } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { getCovers } from "@/lib/covers";
import { prisma } from "@/lib/db";
import { toShape } from "@/lib/shape";

export const dynamic = "force-dynamic";

/** 每栏给首页一段"预览源"：授权了就显示它，没授权就只把它的形状送出去 */
async function previewSource(slug: string): Promise<string> {
  switch (slug) {
    case "interests":
      return INTERESTS[0].body;
    case "timeline": {
      const item = await prisma.timelineItem.findFirst({ orderBy: { date: "desc" } });
      return item?.body ?? item?.title ?? "";
    }
    case "thoughts": {
      const item = await prisma.thought.findFirst({ orderBy: { createdAt: "desc" } });
      return item?.body ?? "";
    }
    case "vault":
      return "这里放账号和密码。只有我自己能打开，任何人都不在这里的授权名单上。";
    default:
      return "";
  }
}

export default async function HomePage() {
  const user = await getCurrentUser();
  const covers = await getCovers();

  const cards = await Promise.all(
    SECTIONS.map(async (section) => {
      const source = await previewSource(section.slug);
      return {
        ...section,
        open: await canView(user, section.slug),
        shape: toShape(source, { maxLines: 2 }),
        excerpt: source.length > 42 ? `${source.slice(0, 42)}…` : source,
        hasCover: covers.has(section.slug),
      };
    }),
  );

  return (
    <div className="home">
      <div className="home-head">
        <div className="intro-panel">
          <h1>{site.tagline}</h1>
          {site.intro.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </div>

      <CardRail>
        {cards.map((card) => {
          const className = `card${card.hasCover ? "" : " card-plain"}${card.open ? "" : " card-locked"}`;

          const inner = (
            <>
              <span className="card-media" aria-hidden="true">
                {card.hasCover && <img src={`/api/cover/${card.slug}`} alt="" />}
                <span className="card-scrim" />
              </span>

              <span className="card-index">{card.index}</span>
              {!card.open && (
                <span className="card-lock" title="未授权">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                    <rect x="5" y="10.5" width="14" height="9.5" rx="1.6" />
                    <path d="M8.4 10.5V7.8a3.6 3.6 0 0 1 7.2 0v2.7" />
                  </svg>
                </span>
              )}

              <span className="card-body">
                <span className="card-title">{card.title}</span>
                {card.open ? (
                  <span className="card-line">{card.excerpt}</span>
                ) : (
                  <BlurredLines lines={card.shape} className="on-dark" />
                )}
                <span className="card-foot">
                  {card.open ? "可读" : card.slug === "vault" ? "仅站主" : "未授权"}
                </span>
              </span>
            </>
          );

          // 未授权的栏目不渲染成链接：连点都点不进去
          return card.open ? (
            <Link key={card.slug} href={`/${card.slug}`} className={className} data-card>
              {inner}
            </Link>
          ) : (
            <div key={card.slug} className={className} data-card aria-disabled="true">
              {inner}
            </div>
          );
        })}
      </CardRail>

      {!user && (
        <p className="home-note">
          站是公开的，内容是遮着的。想看，得先
          <Link href="/apply">申请</Link>，再由站主逐个栏目放开。
        </p>
      )}
    </div>
  );
}
