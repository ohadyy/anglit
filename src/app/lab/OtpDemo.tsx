"use client";

import { useState } from "react";
import { OTPInput, OTPVerificationCard, type OTPStatus, type OTPTheme } from "@/components/otp";

// Demo only: the real check is the sign-in code on /sign-in
const DEMO_CODE = "1234";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const ACCENTS = [
  { name: "כחול מותג", value: "#19107F" },
  { name: "ורוד", value: "#E0409A" },
  { name: "ירוק", value: "#10b981" },
  { name: "סגול", value: "#8b5cf6" },
];

const STATES: { status: OTPStatus; label: string; value: string }[] = [
  { status: "idle", label: "הקלדה", value: "48" },
  { status: "verifying", label: "בודק", value: "482916" },
  { status: "error", label: "שגוי", value: "482916" },
  { status: "success", label: "הצליח", value: "482916" },
];

export function OtpDemo() {
  const [theme, setTheme] = useState<OTPTheme>("light");
  const [accent, setAccent] = useState(ACCENTS[1].value);
  const [runId, setRunId] = useState(0);
  const dark = theme === "dark";

  return (
    <main className={`flex min-h-dvh flex-col items-center gap-10 px-4 py-14 transition-colors duration-300 ${dark ? "bg-black text-white" : "bg-zinc-100 text-zinc-900"}`}>
      <header className="text-center">
        <p className="text-xs font-medium tracking-widest opacity-60">מעבדה · קוד אימות</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">אנימציית קוד וואטסאפ</h1>
      </header>

      <OTPVerificationCard
        key={runId}
        length={4}
        theme={theme}
        accent={accent}
        description={
          <>
            שלחנו קוד בן 4 ספרות בוואטסאפ למספר <bdi dir="ltr" className="font-medium text-[var(--otp-text)]">053-•••-2911</bdi>
          </>
        }
        onVerify={async (code) => {
          await wait(1200);
          return code === DEMO_CODE;
        }}
        onResend={() => console.log("resend")}
      />

      <div className="flex flex-col items-center gap-4 text-center text-sm opacity-80">
        <p>
          קוד לדוגמה: <code className="font-semibold">{DEMO_CODE}</code>. כל קוד אחר מציג שגיאה.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {(["light", "dark"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={`min-h-11 rounded-full border px-5 font-semibold ${theme === t ? "border-current bg-current/10" : "border-current/30"}`}
            >
              {t === "light" ? "בהיר" : "כהה"}
            </button>
          ))}
          {ACCENTS.map((a) => (
            <button
              key={a.value}
              type="button"
              onClick={() => setAccent(a.value)}
              aria-label={a.name}
              className={`size-11 rounded-full border-2 ${accent === a.value ? "border-current" : "border-transparent"}`}
              style={{ background: a.value }}
            />
          ))}
          <button type="button" onClick={() => setRunId((n) => n + 1)} className="min-h-11 rounded-full border border-current/30 px-5 font-semibold">
            מההתחלה
          </button>
        </div>
      </div>

      <section className="w-full max-w-md">
        <h2 className="mb-4 text-center text-sm font-bold opacity-70">ארבעת המצבים</h2>
        <div className="grid gap-5">
          {STATES.map((s) => (
            <div key={s.status} className="flex flex-col items-center gap-2">
              <span className="text-xs opacity-60">{s.label}</span>
              <OTPInput value={s.value} onChange={() => {}} status={s.status} theme={theme} accent={accent} />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
