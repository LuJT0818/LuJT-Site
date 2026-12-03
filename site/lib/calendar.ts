/** 日历用到的纯函数，客户端与服务端共用 */

export const WEEK_LABELS = ["一", "二", "三", "四", "五", "六", "日"];

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function dayKey(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 周一为一周第一天，返回 1 号前的空格数 */
export function leadingBlanks(y: number, m: number): number {
  return (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
}

export function monthCells(y: number, m: number): (number | null)[] {
  const out: (number | null)[] = Array.from({ length: leadingBlanks(y, m) }, () => null);
  for (let d = 1; d <= daysInMonth(y, m); d += 1) out.push(d);
  while (out.length % 7 !== 0) out.push(null);
  return out;
}
