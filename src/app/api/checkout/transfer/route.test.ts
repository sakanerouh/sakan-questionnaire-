import { beforeEach, describe, expect, it, vi } from "vitest";
import { queryResult } from "@/test/queryResult";

const mocks = vi.hoisted(() => ({ access: vi.fn(), from: vi.fn(), prepare: vi.fn() }));
vi.mock("@/lib/audit/access", () => ({ auditDatabase: () => ({ from: mocks.from }), requireAuditAccess: mocks.access }));
vi.mock("@/lib/audit/payments", () => ({ preparePayment: mocks.prepare }));
import { POST } from "./route";

function request(body: Record<string, unknown> = {}) {
  return new Request("https://example.com/api/checkout/transfer", { method: "POST",
    headers: { "content-type": "application/json", origin: "https://example.com" },
    body: JSON.stringify({ sessionId: "audit", email: "client@example.com", locale: "en",
      firstName: "Sara", marketingOptIn: false, consent: true, ...body }) });
}

describe("bank-transfer request", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.access.mockResolvedValue({ session: { id: "audit", payment_flow: "pre_audit" }, paymentStatus: null });
    mocks.prepare.mockResolvedValue({ id: "ref-123", grants_access: false });
    mocks.from.mockImplementation(() => queryResult(null));
  });

  it("saves the Begin page details, then opens WhatsApp with the email and payment reference", async () => {
    const sessions = queryResult(null);
    mocks.from.mockImplementation(() => sessions);
    const data = await (await POST(request())).json();
    expect(sessions.update).toHaveBeenCalledWith({ first_name: "Sara", marketing_opt_in: false, consented_at: expect.any(String) });
    expect(mocks.prepare).toHaveBeenCalledWith("audit", "bank_transfer", "client@example.com");
    const text = new URL(data.url).searchParams.get("text");
    expect(text).toBe("Hello, I would like to pay for my SakanBody Audit by bank transfer. Please send the transfer details and amount in MAD."
      + "\nEmail: client@example.com\nPayment reference: ref-123");
  });

  it("keeps the Arabic message", async () => {
    const data = await (await POST(request({ locale: "ar" }))).json();
    expect(new URL(data.url).searchParams.get("text")).toBe(
      "مرحبًا، أودّ الدفع بالتحويل البنكي مقابل SakanBody Audit. أرجو إرسال بيانات التحويل والمبلغ بالدرهم."
      + "\nالبريد الإلكتروني: client@example.com\nمرجع الدفع: ref-123");
  });

  it("requires the consent tick-box before saving a transfer request", async () => {
    expect((await POST(request({ consent: false }))).status).toBe(400);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });
});
