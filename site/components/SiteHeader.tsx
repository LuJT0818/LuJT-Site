import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { site } from "@/content/site";
import { getCurrentUser } from "@/lib/auth";
import { ThemeToggle } from "./ThemeToggle";

/**
 * 顶栏随身份变形。
 * 访客：主题 + 站名 + 申请 / 登录
 * 站主：主题 + 背景图 + 后台 + 站名 + 身份 / 退出
 * 背景图入口只给站主，访客界面里不存在这个按钮。
 */
export async function SiteHeader() {
  const user = await getCurrentUser();
  const isOwner = user?.role === "OWNER";

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-tools">
          <ThemeToggle />

          {isOwner && (
            <>
              <Link
                href="/admin/appearance"
                className="icon-btn"
                title="设置背景图片"
                aria-label="设置背景图片"
              >
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <circle cx="8.6" cy="10" r="1.4" />
                  <path d="m3.6 17 4.8-4.4 3.4 3 3.2-2.6L20.4 17" />
                </svg>
              </Link>
              <Link href="/admin" className="icon-btn" title="后台" aria-label="后台">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="3.1" />
                  <path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M18.2 5.8l-1.5 1.5M7.3 16.7l-1.5 1.5" />
                </svg>
              </Link>
            </>
          )}
        </div>

        <Link href="/" className="brand">
          {site.name}
        </Link>

        <div className="header-meta">
          {user ? (
            <>
              <span className={`status ${isOwner ? "status-owned" : "status-guest"}`}>
                {isOwner ? "站主" : user.name}
              </span>
              <form action={logoutAction}>
                <button type="submit" className="link-btn">
                  退出
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/apply" className="header-quiet">
                申请访问
              </Link>
              <Link href="/login" className="header-cta">
                登录
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
