"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

type ServerAction = (formData: FormData) => Promise<void>;

type Rect = { x: number; y: number; w: number; h: number };
type Offset = { x: number; y: number };

const ZOOM_MIN = 1;
const ZOOM_MAX = 4;
const PAD = 20;
const MIN_FRAME_W = 160;
const MIN_FRAME_H = 100;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** 在舞台里按目标比例放一个尽量大的框，居中 */
function fitFrame(stageW: number, stageH: number, ratio: number): Rect {
  const availW = Math.max(MIN_FRAME_W, stageW - PAD * 2);
  const availH = Math.max(MIN_FRAME_H, stageH - PAD * 2);
  const safe = ratio > 0 ? ratio : 1;

  let w = availW;
  let h = w / safe;
  if (h > availH) {
    h = availH;
    w = h * safe;
  }
  return { x: (stageW - w) / 2, y: (stageH - h) / 2, w, h };
}

/** 舞台变小或窗口变化时把框收回可用范围 */
function clampFrame(rect: Rect, stage: { w: number; h: number }): Rect {
  if (!stage.w || !stage.h) return rect;
  const w = Math.min(rect.w, Math.max(MIN_FRAME_W, stage.w - PAD * 2));
  const h = Math.min(rect.h, Math.max(MIN_FRAME_H, stage.h - PAD * 2));
  const x = clamp(rect.x, 0, Math.max(0, stage.w - w));
  const y = clamp(rect.y, 0, Math.max(0, stage.h - h));
  return { x, y, w, h };
}

/** 自由比例下拖四角改框，始终留最小尺寸并限制在舞台内 */
function resizeFrame(rect: Rect, corner: string, dx: number, dy: number, stage: { w: number; h: number }): Rect {
  let x1 = rect.x;
  let y1 = rect.y;
  let x2 = rect.x + rect.w;
  let y2 = rect.y + rect.h;

  if (corner.includes("w")) x1 = clamp(rect.x + dx, 0, x2 - MIN_FRAME_W);
  if (corner.includes("e")) x2 = clamp(rect.x + rect.w + dx, x1 + MIN_FRAME_W, stage.w);
  if (corner.includes("n")) y1 = clamp(rect.y + dy, 0, y2 - MIN_FRAME_H);
  if (corner.includes("s")) y2 = clamp(rect.y + rect.h + dy, y1 + MIN_FRAME_H, stage.h);

  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
      type,
      quality,
    );
  });
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return await createImageBitmap(file);
  }
}

/** 把原图缩到长边上限再上传，避免手机原图撑爆 16mb 的表单上限 */
async function downscale(file: File, maxEdge: number): Promise<Blob> {
  const bitmap = await loadBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, w, h);

    return await toBlob(canvas, "image/webp", 0.88);
  } finally {
    bitmap.close();
  }
}

type Preset = { label: string; ratio: number | null };

type Props = {
  action: ServerAction;
  /** 随表单一起提交的固定字段，例如 section */
  fields?: Record<string, string>;
  /** 固定宽高比（宽/高）；null 表示不锁比例，可拖四角自由取景 */
  aspect: number | null;
  /** 固定输出宽度 */
  outputWidth?: number;
  /** 不锁比例时的长边上限 */
  maxLongEdge?: number;
  /** 不锁比例时提供的快捷比例 */
  presets?: Preset[];
  /** 显示桌面 / 手机安全区提示 */
  safeArea?: boolean;
  /** 上传时同时保留原图，供以后重新裁剪 */
  keepOriginal?: boolean;
  /** recrop 模式：从鉴权接口取原图，不提供选文件入口 */
  mode?: "upload" | "recrop";
  originalUrl?: string;
  label: string;
  ghost?: boolean;
  hint?: string;
};

