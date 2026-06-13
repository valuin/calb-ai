import type { NormalizedWhatsAppMessage, WhatsAppProvider } from "@calb/core";

export function createMockWhatsAppProvider(
  messages: NormalizedWhatsAppMessage[],
): WhatsAppProvider {
  const handlers: Array<(message: NormalizedWhatsAppMessage) => Promise<void>> = [];

  return {
    async start() {
      for (const message of messages) {
        await Promise.all(handlers.map((handler) => handler(message)));
      }
    },
    async sendText() {},
    onMessage(handler) {
      handlers.push(handler);
    },
  };
}
