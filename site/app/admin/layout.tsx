import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "OWNER") redirect("/");

  return (
    <div className="wrap admin">
      <nav className="admin-nav">
        <Link href="/admin">审批与授权</Link>
        <Link href="/admin/appearance">外观</Link>
        <Link href="/" className="admin-nav-back">
          回站
        </Link>
      </nav>
      {children}
    </div>
  );
}