export function CropUpload({
  action,
  fields,
  aspect,
  outputWidth,
  maxLongEdge,
  presets,
  safeArea,
  keepOriginal,
  mode = "upload",
  originalUrl,
  label,
  ghost,
  hint,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const objectUrls = useRef<string[]>([]);
  const [src, setSrc] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const remember = useCallback((url: string) => {
    objectUrls.current.push(url);
    return url;
  }, []);

  useEffect(
    () => () => {
      for (const url of objectUrls.current) URL.revokeObjectURL(url);
    },
    [],
  );

  function openFile(file: File | null | undefined) {
    setError(null);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) {
      setError("只收 jpeg / png / webp / avif / gif 图片");
      return;
    }
    setOriginalFile(file);
    setSrc(remember(URL.createObjectURL(file)));
  }

  async function loadOriginal() {
    if (!originalUrl) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(originalUrl, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      setOriginalFile(null);
      setSrc(remember(URL.createObjectURL(blob)));
    } catch {
      setError("取原图失败：这张图可能没有保留原图");
    } finally {
      setLoading(false);
    }
  }

  async function submit(blob: Blob) {
    const fd = new FormData();
    for (const [key, value] of Object.entries(fields ?? {})) fd.append(key, value);
    fd.append("file", new File([blob], "crop.webp", { type: "image/webp" }));

    if (keepOriginal && originalFile) {
      try {
        const big = await downscale(originalFile, 3200);
        fd.append("original", new File([big], "original.webp", { type: "image/webp" }));
      } catch {
        // 原图处理失败不阻塞主流程：服务端会保留已有的原图
      }
    }

    setSrc(null);
    startTransition(() => {
      void action(fd);
    });
  }

  const busy = pending || loading;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="crop-input"
        onChange={(e) => {
          openFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="crop-actions">
        {mode === "upload" ? (
          <button
            type="button"
            className={ghost ? "btn-ghost btn-sm" : "btn btn-sm"}
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            {pending ? "上传中…" : label}
          </button>
        ) : (
          <button
            type="button"
            className={ghost ? "btn-ghost btn-sm" : "btn btn-sm"}
            onClick={loadOriginal}
            disabled={busy}
          >
            {loading ? "取原图…" : label}
          </button>
        )}
      </div>

      {hint ? <p className="field-hint">{hint}</p> : null}
      {error && !src ? <p className="crop-error">{error}</p> : null}

      {src ? (
        <CropDialog
          src={src}
          aspect={aspect}
          outputWidth={outputWidth}
          maxLongEdge={maxLongEdge}
          presets={presets}
          safeArea={safeArea}
          busy={pending}
          onCancel={() => setSrc(null)}
          onConfirm={submit}
        />
      ) : null}
    </>
  );
}

type DialogProps = {
  src: string;
  aspect: number | null;
  outputWidth?: number;
  maxLongEdge?: number;
  presets?: Preset[];
  safeArea?: boolean;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
};

export function CropDialog({
  src,
  aspect,
  outputWidth,
  maxLongEdge,
  presets,
  safeArea,
  busy,
  onCancel,
  onConfirm,
}: DialogProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<
    | { mode: "move"; sx: number; sy: number; ox: number; oy: number }
    | { mode: "corner"; corner: string; sx: number; sy: number; rect: Rect }
    | { mode: "pinch"; dist: number; zoom: number }
    | null
  >(null);

  const [nat, setNat] = useState({ w: 0, h: 0 });
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [frameState, setFrameState] = useState<Rect | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offState, setOffState] = useState<Offset | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      imgRef.current = im;
      setNat({ w: im.naturalWidth, h: im.naturalHeight });
    };
    im.onerror = () => setError("图片读不出来，换一张试试");
    im.src = src;

    return () => {
      im.onload = null;
      imgRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      setStage({ w: rect.width, h: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 弹层打开时锁住页面滚动，避免拖动时背景跟着动
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // 框和偏移都用派生值算，不用 effect 回写 state（避免级联渲染）
  const frame = useMemo(() => {
    if (!stage.w || !stage.h || !nat.w) return frameState;
    const base = frameState ?? fitFrame(stage.w, stage.h, aspect ?? nat.w / nat.h);
    return clampFrame(base, stage);
  }, [frameState, stage, nat, aspect]);

  const geom = useMemo(() => {
    if (!frame || !nat.w) return null;
    const base = Math.max(frame.w / nat.w, frame.h / nat.h);
    return { base, dispW: nat.w * base * zoom, dispH: nat.h * base * zoom };
  }, [frame, nat, zoom]);

  const off = useMemo<Offset>(() => {
    if (!frame || !geom) return { x: 0, y: 0 };
    const raw = offState ?? {
      x: (frame.w - geom.dispW) / 2,
      y: (frame.h - geom.dispH) / 2,
    };
    return {
      x: clamp(raw.x, Math.min(0, frame.w - geom.dispW), 0),
      y: clamp(raw.y, Math.min(0, frame.h - geom.dispH), 0),
    };
  }, [frame, geom, offState]);

  const applyZoom = useCallback(
    (next: number) => {
      if (!frame || !geom) return;
      const z = clamp(next, ZOOM_MIN, ZOOM_MAX);
      const ax = frame.w / 2;
      const ay = frame.h / 2;
      const rx = (ax - off.x) / geom.dispW;
      const ry = (ay - off.y) / geom.dispH;
      const baseW = geom.dispW / zoom;
      const baseH = geom.dispH / zoom;

      setZoom(z);
      setOffState({ x: ax - rx * baseW * z, y: ay - ry * baseH * z });
    },
    [frame, geom, off, zoom],
  );

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      applyZoom(zoom * Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [applyZoom, zoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  function applyPreset(ratio: number | null) {
    if (!stage.w || !stage.h || !nat.w) return;
    setFrameState(fitFrame(stage.w, stage.h, ratio ?? nat.w / nat.h));
    setZoom(1);
    setOffState(null);
  }

  function onDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!frame) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size >= 2) {
      const [a, b] = Array.from(pointers.current.values());
      gesture.current = {
        mode: "pinch",
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        zoom,
      };
      return;
    }

    const corner = (e.target as HTMLElement).dataset.handle;
    gesture.current = corner
      ? { mode: "corner", corner, sx: e.clientX, sy: e.clientY, rect: frame }
      : { mode: "move", sx: e.clientX, sy: e.clientY, ox: off.x, oy: off.y };
  }

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const g = gesture.current;
    if (!g || !frame) return;

    if (g.mode === "pinch") {
      if (pointers.current.size < 2) return;
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      applyZoom(g.zoom * (dist / Math.max(1, g.dist)));
      return;
    }

    if (g.mode === "move") {
      setOffState({ x: g.ox + (e.clientX - g.sx), y: g.oy + (e.clientY - g.sy) });
      return;
    }

    setFrameState(resizeFrame(g.rect, g.corner, e.clientX - g.sx, e.clientY - g.sy, stage));
  }

  function onUp(e: React.PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 1) {
      const [p] = Array.from(pointers.current.values());
      gesture.current = { mode: "move", sx: p.x, sy: p.y, ox: off.x, oy: off.y };
    } else if (pointers.current.size === 0) {
      gesture.current = null;
    }
  }

  async function confirm() {
    const img = imgRef.current;
    if (!img || !frame || !geom) return;

    setExporting(true);
    setError(null);
    try {
      const scale = geom.dispW / nat.w;
      const sx = clamp(-off.x / scale, 0, Math.max(0, nat.w - 1));
      const sy = clamp(-off.y / scale, 0, Math.max(0, nat.h - 1));
      const sw = clamp(frame.w / scale, 1, nat.w - sx);
      const sh = clamp(frame.h / scale, 1, nat.h - sy);

      let outW = Math.round(outputWidth ?? maxLongEdge ?? 1600);
      let outH = Math.round(outW * (frame.h / frame.w));

      if (maxLongEdge) {
        const long = Math.max(outW, outH);
        if (long > maxLongEdge) {
          const k = maxLongEdge / long;
          outW = Math.round(outW * k);
          outH = Math.round(outH * k);
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, outW);
      canvas.height = Math.max(1, outH);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

      const blob = await toBlob(canvas, "image/webp", 0.9);
      onConfirm(blob);
    } catch {
      setError("导出失败，换张图或换个浏览器再试");
    } finally {
      setExporting(false);
    }
  }

  const working = exporting || busy;

  return (
    <div className="crop-overlay" role="dialog" aria-modal="true" aria-label="裁剪图片">
      <div className="crop-panel">
        <div className="crop-head">
          <strong>调整取景</strong>
          <span className="crop-sub">
            {aspect
              ? "框的比例是固定的：拖动图片或缩放，决定保留哪一块"
              : "拖动图片或缩放；拖四角可以改取景框比例"}
          </span>
        </div>

        <div
          className="crop-stage"
          ref={stageRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {frame && geom ? (
            <>
              <img
                src={src}
                alt=""
                draggable={false}
                className="crop-img"
                style={{
                  left: frame.x + off.x,
                  top: frame.y + off.y,
                  width: geom.dispW,
                  height: geom.dispH,
                }}
              />
              <div
                className="crop-frame"
                style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h }}
              >
                <span className="crop-grid" />
                {safeArea ? <SafeAreas w={frame.w} h={frame.h} /> : null}
                {aspect === null
                  ? ["nw", "ne", "sw", "se"].map((corner) => (
                      <span key={corner} className="crop-handle" data-handle={corner} />
                    ))
                  : null}
              </div>
            </>
          ) : (
            <span className="crop-loading">{error ?? "读取图片…"}</span>
          )}
        </div>

        <div className="crop-tools">
          <label className="crop-zoom">
            <span>缩放</span>
            <input
              type="range"
              min={ZOOM_MIN}
              max={ZOOM_MAX}
              step={0.01}
              value={zoom}
              onChange={(e) => applyZoom(Number(e.target.value))}
            />
          </label>

          {presets?.length ? (
            <div className="crop-presets">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => applyPreset(preset.ratio)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {error && frame ? <p className="crop-error">{error}</p> : null}

        <div className="crop-foot">
          <button type="button" className="btn-ghost btn-sm" onClick={onCancel} disabled={working}>
            取消
          </button>
          <button type="button" className="btn btn-sm" onClick={confirm} disabled={working || !frame}>
            {working ? "处理中…" : "用这块区域"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SafeAreas({ w, h }: { w: number; h: number }) {
  const deskW = Math.min(w, (h * 16) / 9);
  const deskH = (deskW * 9) / 16;
  const phoneH = Math.min(h, (w * 16) / 9);
  const phoneW = (phoneH * 9) / 16;

  return (
    <>
      <span
        className="crop-safe"
        style={{ left: (w - deskW) / 2, top: (h - deskH) / 2, width: deskW, height: deskH }}
      >
        <em>桌面</em>
      </span>
      <span
        className="crop-safe crop-safe-phone"
        style={{ left: (w - phoneW) / 2, top: (h - phoneH) / 2, width: phoneW, height: phoneH }}
      >
        <em>手机</em>
      </span>
    </>
  );
}
