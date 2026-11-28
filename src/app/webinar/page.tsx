import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { InstagramFollowDiscount } from "@/components/InstagramFollowDiscount";
import { site } from "@/lib/site";
import { getWebinarCopy } from "@/lib/webinarCopy";
import { sprintCopy } from "@/content/sprintCopy";
import { WEBINAR, webinarPrice } from "@/lib/webinar";
import { webinarSales } from "@/lib/webinarSales";
import { getViewer } from "@/lib/viewer";

// Seats and the price change, so this page is read fresh on each visit
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "וובינר אמירנט",
  description: "וובינר חד פעמי של כשעה עם כל מה שצריך לדעת על אמירנט: מבנה, ציון, ניהול זמן וטיפים לכל סוג שאלה.",
  // A campaign page for one date: not for search
  robots: { index: false },
};

// The whole page uses the admin look (see .admin-bg): every bg-white becomes frosted glass, so the fields are glass too
const inputClass = "min-h-12 w-full rounded-xl border border-line bg-white px-4 text-base";

// Colours for the numbered reasons and the facts strip
const NUMBER_COLORS = ["bg-[#ffc23d] text-[#2b0a3a]", "bg-[#ff6a2b] text-[#2b0a3a]", "bg-[#e93a7d] text-white"];

/** Text where a part inside [[ ]] gets the pink marker (works for any number of parts) */
const marked = (text: string) => text.split(/\[\[(.*?)\]\]/).map((part, i) => (i % 2 ? <mark key={i} className="pink">{part}</mark> : part));

