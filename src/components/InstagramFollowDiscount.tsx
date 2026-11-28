"use client";

import { useEffect, useState } from "react";
import { InstagramIcon } from "@/components/InstagramIcon";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { useStored } from "@/lib/useStored";

// "Follow us, get 10%". Instagram does not tell a website who follows an account, so this works on trust:
// the button opens our page, and once the visitor comes back (after at least a few seconds away) the discount switches on.
// The page's form sends the hidden field `igfollow`, and the server takes 10% off. Nothing here reveals a coupon code.
const AWAY_MS = 4000;

type Props = { href: string; button: string; hint: string; applied: string };

export function InstagramFollowDiscount({ href, button, hint, applied }: Props) {
  const [clickedAt, setClickedAt] = useStored<number>(STORAGE_KEYS.igFollow, 0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Back on the page after tapping the button: on a phone the page may have reloaded meanwhile, so the tap time is kept in storage
    const check = () => {
      if (clickedAt > 0 && document.visibilityState === "visible" && Date.now() - clickedAt >= AWAY_MS) setDone(true);
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [clickedAt]);

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="igfollow" value={done ? "1" : ""} />
      {done ? (
        <p role="status" className="rounded-2xl border border-ok p-3 text-center text-sm font-semibold leading-relaxed text-ok">
          {applied}
        </p>
      ) : (
        <>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setClickedAt(Date.now())}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line px-4 text-sm font-semibold hover:bg-fg/5"
          >
            <InstagramIcon className="size-5" />
            {button}
          </a>
          <p className="text-center text-xs leading-relaxed opacity-70">{hint}</p>
        </>
      )}
    </div>
  );
}
