import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ApplyForm } from "./ApplyForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "申请访问" };

export default async function ApplyPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <div className="wrap auth auth-wide">
      <h1>申请访问</h1>
      <p className="sub">
        这一站不开放注册。填完递上来，站主看过后挑栏目放开；
        批下来你就用这里的邮箱和口令进来。
      </p>

      <ApplyForm />

      <p className="auth-foot">
        已经有账号了？<Link href="/login"> 去登录</Link>
      </p>
    </div>
  );
}
