"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { OTPInput, type OTPStatus } from "./OTPInput";
import { OTPSuccess } from "./OTPSuccess";
import { otpThemeVars, type OTPTheme } from "./theme";

export interface OTPVerificationCardProps {
  /** Return true if the code is valid. Can be async (call your API here). */
  onVerify: (code: string) => boolean | Promise<boolean>;
  /** Called when the user asks for a new code. */
  onResend?: () => void | Promise<void>;
  onSuccess?: (code: string) => void;
  length?: number;
  mode?: "numeric" | "alphanumeric";
  /** Seconds before "Resend" becomes clickable. Default 30. */
  resendCooldown?: number;
  title?: string;
  description?: ReactNode;
  successTitle?: string;
  successDescription?: ReactNode;
  errorMessage?: string;
  theme?: OTPTheme;
  accent?: string;
  className?: string;
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function OTPVerificationCard({
  onVerify,
  onResend,
  onSuccess,
  length = 6,
  mode = "numeric",
  resendCooldown = 30,
  title = "הקלידו את קוד האימות",
  description = `שלחנו קוד בן ${length} ספרות לטלפון שלכם.`,
  successTitle = "האימות הצליח",
  successDescription = "מספר הטלפון אומת.",
  errorMessage = "הקוד שגוי. נסו שוב.",
  theme = "dark",
  accent = "#8b5cf6",
  className = "",
}: OTPVerificationCardProps) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<OTPStatus>("idle");
  const [cooldown, setCooldown] = useState(resendCooldown);
  const clearTimer = useRef<number | undefined>(undefined);
  // Bumped on every attempt and on resend, so a slow verification can't overwrite newer state.
  const attempt = useRef(0);
  const reduceMotion = useReducedMotion();

  // Resend countdown.
  useEffect(() => {
    if (cooldown <= 0 || status === "success") return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown, status]);

  useEffect(() => () => window.clearTimeout(clearTimer.current), []);

  function handleChange(next: string) {
    if (status === "error") setStatus("idle");
    window.clearTimeout(clearTimer.current);
    setCode(next);
  }

  async function handleComplete(value: string) {
    const current = ++attempt.current;
    setStatus("verifying");
    let ok = false;
    try {
      ok = await onVerify(value);
    } catch {
      ok = false;
    }
    if (current !== attempt.current) return;
    if (ok) {
      setStatus("success");
      onSuccess?.(value);
    } else {
      setStatus("error");
      // Let the shake play, then empty the slots for a fresh attempt.
      clearTimer.current = window.setTimeout(() => setCode(""), 550);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || status === "verifying") return;
    attempt.current++;
    window.clearTimeout(clearTimer.current);
    setCode("");
    setStatus("idle");
    setCooldown(resendCooldown);
    await onResend?.();
  }

  const success = status === "success";

  return (
    <div
      dir="rtl"
      style={otpThemeVars(theme, accent)}
      className={`relative w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--otp-card-border)] bg-[var(--otp-card)] px-6 py-8 text-center text-[var(--otp-text)] shadow-2xl shadow-black/20 sm:px-8 ${className}`}
    >
      <div className="relative" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {success ? (
            <OTPSuccess key="success" title={successTitle} description={successDescription} digits={code}
              before={<><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1 text-sm text-[var(--otp-muted)]">{description}</p></>} />
          ) : (
            <motion.div key="form" exit={{ opacity: 0, transition: { duration: 0 } }}>
              <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-[color-mix(in_oklab,var(--otp-accent)_16%,transparent)] text-[var(--otp-accent)]">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="4" y="10" width="16" height="11" rx="2.5" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-[var(--otp-muted)]">{description}</p>

              <OTPInput
                className="mt-7"
                value={code}
                onChange={handleChange}
                onComplete={handleComplete}
                length={length}
                mode={mode}
                status={status}
                theme={theme}
                accent={accent}
                autoFocus
              />

              {/* Both messages share one grid cell so the error shows up the instant the boxes turn red. */}
              <div className="mt-4 grid h-5 place-items-center text-sm">
                <AnimatePresence initial={false}>
                  {status === "verifying" && (
                    <motion.span
                      key="verifying"
                      className="flex items-center gap-2 text-[var(--otp-muted)] [grid-area:1/1]"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                    >
                      <motion.span
                        className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                      />
                      בודק…
                    </motion.span>
                  )}
                  {status === "error" && (
                    <motion.span
                      key="error"
                      role="alert"
                      className="text-[var(--otp-error)] [grid-area:1/1]"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                    >
                      {errorMessage}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <p className="mt-5 text-sm text-[var(--otp-muted)]">
                לא קיבלתם את הקוד?{" "}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={cooldown > 0 || status === "verifying"}
                  className="font-semibold text-[var(--otp-text)] underline-offset-4 transition-opacity hover:underline disabled:cursor-not-allowed disabled:font-medium disabled:text-[var(--otp-muted)] disabled:no-underline"
                >
                  {cooldown > 0 ? `שליחה חוזרת בעוד ${formatTime(cooldown)}` : "שלחו שוב"}
                </button>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
