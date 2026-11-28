"use client";

import { useSyncExternalStore } from "react";

// A live countdown to a moment in time. The server renders dashes (it has no clock the visitor shares),
// and the numbers start ticking as soon as the page is in the browser.
// The seconds box pulses on every tick.
const subscribe = (tick: () => void) => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
};
const nowInSeconds = () => Math.floor(Date.now() / 1000);

const UNITS = [
  { label: "ימים", size: 86400, mod: Infinity },
  { label: "שעות", size: 3600, mod: 24 },
  { label: "דקות", size: 60, mod: 60 },
  { label: "שניות", size: 1, mod: 60 },
];

export function Countdown({ to, caption }: { to: number; caption: string }) {
  const now = useSyncExternalStore(subscribe, nowInSeconds, () => 0);
  const left = now === 0 ? null : Math.floor(to / 1000) - now;
  if (left !== null && left <= 0) return null;

  return (
    <div className="w-full">
      <p className="text-sm font-semibold opacity-90">{caption}</p>
      {/* dir="ltr": days on the left, seconds on the right, the way a clock reads */}
      <div role="timer" dir="ltr" aria-label={caption} className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
        {UNITS.map((u) => (
          <div
            key={u.label}
            className={`rounded-2xl border border-line bg-white px-1 py-3 shadow-card sm:py-4 ${u.size === 1 ? "tick-box" : ""}`}
          >
            <p className="text-4xl font-bold leading-none tabular-nums sm:text-5xl">
              {left === null ? "--" : String(Math.floor(left / u.size) % u.mod).padStart(2, "0")}
            </p>
            <p className="mt-2 text-xs font-semibold opacity-80 sm:text-sm">{u.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
