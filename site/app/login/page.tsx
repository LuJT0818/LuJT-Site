import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "登录" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/");

  const { next } = await searchParams;
  const target =
    next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <div className="wrap auth">
      <h1>登录</h1>
      <p className="sub">内容只对获授权者开放。用你的账号进来。</p>

      <LoginForm next={target} />

      <p className="auth-foot">
        还没有账号？<Link href="/apply">申请访问</Link>
        <span className="foot-sep">·</span>
        <Link href="/">回首页</Link>
      </p>
    </div>
  );
}
