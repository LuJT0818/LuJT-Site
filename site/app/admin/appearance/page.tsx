/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import {
  removeBackground,
  removeCover,
  uploadBackground,
  uploadCover,
} from "@/app/actions/admin";
import { SECTIONS } from "@/lib/access";
import { getCovers } from "@/lib/covers";
import { getSiteBackground } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "外观" };

export default async function AppearancePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { ok, err } = await searchParams;
  const [background, covers] = await Promise.all([getSiteBackground(), getCovers()]);

  return (
    <>
      <header className="page-head">
        <h1>外观</h1>
        <p>整站背景与卡片封面都放在 Web 目录之外，通过接口按身份下发。</p>
      </header>

      {ok ? <p className="notice">已保存。</p> : null}
      {err ? (
        <p className="notice notice-warn">
          {err === "file" ? "只收 jpeg / png / webp / avif / gif 图片。" : "参数不对，没保存。"}
        </p>
      ) : null}

      <section className="admin-section">
        <h2 className="admin-h2">整站背景</h2>
        <p className="admin-note">
          铺满整站，叠一层米白或暗色蒙版保证文字可读。访客也看得到它，所以别放私人照片。
        </p>

        <div className="asset">
          <div className="asset-preview">
            {background ? (
              <img src={`/api/background?v=${background.version}`} alt="当前整站背景" />
            ) : (
              <span className="asset-empty">还没设背景</span>
            )}
          </div>

          <div className="asset-actions">
            <form action={uploadBackground} className="upload-row">
              <input type="file" name="file" accept="image/*" required />
              <button className="btn btn-sm" type="submit">
                {background ? "换一张" : "上传"}
              </button>
            </form>

            {background ? (
              <form action={removeBackground}>
                <button className="btn-ghost btn-sm" type="submit">
                  移除
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </section>

      <section className="admin-section">
        <h2 className="admin-h2">卡片封面</h2>
        <p className="admin-note">
          未授权时下发的是上传时生成的强模糊版，原图只在授权后被读取。
        </p>

        <div className="cover-grid">
          {SECTIONS.map((section) => {
            const cover = covers.get(section.slug);
            return (
              <div className="asset asset-card" key={section.slug}>
                <div className="asset-preview asset-preview-card">
                  {cover ? (
                    <img src={`/api/cover/${section.slug}`} alt={`${section.title}封面`} />
                  ) : (
                    <span className="asset-empty">无封面</span>
                  )}
                </div>

                <div className="asset-body">
                  <strong>{section.title}</strong>
                  <form action={uploadCover} className="upload-row">
                    <input type="hidden" name="section" value={section.slug} />
                    <input type="file" name="file" accept="image/*" required />
                    <button className="btn btn-sm" type="submit">
                      上传
                    </button>
                  </form>

                  {cover ? (
                    <form action={removeCover}>
                      <input type="hidden" name="section" value={section.slug} />
                      <button className="btn-ghost btn-sm" type="submit">
                        移除
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
