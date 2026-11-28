"use client";

import { useEffect, useRef, useState } from "react";
import { OTPInput, OTPSuccess, otpThemeVars, type OTPStatus } from "@/components/otp";

const RESEND_SECONDS = 45;

/** The second step of sign-in and sign-up: type the 4-digit code that arrived on WhatsApp. It checks itself on the fourth digit. */
export function OtpStep({
  phone,
  onVerify,
  onDone,
  onResend,
  onBack,
}: {
  phone: string;
  /** Returns a Hebrew error to show, or null when it worked */
  onVerify: (code: string) => Promise<string | null>;
  /** Called once the success animation has played: go on to the next page */
  onDone: () => void;
  onResend: () => Promise<string | null>;
  onBack: () => void;
}) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<OTPStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const clearTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  useEffect(() => () => window.clearTimeout(clearTimer.current), []);

  function change(next: string) {
    if (status === "error") setStatus("idle");
    window.clearTimeout(clearTimer.current);
    setCode(next);
  }

  async function complete(value: string) {
    setError(null);
    setStatus("verifying");
    const err = await onVerify(value);
    if (err) {
      setError(err);
      setStatus("error");
      // Let the shake play, then empty the boxes for a fresh try
      clearTimer.current = window.setTimeout(() => setCode(""), 550);
    } else {
      setStatus("success");
      clearTimer.current = window.setTimeout(onDone, 1900);
    }
  }

  async function resend() {
    setError(null);
    const err = await onResend();
    if (err) setError(err);
    else {
      setWait(RESEND_SECONDS);
      setCode("");
      setStatus("idle");
    }
  }

  const intro = (
    <p className="text-center text-sm leading-relaxed opacity-70">
      שלחנו קוד בוואטסאפ למספר <bdi dir="ltr">{phone}</bdi>. הוא תקף לשתי דקות.
    </p>
  );

  if (status === "success") {
    return (
      <div style={otpThemeVars("light", "#E0409A")} className="mt-6 py-4 text-center" aria-live="polite">
        <OTPSuccess title="האימות הצליח" description="מעבירים אתכם הלאה" digits={code} before={intro} />
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-4">
      {intro}
      <OTPInput length={4} value={code} onChange={change} onComplete={complete} status={status} theme="light" accent="#E0409A" autoFocus />
      <p role="alert" className="min-h-5 text-center text-sm text-warn">
        {error}
      </p>
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={onBack} className="min-h-11 underline underline-offset-4">
          מספר אחר
        </button>
        <button type="button" onClick={resend} disabled={wait > 0} className="min-h-11 underline underline-offset-4 disabled:no-underline disabled:opacity-50">
          {wait > 0 ? `שליחה חוזרת בעוד ${wait}` : "שלחו לי קוד חדש"}
        </button>
      </div>
    </div>
  );
}
