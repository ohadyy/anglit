import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { WEBINAR } from "@/lib/webinar";

/** Seats left and whether the webinar can still be bought: false once it is full or has started */
export async function webinarSales() {
  const [row] = await db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.product, "webinar"), eq(orders.status, "paid")));
  // ponytail: counts paid orders only, so two buyers paying at the same moment on the last seat can both get in. Fine at 75 seats; reserve pending orders if it matters.
  const seatsLeft = Math.max(0, WEBINAR.seats - row.n);
  return { seatsLeft, open: seatsLeft > 0 && new Date() < WEBINAR.startsAt };
}
