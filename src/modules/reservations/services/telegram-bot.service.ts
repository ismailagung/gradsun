import { env } from "@/env";

export interface TelegramSendResult {
  ok: boolean;
  skipped: boolean;
  messageId?: number;
  error?: string;
}

export interface TelegramBookingAlertPayload {
  code: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string | null;
  instagramHandle?: string | null;
  campusName?: string | null;
  packageTitle: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  grandTotal: number;
  dpAmount: number;
  dpPercent: number;
  adminBookingsUrl?: string;
}

export interface TelegramPaymentProofPayload {
  code: string;
  clientName: string;
  clientPhone: string;
  packageTitle: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  dpAmount: number;
  fileName: string;
  mimeType: string;
  fileBytes: Uint8Array;
  adminBookingsUrl?: string;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID").format(amount);
}

function resolveAdminBookingsUrl(overrideUrl?: string): string {
  if (overrideUrl) return overrideUrl;
  const baseUrl = (env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${baseUrl}/admin/bookings`;
}

export function formatBookingAlertMessage(payload: TelegramBookingAlertPayload): string {
  const adminUrl = resolveAdminBookingsUrl(payload.adminBookingsUrl);
  const lines = [
    `📸 NEW BOOKING RECEIVED — ${payload.code}`,
    "⏳ Status: Awaiting DP Payment",
    "",
    `📅 Session Date: ${payload.sessionDate}`,
    `⏰ Session Time: ${payload.startTime} - ${payload.endTime} WIB`,
    `📦 Package: ${payload.packageTitle}`,
    payload.campusName ? `🎓 Campus / Location: ${payload.campusName}` : null,
    "",
    `👤 Client Name: ${payload.clientName}`,
    `📱 WhatsApp: ${payload.clientPhone}`,
    payload.clientEmail ? `✉️ Email: ${payload.clientEmail}` : null,
    payload.instagramHandle ? `📷 Instagram: ${payload.instagramHandle}` : null,
    "",
    `💰 Grand Total: IDR ${formatIdr(payload.grandTotal)}`,
    `💳 Down Payment (${payload.dpPercent}%): IDR ${formatIdr(payload.dpAmount)}`,
    "",
    "⚠️ Action Required: Awaiting DP transfer receipt (uploaded via web to Telegram, or sent via WhatsApp for manual admin verification):",
    adminUrl,
  ].filter((line): line is string => line !== null);

  return lines.join("\n");
}

export function formatPaymentProofCaption(
  payload: Omit<TelegramPaymentProofPayload, "fileName" | "mimeType" | "fileBytes">,
): string {
  const adminUrl = resolveAdminBookingsUrl(payload.adminBookingsUrl);
  return [
    `🧾 PAYMENT PROOF UPLOADED — ${payload.code}`,
    "",
    `👤 Client: ${payload.clientName} (${payload.clientPhone})`,
    `📦 Package: ${payload.packageTitle}`,
    `📅 Schedule: ${payload.sessionDate} (${payload.startTime} - ${payload.endTime} WIB)`,
    `💳 Estimated DP: IDR ${formatIdr(payload.dpAmount)}`,
    "",
    "⚠️ Please verify the transfer receipt above and click Accept / Confirm DP in Admin Dashboard:",
    adminUrl,
  ].join("\n");
}

async function fetchTelegramWithRetry(
  url: string,
  buildInit: (overrideChatId?: string) => RequestInit,
): Promise<TelegramSendResult> {
  const maxAttempts = 3;
  let lastError = "Telegram request failed";
  let overrideChatId: string | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, {
        ...buildInit(overrideChatId),
        signal: AbortSignal.timeout(10_000),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        result?: { message_id?: number };
        description?: string;
        parameters?: { migrate_to_chat_id?: number | string };
      };

      if (response.ok && data.ok) {
        return {
          ok: true,
          skipped: false,
          messageId: data.result?.message_id,
        };
      }

      const migratedChatId = data.parameters?.migrate_to_chat_id;
      if (migratedChatId !== undefined && !overrideChatId) {
        overrideChatId = String(migratedChatId);
        lastError = data.description || `HTTP ${response.status}`;
        continue;
      }

      lastError = data.description || `HTTP ${response.status}`;
      // Do not retry other 4xx client errors from Telegram API
      if (response.status >= 400 && response.status < 500) {
        return { ok: false, skipped: false, error: lastError };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error";
    }
  }

  return { ok: false, skipped: false, error: lastError };
}

export async function sendTelegramBookingAlert(
  payload: TelegramBookingAlertPayload,
): Promise<TelegramSendResult> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();

  if (!token || !chatId) {
    return { ok: false, skipped: true };
  }

  const text = formatBookingAlertMessage(payload);
  return fetchTelegramWithRetry(
    `https://api.telegram.org/bot${token}/sendMessage`,
    (overrideChatId) => ({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: overrideChatId ?? chatId,
        text,
      }),
    }),
  );
}

export async function sendTelegramPaymentProof(
  payload: TelegramPaymentProofPayload,
): Promise<TelegramSendResult> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();

  if (!token || !chatId) {
    return { ok: false, skipped: true };
  }

  const caption = formatPaymentProofCaption(payload);
  return fetchTelegramWithRetry(
    `https://api.telegram.org/bot${token}/sendPhoto`,
    (overrideChatId) => {
      const formData = new FormData();
      formData.append("chat_id", overrideChatId ?? chatId);
      formData.append("caption", caption);
      const bufferCopy = new Uint8Array(payload.fileBytes);
      const blob = new Blob([bufferCopy], { type: payload.mimeType });
      formData.append("photo", blob, payload.fileName);
      return {
        method: "POST",
        body: formData,
      };
    },
  );
}
