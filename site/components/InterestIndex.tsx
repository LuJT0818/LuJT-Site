import Link from "next/link";
import { BlurredLines } from "@/components/BlurredLines";
import type { InterestEntry } from "@/content/interests";
import { toShape } from "@/lib/shape";

const STAGE_LABEL: Record<string, string> = {
  done: "",
  building: "在建",
  planning: "待建",
};

/**
 * 兴趣爱好的目录式入口。
 * - 有 href 的条目整行可点；没有的不做成链接，避免死链
 * - 未授权时标题与一句压成灰块，编号保留（编号不泄露内容，但能撑起"这里有五件事"的轮廓）
 */
export function InterestIndex({
  entries,
  open,
}: {
  entries: InterestEntry[];
  open: boolean;
}) {
  return (
    <div className="dir">
      {entries.map((entry) => {
        const clickable = Boolean(entry.href);
        const stage = entry.stage ?? "planning";
        const flag = STAGE_LABEL[stage] ?? "";

        const inner = (
          <>
            <span className="dir-no">{entry.index}</span>

            <span className="dir-main">
              {open ? (
                <>
                  <span className="dir-title">{entry.title}</span>
                  <span className="dir-summary">{entry.summary}</span>
                </>
              ) : (
                <>
                  <BlurredLines
                    className="dir-title-blur"
                    lines={toShape(entry.title, { maxLines: 1, lineBudget: 12 })}
                  />
                  <BlurredLines
                    className="dir-summary-blur"
                    lines={toShape(entry.summary, { maxLines: 1, lineBudget: 26 })}
                  />
                </>
              )}
            </span>

            <span className="dir-side">
              {!open ? (
                clickable ? (
                  <span className="dir-lock" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                      <rect x="5" y="10.5" width="14" height="9.5" rx="1.6" />
                      <path d="M8.4 10.5V7.8a3.6 3.6 0 0 1 7.2 0v2.7" />
                    </svg>
                  </span>
                ) : null
              ) : (
                <>
                  {flag ? <span className="dir-flag">{flag}</span> : null}
                  {clickable ? (
                    <span className="dir-arrow" aria-hidden="true">
                      →
                    </span>
                  ) : null}
                </>
              )}
            </span>
          </>
        );

        // key 用已公开的编号，不用 slug：slug 会随 RSC 载荷下发，等于提前说出内容
        if (clickable) {
          return (
            <Link
              key={entry.index}
              href={entry.href!}
              className="dir-row"
              aria-label={open ? `进入 ${entry.title}` : "进入未授权内容"}
            >
              {inner}
            </Link>
          );
        }

        return (
          <div key={entry.index} className="dir-row dir-row-flat">
            {inner}
          </div>
        );
      })}
    </div>
  );
}
