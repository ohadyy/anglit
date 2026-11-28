import { WEBINAR } from "@/lib/webinar";

// The buyer's webinar ticket: when it is, and the link to join. Shown on the payment confirmation and in the account.
// The link comes from WEBINAR_JOIN_URL (set in Vercel), so it is not in the code. It is hidden once the webinar is over.
export function WebinarTicket() {
  if (new Date().getTime() > WEBINAR.startsAt.getTime() + 3 * 60 * 60 * 1000) return null;
  const link = process.env.WEBINAR_JOIN_URL;
  return (
    <div className="account-enter mt-8 rounded-3xl border border-line bg-white p-6 text-center shadow-card">
      <p className="text-sm font-semibold opacity-70">הכרטיס שלכם לוובינר</p>
      <p className="font-display mt-2 text-2xl font-bold text-balance">{WEBINAR.whenLabel}</p>
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-fg px-7 py-3.5 font-semibold text-bg"
        >
          לקישור לוובינר
        </a>
      ) : (
        <p className="mt-3 text-sm opacity-70">הקישור לוובינר יופיע כאן לפני תחילתו.</p>
      )}
    </div>
  );
}
