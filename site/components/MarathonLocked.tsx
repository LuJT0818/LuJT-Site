import { BlurredLines } from "@/components/BlurredLines";
import { monthCells, pad2, WEEK_LABELS } from "@/lib/calendar";

/**
 * 未授权时也把三栏骨架摆出来：日历只剩日期数字，卡片与右侧清单是灰块。
 * 这里只渲染形状，没有任何真实字符。
 */
export function MarathonLocked({
  index,
  sectionTitle,
}: {
  index: string;
  sectionTitle: string;
}) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const cells = monthCells(y, m);

  return (
    <div className="marathon-grid marathon-locked">
      <aside className="marathon-side">
        <div className="cal">
          <div className="cal-head">
            <span className="cal-title">
              {y}.{pad2(m)}
            </span>
          </div>
          <div className="cal-week">
            {WEEK_LABELS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="cal-grid">
            {cells.map((d, i) =>
              d === null ? (
                <span key={`p${i}`} className="cal-pad" />
              ) : (
                <span key={`d${d}`} className="cal-cell cal-cell-static">
                  <span className="cal-num">{d}</span>
                </span>
              ),
            )}
          </div>
        </div>
      </aside>

      <section className="marathon-main">
        <div className="m-intro">
          <p className="page-kicker">
            {index} / {sectionTitle}
          </p>
          <BlurredLines className="page-head-blur" lines={[14, 7]} />
          <BlurredLines className="page-head-blur-sm" lines={[30]} />
          <BlurredLines className="m-body-blur" lines={[28, 26, 19]} />
        </div>

        <div className="m-listhead">
          <span>赛事</span>
          <span className="m-count">—</span>
        </div>

        {[0, 1, 2].map((i) => (
          <article className="ev ev-locked" key={i}>
            <div className="ev-head">
              <span className="ev-poster">
                <span className="ev-poster-ph" />
              </span>
              <span className="ev-main">
                <BlurredLines className="ev-locked-line" lines={[10, 3]} />
                <BlurredLines className="ev-locked-line" lines={[16, 6]} />
                <BlurredLines className="ev-locked-line" lines={[22, 4]} />
              </span>
            </div>
          </article>
        ))}
      </section>

      <aside className="marathon-side">
        <div className="follow-rail">
          <h2 className="follow-title">报名赛事</h2>
          <p className="follow-note">关注过的赛事收在这里。</p>
          {[0, 1].map((i) => (
            <div className="follow-item follow-item-locked" key={i}>
              <BlurredLines className="ev-locked-line" lines={[12, 5]} />
              <BlurredLines className="ev-locked-line" lines={[20, 4]} />
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
