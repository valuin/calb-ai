import { join } from "node:path";
import { randomUUID } from "node:crypto";

import { Boom } from "@hapi/boom";
import {
  DisconnectReason,
  Browsers,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
  getContentType,
  makeWASocket,
  useMultiFileAuthState,
  type WAMessage,
} from "@whiskeysockets/baileys";

import type { NormalizedWhatsAppMessage, WhatsAppProvider } from "@calb/core";

import { saveQrSvg } from "./qr";

export type BaileysProviderOptions = {
  sessionDir: string;
  qrOutputPath?: string;
  processGroupMessages?: boolean;
  processOwnMessages?: boolean;
};

export function createBaileysWhatsAppProvider(options: BaileysProviderOptions): WhatsAppProvider {
  const handlers: Array<(message: NormalizedWhatsAppMessage) => Promise<void>> = [];
  const sentMessageIds = new Set<string>();
  let sock: ReturnType<typeof makeWASocket> | undefined;

  return {
    async start() {
      const { state, saveCreds } = await useMultiFileAuthState(options.sessionDir);
      const { version } = await fetchLatestBaileysVersion();
      sock = makeWASocket({ auth: state, version, browser: Browsers.macOS("Calb AI") });
      sock.ev.on("creds.update", saveCreds);
      sock.ev.on("connection.update", async (update) => {
        if (update.qr) {
          const qrPath = options.qrOutputPath ?? join(options.sessionDir, "latest-qr.svg");
          await saveQrSvg(update.qr, qrPath);
          console.log(`WhatsApp QR saved to ${qrPath}`);
        }
        if (update.connection === "close") {
          const statusCode = (update.lastDisconnect?.error as Boom | undefined)?.output?.statusCode;
          if (statusCode !== DisconnectReason.loggedOut) {
            await this.start();
          }
        }
      });
      sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (type !== "notify") return;
        for (const message of messages) {
          if (message.key.id && sentMessageIds.has(message.key.id)) continue;
          const normalized = await normalizeBaileysMessage(message, {
            processGroupMessages: options.processGroupMessages ?? false,
            processOwnMessages: options.processOwnMessages ?? false,
          });
          if (!normalized) continue;
          await Promise.all(handlers.map((handler) => handler(normalized)));
        }
      });
    },
    async sendText(input) {
      if (!sock) throw new Error("WhatsApp provider has not started");
      const sent = await sock.sendMessage(toJid(input.to), { text: input.text });
      if (sent?.key.id) sentMessageIds.add(sent.key.id);
    },
    onMessage(handler) {
      handlers.push(handler);
    },
  };
}

export async function normalizeBaileysMessage(
  message: WAMessage,
  options: { processGroupMessages?: boolean; processOwnMessages?: boolean } = {},
): Promise<NormalizedWhatsAppMessage | undefined> {
  if (!message.message || !message.key.remoteJid) return undefined;
  if (message.key.remoteJid.endsWith("@g.us") && !options.processGroupMessages) return undefined;
  if (message.key.fromMe && !options.processOwnMessages) return undefined;
  const contentType = getContentType(message.message);
  const id = message.key.id ?? `baileys-${randomUUID()}`;
  const base = {
    id,
    from: message.key.remoteJid,
    timestamp: message.messageTimestamp
      ? new Date(Number(message.messageTimestamp) * 1000)
      : new Date(),
    raw: message,
  };

  if (contentType === "conversation" || contentType === "extendedTextMessage") {
    return {
      ...base,
      type: "text",
      text: message.message.conversation ?? message.message.extendedTextMessage?.text ?? undefined,
    };
  }

  if (contentType === "imageMessage") {
    const mediaBuffer = await downloadMediaMessage(message, "buffer", {});
    return {
      ...base,
      type: "image",
      text: message.message.imageMessage?.caption ?? undefined,
      mediaBuffer,
      mediaMimeType: message.message.imageMessage?.mimetype ?? undefined,
    };
  }

  return { ...base, type: "unknown" };
}

function toJid(value: string): string {
  return value.includes("@") ? value : `${value}@s.whatsapp.net`;
}