/** One strip of facts that scrolls forever. Every item is a real fact from the webinar settings. */
function Ticker({ items, reverse = false, tone }: { items: string[]; reverse?: boolean; tone: string }) {
  // Written twice so the loop has no seam; the second copy is hidden from screen readers
  return (
    <div dir="ltr" className={`overflow-hidden whitespace-nowrap py-2.5 text-sm font-bold sm:text-base ${tone}`}>
      <div className={`marquee-track ${reverse ? "reverse" : ""}`}>
        {[0, 1].map((copy) => (
          <div key={copy} dir="rtl" aria-hidden={copy === 1} className="flex shrink-0 items-center">
            {items.map((item) => (
              <span key={item} className="flex items-center">
                <span className="px-5">{item}</span>
                <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-60" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function WebinarPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const [viewer, sales, t] = await Promise.all([getViewer(), webinarSales(), getWebinarCopy()]);
  const price = webinarPrice();
  const early = price === WEBINAR.earlyIls;
  const owned = viewer.owned.includes("webinar");
  // The line that pushes to act now: seats once they are few, otherwise the time left for the early price
  const urgency = !sales.open
    ? null
    : sales.seatsLeft <= WEBINAR.showSeatsAtOrBelow
      ? t.seatsLine(sales.seatsLeft)
      : early
        ? t.earlyLeft(WEBINAR.priceRisesAt.getTime() - new Date().getTime())
        : t.limitLine;

  const buyClass =
    "cta-pulse inline-flex touch-manipulation items-center justify-center rounded-full bg-[#ffc23d] px-7 py-4 text-center font-bold text-[#2b0a3a] transition-transform hover:scale-[1.03] active:scale-95";
  const facts = [
    "וובינר חי אונליין",
    `${WEBINAR.whenLabel}`,
    "כשעה של תוכן",
    `מוגבל ל-${WEBINAR.seats} משתתפים`,
    "אירוע חד פעמי",
    ...(early ? [`${WEBINAR.earlyIls} ₪ עד ${WEBINAR.earlyUntilLabel}`] : []),
  ];
  // The one action: the form in the price card (name and phone, no account). Every other button scrolls up to it.
  // Closed (full or started) shows the reason instead of a button.
  const cta = (className = "", label: string = t.cta) =>
    owned ? (
      <Link href="/account" className={`${buyClass} ${className}`}>{t.ctaOwned}</Link>
    ) : sales.open ? (
      <a href="#join" className={`${buyClass} ${className}`}>{label}</a>
    ) : (
      <p className="font-semibold text-warn">{sales.seatsLeft === 0 ? t.closedFull : t.closedOver}</p>
    );

  const offer = (
    <div className="w-full max-w-sm rounded-3xl border border-line bg-white p-8 text-center shadow-card">
      {early && (
        <p className="flex items-center justify-center gap-3 text-lg">
          <s className="text-warn tabular-nums"><span className="sr-only">מחיר אחרי {WEBINAR.priceRiseLabel} </span>{WEBINAR.laterIls} ₪</s>
          <span className="opacity-80">{t.earlyLine}</span>
        </p>
      )}
      <p className="mt-3 text-7xl font-bold tracking-tight tabular-nums text-ok">{price} ₪</p>
      <p className="mt-2 text-sm opacity-70">{t.oneTime}</p>
      {urgency && <p className="mt-4 font-semibold text-warn">{urgency}</p>}
      {sales.open && !owned ? (
        <form id="join" action="/api/webinar/create" method="POST" className="mt-8 flex scroll-mt-24 flex-col gap-3 text-start">
          {error && t.formErrors[error] && (
            <p role="alert" className="rounded-2xl border border-warn p-3 text-sm leading-relaxed text-warn">{t.formErrors[error]}</p>
          )}
          <input name="name" required maxLength={60} autoComplete="given-name" placeholder={t.formName} aria-label={t.formName} className={inputClass} />
          <input name="phone" type="tel" inputMode="tel" dir="ltr" required autoComplete="tel" placeholder={t.formPhone} aria-label={t.formPhone} className={`${inputClass} text-end`} />
          <div>
            <input name="coupon" maxLength={30} autoComplete="off" dir="ltr" placeholder={t.formCoupon} aria-label={t.formCoupon} className={`${inputClass} text-end uppercase placeholder:normal-case`} />
          </div>
          <InstagramFollowDiscount href={site.instagramUrl} button={t.igButton} hint={t.igHint} applied={t.igApplied} />
          <label className="flex items-start gap-2.5 text-sm leading-relaxed">
            <input type="checkbox" name="terms" value="on" required className="mt-1 size-4 shrink-0" />
            <span>
              קראתי ואני מסכים/ה ל<Link href="/legal/terms" className="underline">תקנון</Link> ול
              <Link href="/legal/refunds" className="underline">מדיניות הביטול והחזרים</Link>
            </span>
          </label>
          <button type="submit" className={`${buyClass} w-full`}>{t.cta}</button>
          <p className="text-center text-xs leading-relaxed opacity-70">{t.formPayNote}</p>
        </form>
      ) : (
        <div className="mt-8 flex flex-col items-center">{cta("w-full")}</div>
      )}
    </div>
  );

  return (
    <div data-theme="ink" className="admin-bg flex flex-col overflow-x-clip pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="flex flex-col">
        <div className="rise relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 pb-14 pt-32 text-center sm:px-6 sm:pt-36">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-bold sm:px-4 sm:text-sm">
            <span className="live-dot" aria-hidden="true" />
            {t.eyebrow}
          </p>
          <h1 className="font-display mt-5 text-[2.25rem] font-bold leading-[1.08] tracking-[-0.03em] text-balance sm:text-6xl">
            {marked(t.headline)}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed opacity-90">{marked(t.sub)}</p>
          <div className="mt-8 w-full max-w-sm">
            <Countdown to={WEBINAR.startsAt.getTime()} caption={t.countdownCaption} />
          </div>
          <div className="mt-8 flex w-full justify-center">{offer}</div>
        </div>
      </div>

      {/* Two strips of facts, moving in opposite directions, between the hero and the page */}
      <div aria-label={facts.join(", ")} role="group" className="-rotate-1 scale-105 overflow-hidden shadow-[0_8px_30px_rgb(14_8_82/0.35)]">
        <Ticker items={facts} tone="bg-[#ffc23d] text-[#2b0a3a]" />
        <Ticker items={facts} reverse tone="bg-[#2b0a3a] text-[#ffe3bf]" />
      </div>

      <main className="flex-1">
        <section>
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-balance sm:text-3xl">{t.whyNowTitle}</h2>
            <ul className="mt-8 flex flex-col gap-3">
              {t.whyNow.map((line, i) => (
                <li key={line} className="flex items-start gap-4 rounded-3xl border border-line bg-white p-5 text-lg leading-relaxed shadow-card">
                  <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-full text-lg font-extrabold ${NUMBER_COLORS[i % NUMBER_COLORS.length]}`}>
                    {i + 1}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-balance sm:text-3xl">{t.insideTitle}</h2>
            <ul className="mt-8 flex flex-col gap-3">
              {t.inside.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-lg leading-relaxed">
                  <svg viewBox="0 0 20 20" fill="none" className="mt-1 size-5 shrink-0 text-ok" aria-hidden="true">
                    <path d="M4 10.5l3.5 3.5L16 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="opacity-90">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-14 text-center sm:px-6">
            <div className="mx-auto w-44 overflow-hidden rounded-3xl sm:w-52">
              <Image src="/about/ohad.jpg" alt="אהד, המורה לאמירנט של Anglit" width={1086} height={1448} className="h-auto w-full object-cover" />
            </div>
            <p className="mt-3 text-sm font-semibold opacity-80">{sprintCopy.whoCaption}</p>
            <h2 className="mt-6 text-2xl font-bold text-balance sm:text-3xl">{sprintCopy.whoTitle}</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed opacity-80">{sprintCopy.whoText}</p>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-balance sm:text-3xl">{t.detailsTitle}</h2>
            <dl className="mt-8 divide-y divide-line border-y border-line">
              {t.details.map((d) => (
                <div key={d.k} className="flex justify-between gap-6 py-4">
                  <dt className="font-bold">{d.k}</dt>
                  <dd className="text-end opacity-80">{d.v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-10 flex flex-col items-center gap-3 text-center">
              {urgency && <p className="font-semibold text-warn">{urgency}</p>}
              {cta("w-full sm:w-auto sm:px-10")}
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto grid max-w-3xl gap-3 px-4 py-14 sm:grid-cols-2 sm:px-6">
            <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
              <p className="font-bold">{t.fitTitle}</p>
              <p className="mt-3 leading-relaxed opacity-80">{t.fitYes}</p>
            </div>
            <div className="rounded-3xl border border-line p-6">
              <p className="font-bold opacity-70">{t.fitNoTitle}</p>
              <p className="mt-3 leading-relaxed opacity-70">{t.fitNo}</p>
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-balance sm:text-3xl">{t.faqTitle}</h2>
            <div className="mt-8 grid gap-3">
              {t.faq.map((o) => (
                <div key={o.q} className="rounded-3xl border border-line bg-white p-6 shadow-card">
                  <p className="font-bold">{o.q}</p>
                  <p className="mt-2 leading-relaxed opacity-80">{o.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6">
            <h2 className="text-3xl font-bold text-balance sm:text-4xl">{t.finalTitle}</h2>
            {urgency && <p className="mt-4 font-semibold text-warn">{urgency}</p>}
            <div className="mt-6">{cta("w-full sm:w-auto sm:px-10")}</div>
          </div>
        </section>
      </main>

      {/* Phone: the price and the one button stay on screen */}
      {sales.open && !owned && (
        <div className="fixed inset-x-0 bottom-0 z-(--z-fab) flex items-center gap-3 border-t border-white/20 bg-[#2b0a3a]/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-mist backdrop-blur lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="text-sm opacity-70">{urgency}</p>
            <p className="text-xl font-bold tabular-nums">{price} ₪</p>
          </div>
          {cta("shrink-0 px-6 py-3.5", t.ctaShort)}
        </div>
      )}
    </div>
  );
}
