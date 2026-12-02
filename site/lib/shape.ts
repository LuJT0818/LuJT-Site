/**
 * 把真实文本压成"形状"：每行占多少个字宽。
 *
 * 这是全站最关键的一步——未授权时，浏览器只能拿到这串数字，
 * 拿不到任何字符。所谓"看起来有字"，是前端按这串数字画出来的。
 */
const CJK =
  /[\u2e80-\u303e\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff60]/;

function charWidth(ch: string): number {
  if (/\s/.test(ch)) return 0.5;
  if (CJK.test(ch)) return 1;
  return 0.55;
}

export function toShape(
  text: string,
  opts: { maxLines?: number; lineBudget?: number } = {},
): number[] {
  const maxLines = opts.maxLines ?? 5;
  const budget = opts.lineBudget ?? 28;
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const lines: number[] = [];
  let cursor = 0;

  for (const ch of clean) {
    const w = charWidth(ch);
    if (cursor + w > budget) {
      lines.push(Math.max(2, Math.round(cursor)));
      cursor = 0;
      if (lines.length >= maxLines) break;
    }
    cursor += w;
  }

  if (lines.length < maxLines && cursor > 0) {
    lines.push(Math.max(2, Math.round(cursor)));
  }

  return lines;
}

/** 多段文本的形状，用于列表整体模糊 */
export function toShapes(texts: string[], opts?: { maxLines?: number }): number[][] {
  return texts.map((t) => toShape(t, opts));
}
