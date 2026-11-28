import { db } from "@/db";
import { webinarText } from "@/db/schema";
import { requireStaffSession } from "@/lib/access";
import { defaultText, FIELDS } from "@/lib/webinarCopy";
import { AdminShell, adminMetadata } from "../AdminShell";
import { WebinarTextEditor } from "./WebinarTextEditor";

export const metadata = adminMetadata("טקסט הוובינר");
export const dynamic = "force-dynamic";

// Same gate as /admin: staff phones only, anyone else gets a plain 404.
export default async function WebinarTextPage() {
  await requireStaffSession("/admin/webinar");

  const saved = new Map((await db.select().from(webinarText)).map((r) => [r.key, r.value]));
  const fields = FIELDS.map(([key, label, kind]) => ({ key, label, kind, def: defaultText(key), value: saved.get(key) ?? defaultText(key) }));

  return (
    <AdminShell
      title="טקסט הוובינר"
      intro="שינוי נשמר ועולה לדף מיד, בלי העלאה. התאריך, המחירים, המקומות והטיימר לא כאן, כדי שלא יישאר בדף תאריך או מחיר שגויים."
      width="max-w-3xl"
    >
      <WebinarTextEditor fields={fields} />
    </AdminShell>
  );
}
