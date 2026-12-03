import Link from "next/link";
import { requireOwner } from "@/lib/guard";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();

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
