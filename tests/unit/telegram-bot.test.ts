/* cspell:ignore supergroup */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatBookingAlertMessage,
  formatPaymentProofCaption,
  sendTelegramBookingAlert,
  sendTelegramPaymentProof,
} from "@/modules/reservations/services/telegram-bot.service";

const { mockEnv } = vi.hoisted(() => ({
  mockEnv: {
    TELEGRAM_BOT_TOKEN: "123456:TEST_TOKEN" as string | undefined,
    TELEGRAM_CHAT_ID: "-5348624738" as string | undefined,
    NEXT_PUBLIC_APP_URL: "https://gradsun.studio",
  },
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

describe("Telegram Bot Service (TDD)", () => {
  let fetchMock: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchMock = vi.spyOn(globalThis, "fetch");
    mockEnv.TELEGRAM_BOT_TOKEN = "123456:TEST_TOKEN";
    mockEnv.TELEGRAM_CHAT_ID = "-5348624738";
    mockEnv.NEXT_PUBLIC_APP_URL = "https://gradsun.studio";
  });

  afterEach(() => {
    fetchMock.mockRestore();
    vi.clearAllMocks();
  });

  it("formats a new booking alert containing schedule, client details, DP, and WhatsApp check reminder", () => {
    const message = formatBookingAlertMessage({
      code: "GS-2026-8841",
      clientName: "Adinda Prameswari",
      clientPhone: "081234567890",
      clientEmail: "adinda@example.com",
      instagramHandle: "@adindaprm",
      campusName: "Universitas Indonesia",
      packageTitle: "Solo Commencement",
      sessionDate: "2026-12-15",
      startTime: "09:00",
      endTime: "09:45",
      grandTotal: 1500000,
      dpAmount: 750000,
      dpPercent: 50,
      adminBookingsUrl: "https://gradsun.studio/admin/bookings",
    });

    expect(message).toContain("GS-2026-8841");
    expect(message).toContain("Awaiting DP Payment");
    expect(message).toContain("Adinda Prameswari");
    expect(message).toContain("081234567890");
    expect(message).toContain("adinda@example.com");
    expect(message).toContain("@adindaprm");
    expect(message).toContain("Universitas Indonesia");
    expect(message).toContain("Solo Commencement");
    expect(message).toContain("2026-12-15");
    expect(message).toContain("09:00 - 09:45 WIB");
    expect(message).toContain("750.000");
    expect(message).toContain("WhatsApp");
    expect(message).toContain("https://gradsun.studio/admin/bookings");
  });

  it("formats a payment proof caption with booking details and admin verification link", () => {
    const caption = formatPaymentProofCaption({
      code: "GS-2026-8841",
      clientName: "Adinda Prameswari",
      clientPhone: "081234567890",
      packageTitle: "Solo Commencement",
      sessionDate: "2026-12-15",
      startTime: "09:00",
      endTime: "09:45",
      dpAmount: 750000,
      adminBookingsUrl: "https://gradsun.studio/admin/bookings",
    });

    expect(caption).toContain("GS-2026-8841");
    expect(caption).toContain("Adinda Prameswari");
    expect(caption).toContain("Solo Commencement");
    expect(caption).toContain("750.000");
    expect(caption).toContain("https://gradsun.studio/admin/bookings");
  });

  it("posts new booking alert to Telegram sendMessage endpoint", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, result: { message_id: 42 } }), { status: 200 }),
    );

    const result = await sendTelegramBookingAlert({
      code: "GS-2026-8841",
      clientName: "Adinda Prameswari",
      clientPhone: "081234567890",
      packageTitle: "Solo Commencement",
      sessionDate: "2026-12-15",
      startTime: "09:00",
      endTime: "09:45",
      grandTotal: 1500000,
      dpAmount: 750000,
      dpPercent: 50,
    });

    expect(result).toEqual({ ok: true, skipped: false, messageId: 42 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.telegram.org/bot123456:TEST_TOKEN/sendMessage");
    expect(init.method).toBe("POST");
    const parsedBody = JSON.parse(String(init.body));
    expect(parsedBody.chat_id).toBe("-5348624738");
    expect(parsedBody.text).toContain("GS-2026-8841");
  });

  it("retries once on transient network failure and succeeds", async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true, result: { message_id: 43 } }), { status: 200 }),
      );

    const result = await sendTelegramBookingAlert({
      code: "GS-2026-8842",
      clientName: "Jane Doe",
      clientPhone: "081299998888",
      packageTitle: "Couple Session",
      sessionDate: "2026-12-16",
      startTime: "10:00",
      endTime: "11:00",
      grandTotal: 2000000,
      dpAmount: 1000000,
      dpPercent: 50,
    });

    expect(result).toEqual({ ok: true, skipped: false, messageId: 43 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("skips sending cleanly when bot token or chat id is missing", async () => {
    mockEnv.TELEGRAM_BOT_TOKEN = "";
    const result = await sendTelegramBookingAlert({
      code: "GS-2026-8841",
      clientName: "Adinda Prameswari",
      clientPhone: "081234567890",
      packageTitle: "Solo Commencement",
      sessionDate: "2026-12-15",
      startTime: "09:00",
      endTime: "09:45",
      grandTotal: 1500000,
      dpAmount: 750000,
      dpPercent: 50,
    });

    expect(result).toEqual({ ok: false, skipped: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("relays payment proof image via multipart FormData to Telegram sendPhoto endpoint", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, result: { message_id: 99 } }), { status: 200 }),
    );

    const fileBytes = new Uint8Array([137, 80, 78, 71]);
    const result = await sendTelegramPaymentProof({
      code: "GS-2026-8841",
      clientName: "Adinda Prameswari",
      clientPhone: "081234567890",
      packageTitle: "Solo Commencement",
      sessionDate: "2026-12-15",
      startTime: "09:00",
      endTime: "09:45",
      dpAmount: 750000,
      fileName: "receipt.png",
      mimeType: "image/png",
      fileBytes,
    });

    expect(result).toEqual({ ok: true, skipped: false, messageId: 99 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.telegram.org/bot123456:TEST_TOKEN/sendPhoto");
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    const form = init.body as FormData;
    expect(form.get("chat_id")).toBe("-5348624738");
    expect(String(form.get("caption"))).toContain("GS-2026-8841");
    expect(form.get("photo")).toBeTruthy();
  });

  it("automatically retries with migrate_to_chat_id when a group upgrades to a supergroup", async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: false,
            error_code: 400,
            description: "Bad Request: group chat was upgraded to a supergroup chat",
            parameters: { migrate_to_chat_id: -1009988776655 },
          }),
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true, result: { message_id: 77 } }), { status: 200 }),
      );

    const result = await sendTelegramBookingAlert({
      code: "GS-SP1-2026-1583",
      clientName: "Jane Doe",
      clientPhone: "081299998888",
      packageTitle: "Single Package 1",
      sessionDate: "2026-12-20",
      startTime: "09:00",
      endTime: "10:00",
      grandTotal: 450000,
      dpAmount: 225000,
      dpPercent: 50,
    });

    expect(result).toEqual({ ok: true, skipped: false, messageId: 77 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondInit = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(JSON.parse(String(secondInit.body)).chat_id).toBe("-1009988776655");
  });
});
