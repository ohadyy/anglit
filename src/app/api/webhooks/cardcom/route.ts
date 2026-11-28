import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { sendTemplate } from "@/lib/whatsapp";
import { contactLines, notify } from "@/lib/ntfy";
import { sendCapi } from "@/lib/meta";
import { getProduct, type Product } from "@/content/pricingCopy";
import { getLpResult } from "@/lib/cardcom";
import { db } from "@/db";
import { orders, user } from "@/db/schema";

// Cardcom pings this URL after a payment attempt, but the exact ping payload
// isn't reliably documented — so instead of trusting it, we only use it as a
// signal to re-check the authoritative result ourselves via GetLpResult.
// That call needs the LowProfileId, which Cardcom includes in the ping one
// way or another (JSON body, form body, or query string) — we check all three.
async function extractLowProfileId(request: Request): Promise<string | null> {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("LowProfileId") ?? url.searchParams.get("lowprofileid");
  if (fromQuery) return fromQuery;

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = await request.json().catch(() => null);
    return body?.LowProfileId ?? body?.lowprofileid ?? null;
  }
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const form = await request.formData();
    return (form.get("LowProfileId") ?? form.get("lowprofileid"))?.toString() ?? null;
  }
  return null;
}

type Buyer = { name: string; phone: string | null; examDate: string | null; priorScore: number | null } | undefined;

// Approved Gambot templates, by product. A product with no "plain" entry gets no confirmation of its own.
// "withReceipt" is the same confirmation with the receipt link inside, so the buyer gets one message, not two.
const PURCHASE_TEMPLATE: Partial<Record<Product["id"], { plain?: string; withReceipt?: string; withButton?: string }>> = {
  access: { plain: "site_access_started_1126", withReceipt: "site_access_paid_receipt_1124", withButton: "site_access_btn_1124" },
  course: { plain: "seminar_registration_confirm_1126", withReceipt: "seminar_paid_receipt_1124", withButton: "seminar_q_1124" },
  private: { withReceipt: "private_paid_receipt_1124", withButton: "private_btn_1124" },
};

const RECEIPT_BASE = "https://secure.cardcom.solutions/api/v11/documents/DownloadDoc/?c=37033&code=";

// One WhatsApp per payment: the confirmation with the receipt link inside. Only the first confirmed payment sends it,
// since Cardcom may ping more than once. If the combined template is not approved yet, or the product has none,
// it falls back to the plain confirmation plus a separate receipt message, so nobody is left without either.
async function sendPurchaseMessages(buyer: Buyer, product: Product | undefined, receiptUrl: string | undefined) {
  try {
    if (!receiptUrl) {
      await notify("Receipt missing - Anglit", ["לא הונפקה קבלה אוטומטית לתשלום האחרון. לבדוק את הגדרות המסמכים בקארדקום."], "warning");
    }
    if (!buyer?.phone || !buyer.name.trim()) return;
    const name = buyer.name.trim();
    const templates = product && PURCHASE_TEMPLATE[product.id];
    // The button templates hold the fixed part of Cardcom's receipt address; only the code after "code=" is sent
    const code = receiptUrl?.startsWith(RECEIPT_BASE) ? receiptUrl.slice(RECEIPT_BASE.length) : undefined;
    if (code && templates?.withButton && (await sendTemplate(buyer.phone, templates.withButton, [name], [code]))) return;
    if (receiptUrl && templates?.withReceipt && (await sendTemplate(buyer.phone, templates.withReceipt, [name, receiptUrl]))) return;
    if (templates?.plain) await sendTemplate(buyer.phone, templates.plain, [name]);
    if (receiptUrl) await sendTemplate(buyer.phone, "payment_receipt_1124", [name, product?.name ?? "ההזמנה", receiptUrl]);
  } catch (err) {
    console.error("[cardcom webhook] purchase WhatsApp failed:", err);
  }
}

// Push notification for every paid order, so the phone number is one tap away for a manual
// WhatsApp message — this stands in for an automated thank-you until the WhatsApp Cloud API
// template above is actually usable (Meta verification).
async function notifyPurchase(buyer: Buyer, product: Product | undefined, productId: string | null, amountAgorot: number) {
  await notify(
    "New purchase - Anglit",
    [
      `מוצר: ${product?.name ?? productId ?? "לא ידוע"}`,
      `סכום: ${(amountAgorot / 100).toFixed(0)} ₪`,
      ...contactLines(buyer?.name, buyer?.phone),
      ...(buyer?.examDate ? [`תאריך מבחן: ${buyer.examDate}`] : []),
      ...(buyer?.priorScore != null ? [`ציון קודם: ${buyer.priorScore}`] : []),
    ],
    "moneybag",
  );
}

export async function POST(request: Request) {
  const lowProfileId = await extractLowProfileId(request);
  if (!lowProfileId) {
    console.error("[cardcom webhook] no LowProfileId in request");
    return NextResponse.json({ received: true });
  }

  const result = await getLpResult(lowProfileId);
  const orderId = result.ReturnValue;
  if (!orderId) {
    console.error("[cardcom webhook] GetLpResult had no ReturnValue", result);
    return NextResponse.json({ received: true });
  }

  // Load the order we created ourselves, and only trust Cardcom's answer when it matches it
  const [order] = await db
    .select({
      status: orders.status,
      userId: orders.userId,
      product: orders.product,
      amountAgorot: orders.amountAgorot,
      providerTransactionId: orders.providerTransactionId,
      buyerName: orders.buyerName,
      buyerPhone: orders.buyerPhone,
    })
    .from(orders)
    .where(eq(orders.id, orderId));
  if (!order) {
    console.error("[cardcom webhook] unknown order", orderId);
    return NextResponse.json({ received: true });
  }

  const sameTransaction = order.providerTransactionId === lowProfileId;
  const sameAmount = result.Amount === undefined || Number(result.Amount) === order.amountAgorot / 100;
  const paidOk = result.ResponseCode === 0 && !!result.TranzactionId && sameTransaction && sameAmount;

  if (paidOk) {
    if (order.status !== "paid") {
      await db.update(orders).set({ status: "paid", paidAt: new Date() }).where(eq(orders.id, orderId));
      // An account buyer comes from the user table; a webinar ticket bought without an account has only the name and phone on the order
      const [account] = order.userId
        ? await db
            .select({ name: user.name, phone: user.phone, examDate: user.examDate, priorScore: user.priorScore })
            .from(user)
            .where(eq(user.id, order.userId))
        : [];
      const buyer: Buyer = account ?? { name: order.buyerName ?? "", phone: order.buyerPhone, examDate: null, priorScore: null };
      const product = getProduct(order.product);
      await sendPurchaseMessages(buyer, product, result.DocumentInfo?.DocumentUrl ?? result.TranzactionInfo?.DocumentUrl);
      await notifyPurchase(buyer, product, order.product, order.amountAgorot);
      // Only here, after the payment is confirmed. The order id is the dedupe key shared with the thank-you page.
      await sendCapi({ name: "Purchase", eventId: orderId, phone: buyer?.phone ?? undefined, value: order.amountAgorot / 100 });
    }
  } else if (order.status === "pending") {
    // Only a pending order can become failed; a paid one is never downgraded by a later ping
    if (!sameTransaction || result.ResponseCode !== 0) {
      await db.update(orders).set({ status: "failed" }).where(eq(orders.id, orderId));
    }
  } else if (!sameTransaction || !sameAmount) {
    console.error("[cardcom webhook] mismatch for order", orderId, { sameTransaction, sameAmount });
  }

  return NextResponse.json({ received: true });
}
