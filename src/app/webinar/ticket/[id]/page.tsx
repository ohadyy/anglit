import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { MetaEvent } from "@/components/MetaPixel";
import ReceiptPrinter from "@/components/ReceiptPrinter";
import { WebinarTicket } from "@/components/WebinarTicket";
import { downloadGuideCopy } from "@/content/guideCopy";
import { formatHebrewDate } from "@/lib/formatDate";
import { getWebinarCopy } from "@/lib/webinarCopy";
import { site } from "@/lib/site";
import { waLink } from "@/lib/phoneAuth";
import { WEBINAR } from "@/lib/webinar";

export const metadata: Metadata = { title: "הכרטיס שלכם לוובינר", robots: { index: false } };
export const dynamic = "force-dynamic";

// Cardcom sends the buyer here right after paying. There is no account, so the order id in the address is the key to the page
// (a random id nobody can guess), and the page is the ticket: the buyer can reopen it from the link or from the WhatsApp note to themselves.
export default async function WebinarTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order] = await db
    .select({
      product: orders.product,
      status: orders.status,
      buyerName: orders.buyerName,
      buyerPhone: orders.buyerPhone,
      amountAgorot: orders.amountAgorot,
      paidAt: orders.paidAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.id, id));
  if (!order || order.product !== "webinar") notFound();
  if (order.status === "failed") redirect("/webinar?error=payment#join");

  const t = await getWebinarCopy();
  const paid = order.status === "paid";
  const note = `${t.ticketNote(WEBINAR.whenLabel)} ${site.url}/webinar/ticket/${id}`;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-12 text-center sm:px-6">
      {paid && <MetaEvent name="Purchase" eventId={id} params={{ value: order.amountAgorot / 100, currency: "ILS" }} />}
      <h1 className="font-display text-4xl font-bold leading-tight text-balance">
        {paid ? <>התשלום התקבל{order.buyerName ? `, ${order.buyerName}` : ""}</> : "מאשרים את התשלום"}
      </h1>
      {paid ? (
        <>
          <WebinarTicket />
          <a
            href={`/webinar/ticket/${id}/calendar`}
            className="mt-4 inline-flex min-h-11 items-center justify-center self-center rounded-full border border-fg/25 px-6 py-3.5 font-semibold hover:bg-fg/5"
          >
            {t.ticketCalendar}
          </a>
          <p className="mt-6 leading-relaxed opacity-80">{t.ticketKeep}</p>

          <div className="mt-8 rounded-3xl border border-line bg-white p-6 text-center shadow-card">
            <p className="text-sm font-semibold opacity-70">{t.giftTitle}</p>
            <p className="mt-2 leading-relaxed">{t.giftText}</p>
            <a
              href={`/guide/${downloadGuideCopy.downloadFile}`}
              download
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-fg px-7 py-3.5 font-semibold text-bg"
            >
              {t.giftCta}
            </a>
          </div>

          <p className="mt-10 text-sm font-semibold opacity-70">{t.ticketReceiptTitle}</p>
          <div className="mt-3 flex justify-center">
            <ReceiptPrinter
              order={id.slice(-6).toUpperCase()}
              date={formatHebrewDate(order.paidAt ?? order.createdAt)}
              items={[{ name: "וובינר אמירנט", quantity: 1, price: order.amountAgorot / 100 }]}
            />
          </div>
          {order.buyerPhone && (
            <a
              href={waLink(order.buyerPhone, note)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-fg/25 px-6 py-3.5 font-semibold hover:bg-fg/5"
            >
              {t.ticketWhatsapp}
            </a>
          )}
        </>
      ) : (
        <p className="mt-5 leading-relaxed opacity-80">אישור התשלום מגיע אלינו כמה שניות אחרי שהוא הושלם. רעננו את הדף בעוד רגע.</p>
      )}
      <Link href="/webinar" className="mt-8 flex min-h-11 items-center justify-center text-sm underline opacity-70">
        לדף הוובינר
      </Link>
    </main>
  );
}
