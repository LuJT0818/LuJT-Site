/**
 * 未授权内容的"轮廓"渲染器。
 *
 * 它只接收每行的字数，自行按确定性伪随机切成若干"词块"，再交给 CSS 模糊。
 * 注意：这里没有任何真实字符，DOM 里也不会有——这是刻意的。
 */
function mulberry32(seed: number) {
  return function next() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 把一行字切成若干词块宽度，模拟中文词与标点的停顿 */
function segment(chars: number, lineIndex: number): number[] {
  const rnd = mulberry32((lineIndex + 1) * 2654435761 + chars * 31);
  const out: number[] = [];
  let left = Math.max(1, Math.round(chars));

  while (left > 0) {
    const width = Math.min(left, 2 + Math.floor(rnd() * 4));
    out.push(width);
    left -= width;
  }
  return out;
}

export function BlurredLines({
  lines,
  className,
}: {
  lines: number[];
  className?: string;
}) {
  if (lines.length === 0) return null;

  const basis = Math.max(24, ...lines);

  return (
    <div className={className ? `blurred ${className}` : "blurred"} aria-hidden="true">
      {lines.map((chars, i) => (
        <span className="blurred-line" key={i}>
          {segment(chars, i).map((width, j) => (
            <span
              className="blurred-word"
              key={j}
              style={{ width: `${(width / basis) * 100}%` }}
            />
          ))}
        </span>
      ))}
    </div>
  );
}

/** 一段被锁住的文字：轮廓 + 一句说明 */
export function LockedText({
  lines,
  hint = "登录并获授权后可读",
}: {
  lines: number[];
  hint?: string;
}) {
  return (
    <div className="locked">
      <BlurredLines lines={lines} />
      <p className="locked-hint">{hint}</p>
    </div>
  );
}
