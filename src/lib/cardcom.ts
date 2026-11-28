// Cardcom LowProfile API (v11). ApiPassword isn't wired in yet — it's only
// needed for refunds and document/invoice creation, not for a normal charge
// or for checking a charge's result, so Create + GetLpResult work without it.
const BASE_URL = "https://secure.cardcom.solutions/api/v11";

function credentials() {
  const terminalNumber = Number(process.env.CARDCOM_TERMINAL_NUMBER);
  const apiName = process.env.CARDCOM_API_NAME;
  if (!terminalNumber || !apiName) {
    throw new Error("Cardcom is not configured: missing CARDCOM_TERMINAL_NUMBER or CARDCOM_API_NAME");
  }
  return { TerminalNumber: terminalNumber, ApiName: apiName };
}

type CreateLowProfileResult = {
  ResponseCode: number;
  Description: string;
  LowProfileId: string;
  Url: string;
};

export async function createLowProfile(params: {
  returnValue: string;
  amountIls: number;
  successRedirectUrl: string;
  failedRedirectUrl: string;
  webHookUrl: string;
  // Cardcom issues the receipt itself after a successful charge; its type follows the terminal's admin-panel setting
  document?: { name: string; description: string };
}): Promise<CreateLowProfileResult> {
  const base = {
    ...credentials(),
    Operation: "ChargeOnly",
    ReturnValue: params.returnValue,
    Amount: params.amountIls,
    ISOCoinId: 1, // ILS
    Language: "he",
    SuccessRedirectUrl: params.successRedirectUrl,
    FailedRedirectUrl: params.failedRedirectUrl,
    WebHookUrl: params.webHookUrl,
  };
  const post = async (body: object) =>
    (await (
      await fetch(`${BASE_URL}/LowProfile/Create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    ).json()) as CreateLowProfileResult;

  let data = params.document
    ? await post({
        ...base,
        Document: { Name: params.document.name, Products: [{ Description: params.document.description, Quantity: 1, UnitCost: params.amountIls }] },
      })
    : await post(base);
  // A document problem (e.g. invoicing not enabled on the terminal) must never block a sale: charge without it
  if (data.ResponseCode !== 0 && params.document) {
    console.error("[cardcom] Create with Document failed, retrying without it:", data.Description);
    data = await post(base);
  }
  if (data.ResponseCode !== 0) {
    throw new Error(`Cardcom LowProfile/Create failed: ${data.Description}`);
  }
  return data;
}

type LowProfileResult = {
  ResponseCode: number;
  Description: string;
  TranzactionId?: number;
  ReturnValue?: string;
  Amount?: number;
  LowProfileId: string;
  // Present when the Document block was sent and the terminal's invoicing issued the receipt
  DocumentInfo?: { DocumentNumber?: number; DocumentUrl?: string };
  TranzactionInfo?: { DocumentUrl?: string };
};

export async function getLpResult(lowProfileId: string): Promise<LowProfileResult> {
  const res = await fetch(`${BASE_URL}/LowProfile/GetLpResult`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...credentials(), LowProfileId: lowProfileId }),
  });
  return (await res.json()) as LowProfileResult;
}
