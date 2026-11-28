import { toInternational } from "@/lib/phoneAuth";

// WhatsApp sends go through Gambot (the owner's WhatsApp Business provider), which holds the Meta
// connection. Business-initiated messages must use a template Meta has approved. Without
// GAMBOT_TOKEN, sends are skipped and logged, so the rest of the site keeps working.
const GAMBOT_API = "https://api.gambot.co.il/api/v1";
// Vercel has the variable saved as "Gambot_TOKEN"; both spellings work
const gambotToken = () => process.env.GAMBOT_TOKEN ?? process.env.Gambot_TOKEN;

// Gambot finds a template by its id, not by its name (a send by name answers "Template not found").
// Ids come from Gambot's template list; a name missing here is sent as it is.
const TEMPLATE_IDS: Record<string, string> = {
  site_access_started_1126: "2362344551284209",
  seminar_registration_confirm_1126: "1917243339441067",
  login_code: "878668028664426",
  payment_receipt_1124: "1174402242196949",
  site_access_paid_receipt_1124: "2315117472667563",
  seminar_paid_receipt_1124: "1947114209997199",
  private_paid_receipt_1124: "1157705080174522",
  site_access_btn_1124: "1734813651520766",
  seminar_btn_1124: "1828350075045602",
  seminar_q_1124: "29396539463343785",
  private_btn_1124: "1472966234803514",
};

// `template` is the template's name in Gambot; `params` fill its body variables in order; `buttonParams` fill a dynamic URL button.
// Returns whether Gambot accepted the message.
export async function sendTemplate(to: string, template: string, params: string[], buttonParams?: string[]): Promise<boolean> {
  if (!gambotToken()) {
    console.log(`[whatsapp] not configured, skipped "${template}"`);
    return false;
  }

  const res = await fetch(`${GAMBOT_API}/messages/send-template`, {
    method: "POST",
    headers: { Authorization: `Bearer ${gambotToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ to: `+${toInternational(to)}`, templateId: TEMPLATE_IDS[template] ?? template, variables: params, ...(buttonParams && { buttonVariables: buttonParams }), country: "IL" }),
  });

  if (!res.ok) console.error(`[whatsapp] "${template}" failed`, res.status, await res.text());
  return res.ok;
}

/** The one-time sign-in code. Throws when it was not sent, so the sign-in form can say so. */
export async function sendLoginCode(to: string, code: string) {
  // Local development without a Gambot token: print the code instead of sending it
  if (!gambotToken() && process.env.NODE_ENV !== "production") {
    console.log(`[whatsapp] dev login code for ${to}: ${code}`);
    return;
  }
  if (!(await sendTemplate(to, "login_code", [code]))) throw new Error("login code was not sent");
}
