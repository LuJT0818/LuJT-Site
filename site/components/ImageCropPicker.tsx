"use client";

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import { CropDialog } from "@/app/admin/appearance/CropUpload";

type Props = {
  /** 裁剪框比例（宽/高） */
  aspect: number;
  /** 导出宽度 */
  outputWidth: number;
  /** 已有的海报地址（编辑时显示），清除后回到空态 */
  initialPreview?: string;
  onChange: (blob: Blob | null) => void;
  hint?: string;
};

/**
 * 选图 → 裁剪 → 返回 Blob。和外观页的上传组件不同，这里不直接提交，
 * 结果交给外层表单一起提交。
 */
export function ImageCropPicker({
  aspect,
  outputWidth,
  initialPreview,
  onChange,
  hint,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const ownedPreview = useRef<string | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(initialPreview ?? null);
  const [error, setError] = useState<string | null>(null);

  function pick(file: File | null | undefined) {
    setError(null);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) {
      setError("只收 jpeg / png / webp / avif / gif");
      return;
    }
    setSrc((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
  }

  function confirm(blob: Blob) {
    const url = URL.createObjectURL(blob);
    if (src) URL.revokeObjectURL(src);
    if (ownedPreview.current) URL.revokeObjectURL(ownedPreview.current);
    ownedPreview.current = url;
    setPreview(url);
    setSrc(null);
    onChange(blob);
  }

  function cancelCrop() {
    if (src) URL.revokeObjectURL(src);
    setSrc(null);
  }

  function clear() {
    if (ownedPreview.current) {
      URL.revokeObjectURL(ownedPreview.current);
      ownedPreview.current = null;
    }
    setPreview(null);
    onChange(null);
  }

  return (
    <div className="poster-pick">
      <button
        type="button"
        className="poster-thumb"
        onClick={() => inputRef.current?.click()}
        aria-label={preview ? "重新选择海报" : "选择海报"}
      >
        {preview ? <img src={preview} alt="海报预览" /> : <span className="poster-empty">＋</span>}
      </button>

      <div className="poster-actions">
        <div className="poster-buttons">
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => inputRef.current?.click()}
          >
            {preview ? "更换图片" : "选择图片"}
          </button>
          {preview ? (
            <button type="button" className="btn-ghost btn-sm" onClick={clear}>
              移除
            </button>
          ) : null}
        </div>
        {hint ? <p className="field-hint">{hint}</p> : null}
        {error ? <p className="crop-error">{error}</p> : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="crop-input"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {src ? (
        <CropDialog
          src={src}
          aspect={aspect}
          outputWidth={outputWidth}
          busy={false}
          onCancel={cancelCrop}
          onConfirm={confirm}
        />
      ) : null}
    </div>
  );
}
