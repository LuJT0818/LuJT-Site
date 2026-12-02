"use client";

import { useActionState } from "react";
import { applyAction, type ApplyState } from "@/app/actions/apply";

const CHOICES = [
  { slug: "interests", label: "兴趣爱好" },
  { slug: "timeline", label: "成长时间线" },
  { slug: "thoughts", label: "胡思乱想" },
];

export function ApplyForm() {
  const [state, formAction, pending] = useActionState<ApplyState, FormData>(applyAction, {});

  if (state.done) {
    return (
      <div className="apply-done">
        <h2>递上去了</h2>
        <p>
          站主看到后会挑栏目放开。批下来你就能用这个邮箱和刚才设的口令登录，
          不用等通知——过一两天来试试即可。
        </p>
      </div>
    );
  }

  return (
    <form action={formAction}>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}

      <div className="field-row">
        <label className="field">
          <span className="field-label">邮箱</span>
          <input
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">怎么称呼你</span>
          <input name="name" type="text" maxLength={24} required />
        </label>
      </div>

      <label className="field">
        <span className="field-label">设一个口令（至少 8 位，批准后用它登录）</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>

      <fieldset className="field">
        <legend className="field-label">想看哪些栏目</legend>
        <div className="checks">
          {CHOICES.map((choice) => (
            <label className="check" key={choice.slug}>
              <input type="checkbox" name="sections" value={choice.slug} />
              <span>{choice.label}</span>
            </label>
          ))}
        </div>
        <p className="field-hint">私人信息那一栏不对外，选不了。</p>
      </fieldset>

      <label className="field">
        <span className="field-label">留言（可选）</span>
        <textarea name="message" rows={3} maxLength={300} />
      </label>

      <button className="btn" type="submit" disabled={pending}>
        {pending ? "提交中…" : "递申请"}
      </button>
    </form>
  );
}
