"use client";

/* eslint-disable @next/next/no-img-element */

import { useMemo, useRef, useState, useTransition } from "react";
import { deleteEvent, toggleEventFollow } from "@/app/actions/events";
import { dayKey, monthCells, pad2, WEEK_LABELS } from "@/lib/calendar";
import type { EventCardData } from "@/lib/events";
import { EventFormDialog } from "./EventFormDialog";

function pretty(iso: string): string {
  return iso.replace(/-/g, ".");
}

function signupText(event: EventCardData): string {
  if (event.signupStart && event.signupEnd) {
    return `报名 ${pretty(event.signupStart)} – ${pretty(event.signupEnd)}`;
  }
  if (event.signupEnd) return `报名截止 ${pretty(event.signupEnd)}`;
  if (event.signupStart) return `${pretty(event.signupStart)} 开始报名`;
  return "报名时间未定";
}

type Props = {
  index: string;
  sectionTitle: string;
  title: string;
  summary: string;
  intro: string;
  events: EventCardData[];
  followedIds: string[];
  today: string;
  /** 未登录时不给关注入口：关注是按用户存的 */
  canFollow: boolean;
  /** 只有站主能新增赛事 */
  canEdit: boolean;
};

export function MarathonBoard({
  index,
  sectionTitle,
  title,
  summary,
  intro,
  events,
  followedIds,
  today,
  canFollow,
  canEdit,
}: Props) {
  const start = today.split("-").map(Number);
  const [view, setView] = useState({ y: start[0], m: start[1] });
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [followed, setFollowed] = useState<string[]>(followedIds);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EventCardData | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const cards = useRef<Record<string, HTMLElement | null>>({});

  const byDay = useMemo(() => {
    const map = new Map<string, EventCardData[]>();
    for (const event of events) {
      const list = map.get(event.eventDate) ?? [];
      list.push(event);
      map.set(event.eventDate, list);
    }
    return map;
  }, [events]);

  const cells = useMemo(() => monthCells(view.y, view.m), [view]);

  const visible = selected ? (byDay.get(selected) ?? []) : events;
  const followedEvents = events.filter((event) => followed.includes(event.id));

  function shiftMonth(delta: number) {
    setView((prev) => {
      const next = new Date(Date.UTC(prev.y, prev.m - 1 + delta, 1));
      return { y: next.getUTCFullYear(), m: next.getUTCMonth() + 1 };
    });
  }

  function toggleExpand(id: string) {
    setExpanded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function focusEvent(id: string) {
    setExpanded((prev) => (prev.includes(id) ? prev : [...prev, id]));
    window.setTimeout(() => {
      cards.current[id]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }

  /** 新增/编辑成功后：切到那个月、选中那天、展开并高亮该卡片 */
  function handleSaved(id: string, date: string) {
    const [y, m] = date.split("-").map(Number);
    setFormOpen(false);
    setEditing(null);
    setView({ y, m });
    setSelected(date);
    setExpanded((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setFlash(id);
    window.setTimeout(() => setFlash(null), 2400);
    window.setTimeout(() => {
      cards.current[id]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 500);
  }

  async function removeEvent(event: EventCardData) {
    if (!window.confirm(`删除《${event.name}》？海报也会一并删掉。`)) return;

    const fd = new FormData();
    fd.append("id", event.id);
    await deleteEvent(fd);
  }

  function toggleFollow(id: string) {
    setFollowed((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    const fd = new FormData();
    fd.append("eventId", id);
    startTransition(() => {
      void toggleEventFollow(fd);
    });
  }

  return (
    <div className="marathon-grid">
      <aside className="marathon-side">
        <div className="cal">
          <div className="cal-head">
            <button type="button" onClick={() => shiftMonth(-1)} aria-label="上个月">
              ‹
            </button>
            <span className="cal-title">
              {view.y}.{pad2(view.m)}
            </span>
            <button type="button" onClick={() => shiftMonth(1)} aria-label="下个月">
              ›
            </button>
          </div>

          <div className="cal-week">
            {WEEK_LABELS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="cal-grid">
            {cells.map((d, i) => {
              if (d === null) return <span key={`x${i}`} className="cal-pad" />;
              const key = dayKey(view.y, view.m, d);
              const count = byDay.get(key)?.length ?? 0;
              const cls = [
                "cal-cell",
                count > 0 ? "has" : "",
                key === today ? "is-today" : "",
                key === selected ? "is-on" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button
                  type="button"
                  key={key}
                  className={cls}
                  onClick={() => setSelected((prev) => (prev === key ? null : key))}
                  aria-pressed={key === selected}
                  aria-label={`${view.m} 月 ${d} 日${count ? `，${count} 场赛事` : ""}`}
                >
                  <span className="cal-num">{d}</span>
                  {count > 0 ? (
                    <span className={count > 1 ? "cal-dot is-multi" : "cal-dot"}>
                      {count > 1 ? count : ""}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {selected ? (
            <button type="button" className="cal-clear" onClick={() => setSelected(null)}>
              显示全部赛事
            </button>
          ) : null}
        </div>
      </aside>

      <section className="marathon-main">
        <div className="m-intro">
          <p className="page-kicker">
            {index} / {sectionTitle}
          </p>
          <h1>{title}</h1>
          <p className="m-summary">{summary}</p>
          <p className="m-body">{intro}</p>
        </div>

        <div className="m-listhead">
          <span>{selected ? `${pretty(selected)} 的赛事` : "全部赛事"}</span>
          <span className="m-count">{visible.length} 场</span>
        </div>

        {visible.length === 0 ? (
          <p className="empty">这天没有安排。</p>
        ) : (
          visible.map((event) => {
            const open = expanded.includes(event.id);
            const isFollowed = followed.includes(event.id);

            return (
              <article
                key={event.id}
                className={["ev", open ? "is-open" : "", flash === event.id ? "is-new" : ""]
                  .filter(Boolean)
                  .join(" ")}
                ref={(el) => {
                  cards.current[event.id] = el;
                }}
              >
                <button
                  type="button"
                  className="ev-head"
                  onClick={() => toggleExpand(event.id)}
                  aria-expanded={open}
                >
                  <span className="ev-poster">
                    {event.hasPoster ? (
                      <img src={`/api/poster/${event.id}`} alt="" loading="lazy" />
                    ) : (
                      <span className="ev-poster-ph">{event.city}</span>
                    )}
                  </span>

                  <span className="ev-main">
                    <span className="ev-line">
                      <span className="ev-city">{event.city}</span>
                      <span className="ev-date">{pretty(event.eventDate)}</span>
                    </span>
                    <span className="ev-name">{event.name}</span>
                    <span className="ev-signup">{signupText(event)}</span>
                  </span>

                  <span className="ev-caret" aria-hidden="true" />
                </button>

                {canFollow || canEdit ? (
                  <div className="ev-tools">
                    {canFollow ? (
                      <button
                        type="button"
                        className={isFollowed ? "ev-icon ev-star is-on" : "ev-icon ev-star"}
                        onClick={() => toggleFollow(event.id)}
                        aria-pressed={isFollowed}
                        aria-label={isFollowed ? "取消关注" : "关注这场赛事"}
                        title={isFollowed ? "取消关注" : "关注"}
                      >
                        {isFollowed ? "★" : "☆"}
                      </button>
                    ) : null}

                    {canEdit ? (
                      <>
                        <button
                          type="button"
                          className="ev-icon"
                          onClick={() => setEditing(event)}
                          aria-label="编辑这场赛事"
                          title="编辑"
                        >
                          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 20h4L19 9l-4-4L4 16v4z" />
                            <path d="M13.5 6.5l4 4" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="ev-icon ev-icon-danger"
                          onClick={() => removeEvent(event)}
                          aria-label="删除这场赛事"
                          title="删除"
                        >
                          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M5 7h14" />
                            <path d="M9 7V5h6v2" />
                            <path d="M7.5 7l1 12h7l1-12" />
                          </svg>
                        </button>
                      </>
                    ) : null}
                  </div>
                ) : null}

                <div className="ev-panel">
                  <div className="ev-inner">
                    {event.intro ? <p>{event.intro}</p> : null}
                    {event.cityIntro ? <p className="ev-city-intro">{event.cityIntro}</p> : null}
                    {event.officialUrl ? (
                      <a
                        className="ev-link"
                        href={event.officialUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        官网链接 ↗
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })
        )}

        {canEdit ? (
          <button
            type="button"
            className="ev-add"
            onClick={() => setFormOpen(true)}
            aria-label="新增赛事"
          >
            <span className="ev-add-plus" aria-hidden="true" />
            <span className="ev-add-text">新增赛事</span>
          </button>
        ) : null}
      </section>

      <aside className="marathon-side">
        <div className="follow-rail">
          <h2 className="follow-title">报名赛事</h2>
          <p className="follow-note">关注过的赛事收在这里。</p>

          {followedEvents.length === 0 ? (
            <p className="follow-empty">
              {canFollow ? "还没有关注。点卡片右上角的 ☆。" : "登录之后才能把赛事收进来。"}
            </p>
          ) : (
            followedEvents.map((event) => (
              <button
                type="button"
                key={event.id}
                className="follow-item"
                onClick={() => focusEvent(event.id)}
              >
                <span className="follow-date">{pretty(event.eventDate)}</span>
                <span className="follow-name">{event.name}</span>
                <span className="follow-city">{event.city}</span>
              </button>
            ))
          )}
        </div>
      </aside>

      {formOpen || editing ? (
        <EventFormDialog
          mode={editing ? "edit" : "create"}
          initial={editing ?? undefined}
          defaultDate={selected}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}
