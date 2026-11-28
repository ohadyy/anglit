"use server";

import { revalidatePath } from "next/cache";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { webinarText } from "@/db/schema";
import { requireStaff } from "@/lib/access";
import { defaultText, FIELDS } from "@/lib/webinarCopy";
import { BAD_REQUEST, type ActionResult } from "../_shared";

const MAX_LENGTH = 3000;

// Saves every field at once. A field that is empty or the same as the default is removed, which brings the default text back.
export async function saveWebinarText(values: Record<string, string>): Promise<ActionResult> {
  await requireStaff();
  if (!values || typeof values !== "object") return BAD_REQUEST;

  const toSave: { key: string; value: string }[] = [];
  const toReset: string[] = [];
  for (const [key] of FIELDS) {
    const raw = values[key];
    if (typeof raw !== "string") return BAD_REQUEST;
    const value = raw.replace(/\r\n/g, "\n").trim();
    if (value.length > MAX_LENGTH) return { ok: false, error: "אחד הטקסטים ארוך מדי. כדאי לקצר אותו." };
    if (!value || value === defaultText(key)) toReset.push(key);
    else toSave.push({ key, value });
  }

  if (toReset.length) await db.delete(webinarText).where(inArray(webinarText.key, toReset));
  for (const row of toSave) {
    await db
      .insert(webinarText)
      .values(row)
      .onConflictDoUpdate({ target: webinarText.key, set: { value: row.value, updatedAt: new Date() } });
  }

  revalidatePath("/webinar");
  return { ok: true };
}
