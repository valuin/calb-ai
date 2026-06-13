import { describe, expect, it } from "vitest";

import { createMockWhatsAppProvider } from "./mock-provider";

describe("createMockWhatsAppProvider", () => {
  it("emits configured messages to registered handlers", async () => {
    const provider = createMockWhatsAppProvider([
      {
        id: "mock-1",
        from: "628123",
        type: "text",
        text: "nasi goreng",
        timestamp: new Date("2026-06-10T00:00:00.000Z"),
        raw: { fixture: true },
      },
    ]);
    const seen: string[] = [];
    provider.onMessage(async (message) => {
      seen.push(message.text ?? "");
    });

    await provider.start();

    expect(seen).toEqual(["nasi goreng"]);
  });
});
