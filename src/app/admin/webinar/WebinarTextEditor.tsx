"use client";

import { useState, useTransition } from "react";
import { saveWebinarText } from "./actions";

type Field = { key: string; label: string; kind: "line" | "text" | "lines"; def: string; value: string };

const input =
  "mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-base leading-relaxed outline-none focus:border-fg focus:ring-2 focus:ring-fg/15";

export function WebinarTextEditor({ fields }: { fields: Field[] }) {
  const [pending, start] = useTransition();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, f.value])));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const save = () =>
    start(async () => {
      setStatus(null);
      const res = await saveWebinarText(values);
      setStatus(res.ok ? { ok: true, text: "נשמר. הדף עודכן." } : { ok: false, text: res.error });
    });

  return (
    <>
      <div className="mt-8 flex flex-col gap-5">
        {fields.map((f) => (
          <label key={f.key} className="block rounded-3xl border border-line bg-white p-4">
            <span className="text-sm font-bold">{f.label}</span>
            {f.kind === "line" ? (
              <input value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={input} />
            ) : (
              <textarea
                value={values[f.key]}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                rows={f.kind === "lines" ? 6 : 3}
                className={input}
              />
            )}
            {values[f.key] !== f.def && (
              <button
                type="button"
                onClick={() => setValues({ ...values, [f.key]: f.def })}
                className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
              >
                חזרה לנוסח המקורי
              </button>
            )}
          </label>
        ))}
      </div>

      <div className="sticky bottom-0 mt-6 flex flex-col gap-2 border-t border-line bg-bg/95 py-3 backdrop-blur">
        <button
          type="button"
          disabled={pending}
          onClick={save}
          className="min-h-12 rounded-full bg-fg px-6 font-bold text-bg disabled:opacity-50"
        >
          {pending ? "שומר..." : "שמירה"}
        </button>
        <a href="/webinar" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4">
          לצפייה בדף
        </a>
        {status && (
          <p role="status" className={`text-center text-sm font-semibold ${status.ok ? "text-ok" : "text-warn"}`}>
            {status.text}
          </p>
        )}
      </div>
    </>
  );
}
