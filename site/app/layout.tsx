import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { site } from "@/content/site";
import { getSiteBackground } from "@/lib/settings";
import { getTheme } from "@/lib/theme";

export const metadata: Metadata = {
  title: {
    default: site.name,
    template: `%s · ${site.name}`,
  },
  description: site.tagline,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f0" },
    { media: "(prefers-color-scheme: dark)", color: "#16150f" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [theme, background] = await Promise.all([getTheme(), getSiteBackground()]);

  // 背景图放在 CSS 变量里，由 body::before 铺满；夜间靠同一层的暗色蒙版压暗
  const bodyStyle = background
    ? ({
        "--site-bg": `url("/api/background?v=${background.version}")`,
      } as React.CSSProperties)
    : undefined;

  return (
    <html lang="zh-CN" data-theme={theme ?? undefined} suppressHydrationWarning>
      <body style={bodyStyle}>
        <SiteHeader />
        <main className="main">{children}</main>
        <footer className="site-footer">
          <div className="footer-inner">
            <span>{site.name}</span>
            <span>内容仅对获授权者开放</span>
            {site.icp ? (
              <a
                className="footer-icp"
                href="https://beian.miit.gov.cn"
                target="_blank"
                rel="noreferrer noopener"
              >
                {site.icp}
              </a>
            ) : null}
          </div>
        </footer>
      </body>
    </html>
  );
}
