/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import {
  recropBackground,
  recropCover,
  removeBackground,
  removeCover,
  uploadBackground,
  uploadCover,
} from "@/app/actions/admin";
import { SECTIONS } from "@/lib/access";
import { getCovers } from "@/lib/covers";
import { requireOwner } from "@/lib/guard";
import { getSiteBackground } from "@/lib/settings";
import { CropUpload } from "./CropUpload";

const CARD_ASPECT = 3 / 4;

const BACKGROUND_PRESETS = [
  { label: "原始比例", ratio: null },
  { label: "16 : 9", ratio: 16 / 9 },
  { label: "3 : 2", ratio: 3 / 2 },
  { label: "9 : 16", ratio: 9 / 16 },
];

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "外观" };

export default async function AppearancePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  // 同样要在查询之前判定身份
  await requireOwner();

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
          {err === "file"
            ? "只收 jpeg / png / webp / avif / gif 图片。"
            : err === "missing"
              ? "找不到这张图的原记录，请先重新上传一次。"
              : "参数不对，没保存。"}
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
            <CropUpload
              action={uploadBackground}
              aspect={null}
              maxLongEdge={2400}
              presets={BACKGROUND_PRESETS}
              safeArea
              keepOriginal
              label={background ? "换一张" : "上传"}
              hint="不锁比例：拖动图片或缩放，拖四角可改取景框；虚线是桌面与手机大致能看到的范围。"
            />

            {background?.originalPath ? (
              <CropUpload
                action={recropBackground}
                aspect={null}
                maxLongEdge={2400}
                presets={BACKGROUND_PRESETS}
                safeArea
                mode="recrop"
                originalUrl="/api/background?variant=original"
                label="重新裁剪"
                ghost
              />
            ) : null}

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
          统一裁成 3:4。未授权时下发的是按裁剪结果生成的强模糊版，原图只在授权后被读取；
          裁剪前的整张原图会留一份，方便以后重新取景。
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

                  <CropUpload
                    action={uploadCover}
                    fields={{ section: section.slug }}
                    aspect={CARD_ASPECT}
                    outputWidth={1200}
                    keepOriginal
                    label={cover ? "重传" : "上传"}
                  />

                  {cover?.originalPath ? (
                    <CropUpload
                      action={recropCover}
                      fields={{ section: section.slug }}
                      aspect={CARD_ASPECT}
                      outputWidth={1200}
                      mode="recrop"
                      originalUrl={`/api/cover/${section.slug}?variant=original`}
                      label="重新裁剪"
                      ghost
                    />
                  ) : null}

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
