import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * 上传目录在 Web 根之外，任何静态路径都访问不到。
 * 线上必须用绝对路径（standalone 模式下 process.cwd() 会变），见 .env.example
 */
export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(process.cwd(), "uploads");

export function absPath(rel: string): string {
  // 防目录穿越：只允许相对路径拼接
  const clean = rel.replace(/^\/+/, "").replace(/\.\.(\/|\\)/g, "");
  return path.join(UPLOADS_DIR, clean);
}

type SaveOptions = { width: number; quality?: number };

async function encode(file: File, { width, quality = 82 }: SaveOptions): Promise<Buffer> {
  const input = Buffer.from(await file.arrayBuffer());
  return sharp(input)
    .rotate() // 按 EXIF 摆正，否则手机竖拍会躺倒
    .resize({ width, withoutEnlargement: true })
    .webp({ quality })
    .toBuffer();
}

/** 存入一张正常图，返回相对路径 */
export async function saveImage(file: File, rel: string, opts: SaveOptions): Promise<string> {
  const out = await encode(file, opts);
  const target = absPath(rel);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, out);
  return rel;
}

/**
 * 存入一张"故意看不清"的模糊版：先缩到 32px 宽再放大模糊。
 * 未授权的访客只会拿到这一张，原图永不下发。
 */
export async function saveBlurred(file: File, rel: string): Promise<string> {
  const input = Buffer.from(await file.arrayBuffer());
  const out = await sharp(input)
    .rotate()
    .resize({ width: 32 })
    .blur(6)
    .webp({ quality: 38 })
    .toBuffer();
  const target = absPath(rel);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, out);
  return rel;
}

export async function readUpload(rel: string): Promise<Buffer | null> {
  try {
    return await readFile(absPath(rel));
  } catch {
    return null;
  }
}

export async function removeUpload(rel: string | null | undefined): Promise<void> {
  if (!rel) return;
  try {
    await unlink(absPath(rel));
  } catch {
    // 文件已不在，忽略
  }
}

/** 只接受位图，别让 SVG 进来（SVG 可以带脚本） */
export function isImage(file: File | null): file is File {
  return !!file && file.size > 0 && /^image\/(jpeg|png|webp|avif|gif)$/.test(file.type);
}
