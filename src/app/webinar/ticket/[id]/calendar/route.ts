import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { site } from "@/lib/site";
import { WEBINAR } from "@/lib/webinar";

// "Add to calendar" for a paid ticket: a small .ics file that opens in the phone's calendar app.
// Same key as the ticket page (the order id in the address), and only for a paid webinar order.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order] = await db.select({ product: orders.product, status: orders.status }).from(orders).where(eq(orders.id, id));
  if (!order || order.product !== "webinar" || order.status !== "paid") return new Response("Not found", { status: 404 });

  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(WEBINAR.startsAt.getTime() + WEBINAR.durationMinutes * 60 * 1000);
  const link = process.env.WEBINAR_JOIN_URL;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Anglit//Webinar//HE",
    "BEGIN:VEVENT",
    `UID:${id}@anglit`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(WEBINAR.startsAt)}`,
    `DTEND:${stamp(end)}`,
    "SUMMARY:וובינר אמירנט",
    // The join link goes into the event itself, so it opens from the calendar reminder
    ...(link ? [`LOCATION:${link}`] : []),
    `DESCRIPTION:הכרטיס שלכם: ${site.url}/webinar/ticket/${id}${link ? ` קישור לוובינר: ${link}` : ""}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:הוובינר מתחיל בעוד חצי שעה",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="anglit-webinar.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
