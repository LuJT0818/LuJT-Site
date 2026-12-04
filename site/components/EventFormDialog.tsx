"use client";

import { useEffect, useState } from "react";
import { createEvent } from "@/app/actions/events";
import { ImageCropPicker } from "./ImageCropPicker";

const POSTER_ASPECT = 3 / 4;

type Props = {
  /** 已经选中日期时，把它预填成比赛时间 */
  defaultDate: string | null;
  onClose: () => void;
  onCreated: (id: string, date: string) => void;
};

export function EventFormDialog({ defaultDate, onClose, onCreated }: Props) {
  const [poster, setPoster] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;

    const fd = new FormData(e.currentTarget);
    if (poster) fd.append("poster", new File([poster], "poster.webp", { type: "image/webp" }));

    setPending(true);
    setError(null);
    try {
      const res = await createEvent(fd);
      if (res.ok) onCreated(res.id, res.date);
      else setError(res.error);
    } catch {
      setError("保存失败，稍后再试");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="新增赛事">
      <form className="modal-panel" onSubmit={submit}>
        <div className="modal-head">
          <strong>新增赛事</strong>
          <span className="modal-sub">保存后会同时出现在列表和日历里</span>
        </div>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="field-row">
          <label className="field">
            <span className="field-label">赛事名称</span>
            <input name="name" type="text" maxLength={80} required autoFocus />
          </label>
          <label className="field">
            <span className="field-label">地点</span>
            <input name="city" type="text" maxLength={40} required />
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-label">比赛时间</span>
            <input name="eventDate" type="date" required defaultValue={defaultDate ?? ""} />
          </label>

          <div className="field">
            <span className="field-label">报名时间（可只填一个）</span>
            <div className="date-pair">
              <input name="signupStart" type="date" aria-label="报名开始" />
              <span className="date-sep">–</span>
              <input name="signupEnd" type="date" aria-label="报名截止" />
            </div>
          </div>
        </div>

        <div className="field">
          <span className="field-label">比赛海报</span>
          <ImageCropPicker
            aspect={POSTER_ASPECT}
            outputWidth={1000}
            onChange={setPoster}
            hint="选完可以拖动和缩放，取一块 3:4 的区域。"
          />
        </div>

        <label className="field">
          <span className="field-label">详细介绍</span>
          <textarea name="intro" rows={3} maxLength={2000} />
        </label>

        <label className="field">
          <span className="field-label">城市介绍</span>
          <textarea name="cityIntro" rows={3} maxLength={2000} />
        </label>

        <label className="field">
          <span className="field-label">官网链接</span>
          <input name="officialUrl" type="url" placeholder="https://" />
        </label>

        <div className="modal-foot">
          <button type="button" className="btn-ghost btn-sm" onClick={onClose} disabled={pending}>
            取消
          </button>
          <button type="submit" className="btn btn-sm" disabled={pending}>
            {pending ? "保存中…" : "保存"}
          </button>
        </div>
      </form>
    </div>
  );
}
