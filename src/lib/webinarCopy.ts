import { db } from "@/db";
import { webinarText } from "@/db/schema";
import { webinarCopy } from "@/content/webinar";

// The webinar text the owner can change in /admin/webinar: the defaults live in content/webinar.ts, and a saved row
// replaces the default with the same key. Lines that carry a fact (date, price, seats, deadline) are not here,
// so editing the text can never leave a wrong date or price on the page.
// kind: line = one short line, text = a paragraph, lines = one item per line (add or remove lines freely)
export type FieldKind = "line" | "text" | "lines";
export const FIELDS: readonly (readonly [key: string, label: string, kind: FieldKind])[] = [
  ["headline", "הכותרת הגדולה. מה שבתוך [[ ]] מודגש בוורוד", "text"],
  ["sub", "המשפט מתחת לכותרת", "text"],
  ["cta", "הכפתור הראשי", "line"],
  ["ctaShort", "הכפתור בסרגל התחתון בטלפון (קצר)", "line"],
  ["countdownCaption", "הכיתוב מעל הטיימר", "line"],
  ["whyNowTitle", "כותרת: למה עכשיו", "line"],
  ["whyNow", "למה עכשיו: פסקה בכל שורה", "lines"],
  ["insideTitle", "כותרת: מה יש בוובינר", "line"],
  ["inside", "מה יש בוובינר: נושא בכל שורה", "lines"],
  ["fitTitle", "כותרת: למי זה מתאים", "line"],
  ["fitYes", "למי זה מתאים", "text"],
  ["fitNoTitle", "כותרת: פחות מתאים אם", "line"],
  ["fitNo", "פחות מתאים אם", "text"],
  ["faqTitle", "כותרת: שאלות נפוצות", "line"],
  ["faq.0.q", "שאלה 1", "line"],
  ["faq.0.a", "תשובה 1", "text"],
  ["faq.1.q", "שאלה 2", "line"],
  ["faq.1.a", "תשובה 2", "text"],
  ["faq.2.q", "שאלה 3", "line"],
  ["faq.2.a", "תשובה 3", "text"],
  ["formPayNote", "ההערה מתחת לכפתור התשלום", "text"],
  ["finalTitle", "הכותרת לפני הכפתור האחרון", "line"],
  ["formCoupon", "הכיתוב בשדה קוד הקופון", "line"],
  ["igButton", "כפתור האינסטגרם (עוקבים ומקבלים 10%)", "line"],
  ["igHint", "ההסבר מתחת לכפתור האינסטגרם", "text"],
  ["igApplied", "ההודעה אחרי שחזרו מהאינסטגרם וההנחה הופעלה", "text"],
  ["ticketKeep", "הטקסט בדף הכרטיס אחרי התשלום", "text"],
  ["giftTitle", "כותרת המתנה בדף הכרטיס", "line"],
  ["giftText", "הטקסט של המתנה בדף הכרטיס", "text"],
];

const getIn = (node: unknown, path: string[]): unknown => path.reduce((n, k) => (n as Record<string, unknown> | undefined)?.[k], node);

// Copy on write, so the shared defaults object is never changed
function setIn(node: unknown, path: string[], value: unknown): unknown {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  if (Array.isArray(node)) {
    const copy = [...node];
    copy[Number(head)] = setIn(copy[Number(head)], rest, value);
    return copy;
  }
  const obj = node as Record<string, unknown>;
  return { ...obj, [head]: setIn(obj[head], rest, value) };
}

/** The default text of one field, as the editor shows it (a list becomes one item per line) */
export function defaultText(key: string): string {
  const v = getIn(webinarCopy, key.split("."));
  return Array.isArray(v) ? v.join("\n") : String(v);
}

/** The webinar copy with the owner's saved edits on top. If the table cannot be read, the page still shows the defaults. */
export async function getWebinarCopy(): Promise<typeof webinarCopy> {
  let rows: { key: string; value: string }[] = [];
  try {
    rows = await db.select({ key: webinarText.key, value: webinarText.value }).from(webinarText);
  } catch (err) {
    console.error("[webinarCopy] could not read edits, using defaults:", err);
  }
  let copy: unknown = webinarCopy;
  for (const row of rows) {
    const field = FIELDS.find(([key]) => key === row.key);
    if (!field) continue;
    const value = field[2] === "lines" ? row.value.split("\n").map((s) => s.trim()).filter(Boolean) : row.value;
    copy = setIn(copy, row.key.split("."), value);
  }
  return copy as typeof webinarCopy;
}
