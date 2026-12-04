"use client";

import { useEffect, useState } from "react";
import { createEvent, updateEvent } from "@/app/actions/events";
import type { EventCardData } from "@/lib/events";
import { ImageCropPicker } from "./ImageCropPicker";

const POSTER_ASPECT = 3 / 4;

type Props = {
  mode: "create" | "edit";
  /** 编辑时的原始数据 */
  initial?: EventCardData;
  /** 新增时如果已经选中日期，预填成比赛时间 */
  defaultDate: string | null;
  onClose: () => void;
  onSaved: (id: string, date: string) => void;
};

export function EventFormDialog({ mode, initial, defaultDate, onClose, onSaved }: Props) {
  const editing = mode === "edit" && Boolean(initial);

  const [poster, setPoster] = useState<Blob | null>(null);
  const [removePoster, setRemovePoster] = useState(false);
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
    if (editing && removePoster && !poster) fd.append("removePoster", "1");

    setPending(true);
    setError(null);
    try {
      const res = editing ? await updateEvent(fd) : await createEvent(fd);
      if (res.ok) onSaved(res.id, res.date);
      else setError(res.error);
    } catch {
      setError("保存失败，稍后再试");
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "编辑赛事" : "新增赛事"}
    >
      <form className="modal-panel" onSubmit={submit}>
        <div className="modal-head">
          <strong>{editing ? "编辑赛事" : "新增赛事"}</strong>
          <span className="modal-sub">
            {editing ? "保存后会同步更新列表与日历" : "保存后会同时出现在列表和日历里"}
          </span>
        </div>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        {editing && initial ? <input type="hidden" name="id" value={initial.id} /> : null}

        <div className="field-row">
          <label className="field">
            <span className="field-label">赛事名称</span>
            <input
              name="name"
              type="text"
              maxLength={80}
              required
              autoFocus
              defaultValue={initial?.name ?? ""}
            />
          </label>
          <label className="field">
            <span className="field-label">地点</span>
            <input
              name="city"
              type="text"
              maxLength={40}
              required
              defaultValue={initial?.city ?? ""}
            />
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-label">比赛时间</span>
            <input
              name="eventDate"
              type="date"
              required
              defaultValue={initial?.eventDate ?? defaultDate ?? ""}
            />
          </label>

          <div className="field">
            <span className="field-label">报名时间（可只填一个）</span>
            <div className="date-pair">
              <input
                name="signupStart"
                type="date"
                aria-label="报名开始"
                defaultValue={initial?.signupStart ?? ""}
              />
              <span className="date-sep">–</span>
              <input
                name="signupEnd"
                type="date"
                aria-label="报名截止"
                defaultValue={initial?.signupEnd ?? ""}
              />
            </div>
          </div>
        </div>

        <div className="field">
          <span className="field-label">比赛海报</span>
          <ImageCropPicker
            aspect={POSTER_ASPECT}
            outputWidth={1000}
            initialPreview={editing && initial?.hasPoster ? `/api/poster/${initial.id}` : undefined}
            onChange={(blob) => {
              setPoster(blob);
              setRemovePoster(!blob);
            }}
            hint={
              editing
                ? "换图会覆盖当前海报；选完可以拖动和缩放，取一块 3:4 的区域。"
                : "选完可以拖动和缩放，取一块 3:4 的区域。"
            }
          />
        </div>

        <label className="field">
          <span className="field-label">详细介绍</span>
          <textarea name="intro" rows={3} maxLength={2000} defaultValue={initial?.intro ?? ""} />
        </label>

        <label className="field">
          <span className="field-label">城市介绍</span>
          <textarea
            name="cityIntro"
            rows={3}
            maxLength={2000}
            defaultValue={initial?.cityIntro ?? ""}
          />
        </label>

        <label className="field">
          <span className="field-label">官网链接</span>
          <input
            name="officialUrl"
            type="url"
            placeholder="https://"
            defaultValue={initial?.officialUrl ?? ""}
          />
        </label>

        <div className="modal-foot">
          <button type="button" className="btn-ghost btn-sm" onClick={onClose} disabled={pending}>
            取消
          </button>
          <button type="submit" className="btn btn-sm" disabled={pending}>
            {pending ? "保存中…" : editing ? "保存修改" : "保存"}
          </button>
        </div>
      </form>
    </div>
  );
}
