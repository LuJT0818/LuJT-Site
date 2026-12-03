import type { Metadata } from "next";
import { decideRequest, revokeGrant } from "@/app/actions/admin";
import { getSection, SECTIONS } from "@/lib/access";
import { prisma } from "@/lib/db";
import { requireOwner } from "@/lib/guard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "审批与授权" };

function fmt(date: Date): string {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export default async function AdminPage() {
  // 必须在任何查询之前：否则页面数据会随重定向的响应体下发
  await requireOwner();

  const [pending, decided, guests] = await Promise.all([
    prisma.accessRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
    }),
    prisma.accessRequest.findMany({
      where: { status: { in: ["APPROVED", "REJECTED"] } },
      orderBy: { decidedAt: "desc" },
      take: 8,
    }),
    prisma.user.findMany({
      where: { role: "GUEST" },
      include: { grants: { orderBy: { grantedAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <>
      <header className="page-head">
        <h1>审批与授权</h1>
        <p>通过申请就等于建号 + 开放勾选的栏目。随时可以单个撤销。</p>
      </header>

      <section className="admin-section">
        <h2 className="admin-h2">
          待批 <span className="count">{pending.length}</span>
        </h2>

        {pending.length === 0 ? (
          <p className="empty">没有待批的申请。</p>
        ) : (
          pending.map((request) => {
            const wanted = request.sections.split(",");
            return (
              <div className="req" key={request.id}>
                <div className="req-head">
                  <strong>{request.name}</strong>
                  <span className="req-mail">{request.email}</span>
                  <span className="req-date">{fmt(request.createdAt)}</span>
                </div>

                {request.message ? <p className="req-msg">{request.message}</p> : null}

                <div className="req-foot">
                  <form action={decideRequest} className="req-main">
                    <input type="hidden" name="id" value={request.id} />
                    <input type="hidden" name="decision" value="approve" />

                    <div className="checks">
                      {SECTIONS.filter((section) => section.grantable).map((section) => (
                        <label className="check" key={section.slug}>
                          <input
                            type="checkbox"
                            name="sections"
                            value={section.slug}
                            defaultChecked={wanted.includes(section.slug)}
                          />
                          <span>{section.title}</span>
                        </label>
                      ))}
                    </div>

                    <button className="btn btn-sm" type="submit">
                      通过并开放
                    </button>
                  </form>

                  <form action={decideRequest}>
                    <input type="hidden" name="id" value={request.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <button className="btn-ghost btn-sm" type="submit">
                      拒绝
                    </button>
                  </form>
                </div>
              </div>
            );
          })
        )}
      </section>

      <section className="admin-section">
        <h2 className="admin-h2">已授权的人</h2>

        {guests.length === 0 ? (
          <p className="empty">还没有放进来的人。</p>
        ) : (
          guests.map((guest) => (
            <div className="grantee" key={guest.id}>
              <div className="grantee-id">
                <strong>{guest.name}</strong>
                <span className="req-mail">{guest.email}</span>
              </div>

              <div className="grant-tags">
                {guest.grants.length === 0 ? (
                  <span className="req-mail">还没有任何栏目</span>
                ) : (
                  guest.grants.map((grant) => (
                    <form action={revokeGrant} className="grant-tag" key={grant.id}>
                      <input type="hidden" name="id" value={grant.id} />
                      <span>{getSection(grant.section)?.title ?? grant.section}</span>
                      <button type="submit" title="撤销这个栏目" aria-label="撤销">
                        ×
                      </button>
                    </form>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </section>

      <section className="admin-section">
        <h2 className="admin-h2">最近处理</h2>

        {decided.length === 0 ? (
          <p className="empty">还没处理过。</p>
        ) : (
          <ul className="decided">
            {decided.map((request) => (
              <li key={request.id}>
                <span className={`decided-mark ${request.status === "APPROVED" ? "is-ok" : "is-no"}`}>
                  {request.status === "APPROVED" ? "通过" : "拒绝"}
                </span>
                <span>{request.name}</span>
                <span className="req-mail">{request.email}</span>
                <span className="req-date">{request.decidedAt ? fmt(request.decidedAt) : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
