"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

// Timeline of the merge (seconds), taken frame by frame from the reference video:
// 0-0.3 digits fade and the boxes close up, 0.3-0.7 they slide into one fanned stack, 0.7-1 the stack turns
// green and becomes one box, then a dot grows into the check, then the old text blurs away and the new text fades in.
const MERGE = { duration: 0.5, times: [0, 0.3, 0.7, 0.9, 1], ease: "easeInOut" as const };
const BOX_W = 44;
const STEP = BOX_W + 8;

/**
 * The "verified" state. With `digits` the typed boxes stay in place and merge into one box that turns
 * into a green check; `before` is the text that was on screen, which blurs out as the new title fades in.
 * Without `digits` it is just the check drawing itself.
 */
export function OTPSuccess({ title, description, digits, before }: { title: string; description?: ReactNode; digits?: string; before?: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const merge = !!digits && !reduceMotion;
  const textDelay = merge ? 0.95 : 0;
  const checkDelay = merge ? 0.4 : 0.05;

  return (
    <motion.div
      initial={reduceMotion ? { opacity: 0 } : merge ? false : { opacity: 0, scale: 0.92, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className="flex flex-col items-center"
    >
      {/* Old text and new text share one cell, so nothing jumps */}
      <div className="grid w-full place-items-center [&>*]:[grid-area:1/1]">
        {merge && before && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 1, filter: "blur(0px)" }}
            animate={{ opacity: 0, filter: "blur(8px)" }}
            transition={{ duration: 0.3, delay: 0.75, ease: "easeOut" }}
          >
            {before}
          </motion.div>
        )}
        <motion.div
          className="text-center"
          initial={merge ? { opacity: 0, filter: "blur(6px)" } : false}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.45, delay: textDelay }}
        >
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="mt-1 text-sm text-[var(--otp-muted)]">{description}</p>}
        </motion.div>
      </div>

      <div className="relative mt-7 grid h-16 w-16 place-items-center">
        {/* The typed digit boxes close up, fan into a stack, then give way to the check box */}
        {merge && (
          <div dir="ltr" aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-0">
            {[...digits!].map((d, i) => {
              const off = i - (digits!.length - 1) / 2;
              return (
                <motion.span
                  key={i}
                  className="absolute grid h-14 place-items-center rounded-xl border bg-[var(--otp-slot)] text-2xl font-semibold"
                  style={{ width: BOX_W, left: -BOX_W / 2, top: -28 }}
                  initial={{ x: 0, rotate: 0, opacity: 1, borderColor: "var(--otp-slot-border)" }}
                  animate={{
                    x: [off * STEP, off * 8, off * 3, 0, 0],
                    rotate: [0, 0, off * 5, 0, 0],
                    opacity: [1, 1, 1, 1, 0],
                    borderColor: [
                      "var(--otp-slot-border)",
                      "var(--otp-accent)",
                      "var(--otp-accent)",
                      "var(--otp-success)",
                      "var(--otp-success)",
                    ],
                  }}
                  transition={MERGE}
                >
                  <motion.span initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    {d}
                  </motion.span>
                </motion.span>
              );
            })}
          </div>
        )}
        {!reduceMotion && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-[var(--otp-success)]"
            initial={{ scale: 1, opacity: 0.55 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 1.1, delay: merge ? 0.65 : 0.3, ease: "easeOut" }}
          />
        )}
        <motion.div
          className="relative grid h-16 w-16 place-items-center rounded-2xl border-2 border-[var(--otp-success)] bg-[color-mix(in_oklab,var(--otp-success)_14%,transparent)] shadow-[0_8px_24px_-6px_color-mix(in_oklab,var(--otp-success)_45%,transparent)]"
          initial={reduceMotion ? false : { scale: 0.5, rotate: -10, opacity: merge ? 0 : 1 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 20, delay: checkDelay }}
        >
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" aria-hidden="true">
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="var(--otp-success)"
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, delay: merge ? 0.5 : 0.25, ease: "easeOut" }}
            />
          </svg>
        </motion.div>
      </div>
    </motion.div>
  );
}
