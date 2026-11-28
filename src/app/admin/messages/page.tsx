import { requireStaffSession } from "@/lib/access";
import { MESSAGE_EVENTS } from "@/content/messageCatalog";
import { AdminShell, adminMetadata } from "../AdminShell";
import { MessageChooser } from "./MessageChooser";

export const metadata = adminMetadata("הודעות וואטסאפ");

// Same gate as /admin: staff phones only, anyone else gets a plain 404.
export default async function MessagesPage() {
  await requireStaffSession("/admin/messages");

  return (
    <AdminShell
      title="הודעות וואטסאפ אוטומטיות"
      intro="כל הודעה שהאתר שולח, מתי היא יוצאת, ומה כתוב בה. בחרו נוסח או כתבו משלכם, ובסוף שלחו לי את הסיכום ואפתח את התבניות החדשות. הבחירות נשמרות בטלפון."
      width="max-w-3xl"
    >
      <MessageChooser events={MESSAGE_EVENTS} />
    </AdminShell>
  );
}
