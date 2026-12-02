"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 卡片带。宽度够就静止，放不下时两端才出现三角。
 * 移动端由 CSS 隐藏三角，交给原生横滑 + scroll-snap。
 */
export function CardRail({ children }: { children: React.ReactNode }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  const measure = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setOverflow(max > 4);
    setAtStart(el.scrollLeft <= 2);
    setAtEnd(el.scrollLeft >= max - 2);
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;

    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [measure]);

  function step(dir: -1 | 1) {
    const el = railRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 18;
    const distance = card ? card.offsetWidth + gap : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  }

  return (
    <div className="rail-outer">
      {overflow && (
        <button
          type="button"
          className="rail-nav rail-prev"
          onClick={() => step(-1)}
          disabled={atStart}
          aria-label="向前一组"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5 8 12l7 7" />
          </svg>
        </button>
      )}

      <div className="rail" ref={railRef}>
        {children}
      </div>

      {overflow && (
        <button
          type="button"
          className="rail-nav rail-next"
          onClick={() => step(1)}
          disabled={atEnd}
          aria-label="向后一组"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}
    </div>
  );
}
