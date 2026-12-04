import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlurredLines } from "@/components/BlurredLines";
import { MarathonBoard } from "@/components/MarathonBoard";
import { MarathonLocked } from "@/components/MarathonLocked";
import { INTERESTS } from "@/content/interests";
import { canView, getSection } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { getMarathonData } from "@/lib/events";
import { toShape } from "@/lib/shape";

export const dynamic = "force-dynamic";

/** 目前只有兴趣爱好有二级条目，其他栏目访问二级路径一律 404 */
function findEntry(section: string, item: string) {
  if (section !== "interests") return null;
  return INTERESTS.find((entry) => entry.slug === item) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string; item: string }>;
}): Promise<Metadata> {
  const { section, item } = await params;
  const def = getSection(section);
  const entry = findEntry(section, item);
  if (!def || !entry) return { title: "未找到" };

  // 标题同样不能泄漏：未授权时只回栏目名
  const user = await getCurrentUser();
  const open = await canView(user, `${def.slug}.${entry.slug}`);
  return { title: open ? entry.title : def.title };
}

export default async function ItemPage({
  params,
}: {
  params: Promise<{ section: string; item: string }>;
}) {
  const { section, item } = await params;
  const def = getSection(section);
  const entry = findEntry(section, item);
  if (!def || !entry) notFound();

  const user = await getCurrentUser();
  const open = await canView(user, `${def.slug}.${entry.slug}`);
  const back = `/${def.slug}`;

  if (entry.slug === "marathon" && def.slug === "interests") {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate(),
    ).padStart(2, "0")}`;
    const data = open ? await getMarathonData(user?.id ?? null) : null;

    return (
      <div className="wrap marathon">
        <Link href={back} className="crumb">
          ← {def.title}
        </Link>

        {!open ? (
          <p className="notice marathon-notice">
            {user ? (
              "这一项还没对你开放，等站主授权。"
            ) : (
              <>
                这一项需要登录、并经站主授权。
                <Link href={`/login?next=${back}/${entry.slug}`}> 先登录</Link>
              </>
            )}
          </p>
        ) : null}

        {open && data ? (
          <MarathonBoard
            index={entry.index}
            sectionTitle={def.title}
            title={entry.title}
            summary={entry.summary}
            intro={entry.body}
            events={data.events}
            followedIds={data.followedIds}
            today={today}
            canFollow={Boolean(user)}
            canEdit={user?.role === "OWNER"}
          />
        ) : (
          <MarathonLocked index={entry.index} sectionTitle={def.title} />
        )}
      </div>
    );
  }

  return (
    <div className="wrap">
      <Link href={back} className="crumb">
        ← {def.title}
      </Link>

      <header className="page-head">
        <p className="page-kicker">
          {entry.index} / {def.title}
        </p>

        {open ? (
          <h1>{entry.title}</h1>
        ) : (
          <BlurredLines
            className="page-head-blur"
            lines={toShape(entry.title, { maxLines: 1, lineBudget: 14 })}
          />
        )}

        {open ? (
          <p>{entry.summary}</p>
        ) : (
          <BlurredLines
            className="page-head-blur-sm"
            lines={toShape(entry.summary, { maxLines: 1, lineBudget: 30 })}
          />
        )}
      </header>

      {open ? (
        <>
          <article className="entry">
            <p className="entry-body">{entry.body}</p>
          </article>

          <p className="notice">
            {entry.stage === "building"
              ? "这一页还在建：赛事日历与列表尚未实装，先把入口和层级搭好。"
              : "这一页还没开始建。"}
          </p>
        </>
      ) : (
        <>
          <p className="notice">
            {user ? (
              "这一项还没对你开放，等站主授权。"
            ) : (
              <>
                这一项需要登录、并经站主授权。
                <Link href={`/login?next=${back}/${entry.slug}`}> 先登录</Link>
              </>
            )}
          </p>

          <article className="entry">
            <BlurredLines lines={toShape(entry.body, { maxLines: 4 })} />
          </article>
        </>
      )}
    </div>
  );
}
