import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "./auth";

/**
 * 后台守卫。
 *
 * 必须在页面/布局里"查询数据库之前"调用：Next 的流式渲染会先渲染子页面
 * 再处理 layout 的 redirect，如果子页面已经查了库，数据会随 307 的响应体下发。
 */
export async function requireOwner(nextPath = "/admin"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${nextPath}`);
  if (user.role !== "OWNER") redirect("/");
  return user;
}
