import { cookies } from "next/headers";

export const THEME_COOKIE = "lujt_theme";
export type Theme = "light" | "dark";

/**
 * 没有 cookie 时返回 null，交给 CSS 的 prefers-color-scheme 跟随系统。
 * 有 cookie 就按它钉死，避免"设了夜间、系统是日间"被系统覆盖。
 */
export async function getTheme(): Promise<Theme | null> {
  const jar = await cookies();
  const value = jar.get(THEME_COOKIE)?.value;
  return value === "dark" || value === "light" ? value : null;
}
