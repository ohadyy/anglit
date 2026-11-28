"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { otpThemeVars, type OTPTheme } from "./theme";

export type OTPStatus = "idle" | "verifying" | "error" | "success";

export interface OTPInputProps {
  /** Current code. Controlled. */
  value: string;
  onChange: (value: string) => void;
  /** Fires once every slot is filled. */
  onComplete?: (code: string) => void;
  /** Number of slots. Default 6. */
  length?: number;
  /** "numeric" accepts 0-9, "alphanumeric" accepts A-Z and 0-9. */
  mode?: "numeric" | "alphanumeric";
  status?: OTPStatus;
  theme?: OTPTheme;
  /** Any CSS color. Used for the focus ring, caret and filled slots. */
  accent?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Accessible label for screen readers. */
  label?: string;
  className?: string;
}

function sanitize(raw: string, mode: OTPInputProps["mode"], length: number) {
  const cleaned =
    mode === "alphanumeric" ? raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() : raw.replace(/\D/g, "");
  return cleaned.slice(0, length);
}

export function OTPInput({
  value,
  onChange,
  onComplete,
  length = 6,
  mode = "numeric",
  status = "idle",
  theme = "dark",
  accent = "#8b5cf6",
  disabled = false,
  autoFocus = false,
  label = "קוד אימות חד-פעמי",
  className = "",
}: OTPInputProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const locked = disabled || status === "verifying" || status === "success";

  // Shake the whole row when the code is rejected.
  useEffect(() => {
    if (status !== "error" || reduceMotion || !scope.current) return;
    animate(scope.current, { x: [0, -10, 10, -8, 8, -4, 4, 0] }, { duration: 0.45, ease: "easeInOut" });
  }, [status, reduceMotion, animate, scope]);

  // The input is disabled while verifying, which drops focus. Bring it back after an error.
  useEffect(() => {
    if (autoFocus && (status === "idle" || status === "error")) inputRef.current?.focus();
  }, [status, autoFocus]);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const next = sanitize(e.target.value, mode, length);
    onChange(next);
    if (next.length === length && next !== value) onComplete?.(next);
  }

  // The caret always lives at the end, so editing feels like a row of boxes.
  function keepCaretAtEnd() {
    const el = inputRef.current;
    if (el) el.setSelectionRange(el.value.length, el.value.length);
  }

  // Every digit typed gets a fresh key. Reusing keys (e.g. typing "1" again right after a
  // wrong code was cleared) would revive the old, still-exiting digit and scramble the slot.
  const [track, setTrack] = useState({ chars: "", keys: [] as number[], next: 0 });
  if (track.chars !== value) {
    let next = track.next;
    const keys = Array.from({ length }, (_, i) =>
      value[i] && value[i] === track.chars[i] && track.keys[i] !== undefined ? track.keys[i] : ++next,
    );
    setTrack({ chars: value, keys, next });
  }
  const slotKeys = track.keys;

  const activeIndex = Math.min(value.length, length - 1);

  return (
    <div
      ref={scope}
      dir="ltr"
      style={otpThemeVars(theme, accent)}
      className={`relative flex justify-center gap-2 sm:gap-3 ${className}`}
    >
      {Array.from({ length }, (_, i) => {
        const char = value[i];
        const isActive = focused && !locked && value.length < length && i === activeIndex;
        const borderColor =
          status === "error"
            ? "var(--otp-error)"
            : status === "success"
              ? "var(--otp-success)"
              : char
                ? "color-mix(in oklab, var(--otp-accent) 55%, transparent)"
                : "var(--otp-slot-border)";

        return (
          <motion.div
            key={i}
            aria-hidden="true"
            className="relative grid h-14 w-11 place-items-center rounded-xl border bg-[var(--otp-slot)] text-[var(--otp-text)] transition-colors duration-200 sm:h-16 sm:w-12"
            style={{ borderColor }}
            animate={status === "verifying" && !reduceMotion ? { opacity: [1, 0.4, 1] } : { opacity: 1 }}
            transition={
              status === "verifying"
                ? { duration: 1, repeat: Infinity, delay: i * 0.08, ease: "easeInOut" }
                : { duration: 0.2 }
            }
          >
            {isActive && (
              <motion.div
                layoutId={`${id}-ring`}
                className="pointer-events-none absolute -inset-px rounded-xl border-2 border-[var(--otp-accent)] shadow-[0_0_0_4px_color-mix(in_oklab,var(--otp-accent)_22%,transparent),0_0_24px_color-mix(in_oklab,var(--otp-accent)_35%,transparent)]"
                transition={{ type: "spring", stiffness: 520, damping: 38 }}
              />
            )}

            {/* Entering and exiting content share one grid cell, so they cross-fade in place. */}
            <AnimatePresence initial={false}>
              {char ? (
                <motion.span
                  key={slotKeys[i]}
                  className="text-2xl font-semibold tabular-nums [grid-area:1/1]"
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.6, filter: "blur(4px)" }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={
                    reduceMotion
                      ? { opacity: 0, transition: { duration: 0.12 } }
                      : {
                          opacity: 0,
                          y: -8,
                          scale: 0.85,
                          filter: "blur(4px)",
                          transition: { duration: 0.15, ease: "easeOut" },
                        }
                  }
                  transition={{ type: "spring", duration: 0.35, bounce: 0.35 }}
                >
                  {char}
                </motion.span>
              ) : isActive ? (
                <motion.span
                  key="caret"
                  className="h-6 w-0.5 rounded-full bg-[var(--otp-accent)] [grid-area:1/1]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [1, 1, 0, 0] }}
                  exit={{ opacity: 0, transition: { duration: 0.08 } }}
                  transition={{ duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
                />
              ) : null}
            </AnimatePresence>
          </motion.div>
        );
      })}

      {/* One real input sits on top of the slots: it handles typing, paste, backspace and SMS autofill. */}
      <input
        ref={inputRef}
        value={value}
        onChange={handleChange}
        onFocus={() => {
          setFocused(true);
          keepCaretAtEnd();
        }}
        onBlur={() => setFocused(false)}
        onSelect={keepCaretAtEnd}
        disabled={locked}
        autoFocus={autoFocus}
        maxLength={length}
        inputMode={mode === "numeric" ? "numeric" : "text"}
        pattern={mode === "numeric" ? "[0-9]*" : "[A-Za-z0-9]*"}
        autoComplete="one-time-code"
        autoCapitalize={mode === "alphanumeric" ? "characters" : "off"}
        spellCheck={false}
        aria-label={label}
        aria-invalid={status === "error"}
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent opacity-0 outline-none disabled:cursor-default"
      />
    </div>
  );
}
