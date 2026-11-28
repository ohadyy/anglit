"use client";

import { useState } from "react";
import { MEDIA_CHOICES, STATUS_LABEL, type MessageEvent } from "@/content/messageCatalog";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { useStored } from "@/lib/useStored";
import { waLink } from "@/lib/phoneAuth";

type Pick = { choice: string; mine: string; media: string; note: string };
const EMPTY: Pick = { choice: "", mine: "", media: "none", note: "" };
const field = "w-full rounded-2xl border border-line bg-white p-3 text-base leading-relaxed";

const EMOJIS = [
  "😀", "😊", "🙂", "😍", "🥳", "😎", "🤩", "😅", "🙏", "💪", "👏", "🙌", "👍", "👋", "✌️", "❤️", "💙", "💜", "🩷", "🔥", "⭐", "🌟", "🎉", "🎊", "🎁", "🏆", "🎯", "🚀", "💯", "✅", "☑️", "✔️", "❗", "❓", "⚡", "⏰", "⏳", "📅", "🗓️", "📚", "📖", "📝", "✏️", "💡", "🧠", "📈", "🎓", "🎧", "💬", "📱", "📲", "💻", "🔑", "🔒", "🔗", "👇", "👉", "👈", "👆", "➡️", "⬅️", "🕐", "📍", "💳", "🧾", "🤝", "😉", "🤗", "🥰", "😁", "🤓", "🫶", "☀️", "🌈", "🍀", "👩‍🏫", "🧑‍🎓",
];

/** Tap an emoji to copy it, then paste it into the wording. The panel stays at the top while scrolling. */
function EmojiPad() {
  const [last, setLast] = useState("");
  const pick = async (e: string) => {
    try {
      await navigator.clipboard.writeText(e);
      setLast(e);
    } catch {
      setLast("");
    }
  };
  return (
    <details open className="sticky top-2 z-10 rounded-3xl border border-line bg-white p-3 shadow-sm">
      <summary className="cursor-pointer text-sm font-bold">
        מקלדת אמוג׳ים {last && <span className="font-normal opacity-70">· הועתק {last}, אפשר להדביק</span>}
      </summary>
      <div className="mt-2 flex max-h-32 flex-wrap gap-1 overflow-y-auto" dir="ltr">
        {EMOJIS.map((e) => (
          <button key={e} type="button" onClick={() => pick(e)} className="flex size-11 items-center justify-center rounded-xl text-2xl active:bg-sunk">
            {e}
          </button>
        ))}
      </div>
    </details>
  );
}

export function MessageChooser({ events }: { events: MessageEvent[] }) {
  const [picks, setPicks] = useStored<Record<string, Pick>>(STORAGE_KEYS.adminMessages, {});
  const [copied, setCopied] = useState(false);

  const get = (id: string): Pick => ({ ...EMPTY, ...picks[id] });
  const set = (id: string, patch: Partial<Pick>) => setPicks((p) => ({ ...p, [id]: { ...EMPTY, ...p[id], ...patch } }));

  const text = events
    .map((e) => {
      const p = get(e.id);
      if (!p.choice && !p.note) return null;
      const body =
        p.choice === "mine" ? p.mine : p.choice === "current" ? e.current?.body : e.options.find((o) => o.label === p.choice)?.body;
      const media = MEDIA_CHOICES.find((m) => m.id === p.media)?.label;
      return [
        `*${e.title}*`,
        p.choice === "current" ? "נשאר כמו שהוא" : p.choice ? `נוסח (${p.choice === "mine" ? "שלי" : p.choice}):\n${body ?? ""}` : null,
        p.media !== "none" ? `מדיה: ${media}` : null,
        p.note ? `הערה: ${p.note}` : null,
      ]
        .filter(Boolean)
        .join("\n");
    })
    .filter(Boolean)
    .join("\n\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-8 flex flex-col gap-6">
      <EmojiPad />
      {events.map((e) => {
        const p = get(e.id);
        const choices = [
          ...(e.current ? [{ id: "current", label: "הנוסח הקיים", body: e.current.body, buttons: e.current.buttons }] : []),
          ...e.options.map((o) => ({ id: o.label, label: o.label, body: o.body, buttons: o.buttons })),
        ];
        return (
          <section key={e.id} className="rounded-3xl border border-line bg-white p-4">
            <h2 className="text-lg font-bold">{e.title}</h2>
            <p className="mt-1 text-sm leading-relaxed opacity-70">{e.when}</p>
            <p className={`mt-2 inline-block rounded-full border px-3 py-1 text-xs font-bold ${e.status === "live" ? "border-ok text-ok" : "border-line"}`}>
              {STATUS_LABEL[e.status]}
            </p>

            <ul className="mt-4 flex flex-col gap-3">
              {choices.map((c) => (
                <li key={c.id}>
                  <label className={`block cursor-pointer rounded-2xl border p-3 ${p.choice === c.id ? "border-fg bg-sunk" : "border-line"}`}>
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <input type="radio" name={e.id} checked={p.choice === c.id} onChange={() => set(e.id, { choice: c.id })} />
                      {c.label}
                      {c.id === "current" && e.current && (
                        <bdi dir="ltr" className="ms-auto text-xs font-normal opacity-60">
                          {e.current.template}
                        </bdi>
                      )}
                    </span>
                    <span className="mt-2 block whitespace-pre-line text-sm leading-relaxed">{c.body}</span>
                    {c.buttons && (
                      <span className="mt-2 flex flex-wrap gap-2">
                        {c.buttons.map((b) => (
                          <span key={b} className="rounded-full border border-line px-3 py-1 text-xs font-semibold">
                            {b}
                          </span>
                        ))}
                      </span>
                    )}
                  </label>
                </li>
              ))}
              <li>
                <label className={`block cursor-pointer rounded-2xl border p-3 ${p.choice === "mine" ? "border-fg bg-sunk" : "border-line"}`}>
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <input type="radio" name={e.id} checked={p.choice === "mine"} onChange={() => set(e.id, { choice: "mine" })} />
                    נוסח משלי
                  </span>
                  <textarea
                    value={p.mine}
                    onChange={(ev) => set(e.id, { choice: "mine", mine: ev.target.value })}
                    rows={4}
                    placeholder="אפשר לכתוב {{1}} במקום שבו יופיע השם"
                    className={`${field} mt-2`}
                  />
                </label>
              </li>
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">להוסיף מדיה להודעה?</span>
              {MEDIA_CHOICES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => set(e.id, { media: m.id })}
                  className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${p.media === m.id ? "border-fg bg-fg text-bg" : "border-line bg-white"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {p.media !== "none" && <p className="mt-2 text-sm opacity-70">את הקובץ עצמו שלחו לי בשיחה, ואעלה אותו לתבנית.</p>}

            <textarea
              value={p.note}
              onChange={(ev) => set(e.id, { note: ev.target.value })}
              rows={2}
              placeholder="הערה (לא חובה)"
              className={`${field} mt-3`}
            />
          </section>
        );
      })}

      <section className="rounded-3xl border border-line bg-white p-4">
        <h2 className="text-lg font-bold">סיכום</h2>
        {text ? (
          <pre className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{text}</pre>
        ) : (
          <p className="mt-2 text-sm opacity-70">בחרו נוסח באחת ההודעות והסיכום יופיע כאן.</p>
        )}
        {text && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={copy} className="min-h-11 rounded-full bg-fg px-5 text-sm font-bold text-bg">
              {copied ? "הועתק" : "העתקת הסיכום"}
            </button>
            <a href={waLink(undefined, text)} className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-bold">
              שליחה בוואטסאפ
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
