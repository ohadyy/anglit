import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { createLowProfile } from "@/lib/cardcom";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { couponAgorot } from "@/lib/coupons";
import { contactLines, notify } from "@/lib/ntfy";
import { isValidIlPhone, normalizePhone } from "@/lib/phoneAuth";
import { webinarPrice } from "@/lib/webinar";
import { webinarSales } from "@/lib/webinarSales";

// Buying the webinar needs only a name and a phone number, no account. If the buyer happens to be signed in,
// the order is linked to their account (so it counts for the loyalty price); otherwise the name and phone stay on the order.
export async function POST(request: Request) {
  const form = await request.formData();
  const name = (form.get("name")?.toString() ?? "").trim().slice(0, 60);
  const rawPhone = form.get("phone")?.toString() ?? "";
  const back = (error?: string) =>
    NextResponse.redirect(new URL(error ? `/webinar?error=${error}#join` : "/webinar", request.url), { status: 303 });

  if (!name) return back("name");
  if (!isValidIlPhone(rawPhone)) return back("phone");
  if (form.get("terms") !== "on") return back("terms");
  if (!(await webinarSales()).open) return back();

  const phone = normalizePhone(rawPhone);
  // One ticket per phone number: someone who already paid goes straight back to their ticket
  const [ticket] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.product, "webinar"), eq(orders.status, "paid"), eq(orders.buyerPhone, phone)))
    .limit(1);
  if (ticket) return NextResponse.redirect(new URL(`/webinar/ticket/${ticket.id}`, request.url), { status: 303 });

  // An optional code: one that does not exist stops here with a message, instead of charging full price silently
  const code = (form.get("coupon")?.toString() ?? "").trim();
  const discounted = code ? await couponAgorot(code, webinarPrice()) : null;
  if (code && discounted === null) return back("coupon");
  // Whoever tapped the Instagram button and came back gets 10% off. We trust that they followed: Instagram cannot tell a website.
  const followed = form.get("igfollow") === "1" ? Math.round(webinarPrice() * 90) : null;

  const session = await auth.api.getSession({ headers: await headers() });
  // The two discounts do not add up: the buyer gets the lower price of the two
  const amountAgorot = Math.min(discounted ?? Infinity, followed ?? Infinity, webinarPrice() * 100);
  const origin = new URL(request.url).origin;

  const [order] = await db
    .insert(orders)
    .values({ userId: session?.user.id ?? null, buyerName: name, buyerPhone: phone, amountAgorot, product: "webinar", termsAcceptedAt: new Date() })
    .returning();

  // The buyer is about to enter a card: if they drop there, this is the number to call
  await notify("Checkout started - Anglit", [...contactLines(name, phone), "מוצר: וובינר", `סכום: ${amountAgorot / 100} ₪`], "shopping_cart");

  try {
    const result = await createLowProfile({
      returnValue: order.id,
      amountIls: amountAgorot / 100,
      successRedirectUrl: `${origin}/webinar/ticket/${order.id}`,
      failedRedirectUrl: `${origin}/webinar?error=payment#join`,
      webHookUrl: `${origin}/api/webhooks/cardcom`,
      document: { name, description: "כרטיס לוובינר" },
    });
    await db.update(orders).set({ providerTransactionId: result.LowProfileId }).where(eq(orders.id, order.id));
    return NextResponse.redirect(result.Url, { status: 303 });
  } catch (err) {
    await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
    console.error("[webinar/create] Cardcom error:", err);
    return back("payment");
  }
}
