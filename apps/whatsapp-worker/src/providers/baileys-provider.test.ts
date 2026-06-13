import { describe, expect, it } from "vitest";

import { normalizeBaileysMessage } from "./baileys-provider";

describe("normalizeBaileysMessage", () => {
  it("ignores own messages unless self-test processing is enabled", async () => {
    const message = {
      key: { fromMe: true, id: "own-1", remoteJid: "6280000000000@s.whatsapp.net" },
      message: { conversation: "nasi goreng" },
      messageTimestamp: 1781096400,
    };

    await expect(normalizeBaileysMessage(message)).resolves.toBeUndefined();
    await expect(
      normalizeBaileysMessage(message, { processOwnMessages: true }),
    ).resolves.toMatchObject({
      id: "own-1",
      from: "6280000000000@s.whatsapp.net",
      type: "text",
      text: "nasi goreng",
    });
  });

  it("ignores group messages unless group processing is enabled", async () => {
    const message = {
      key: { fromMe: false, id: "group-1", remoteJid: "120363426178814874@g.us" },
      message: { conversation: "nasi goreng" },
      messageTimestamp: 1781096400,
    };

    await expect(normalizeBaileysMessage(message)).resolves.toBeUndefined();
    await expect(
      normalizeBaileysMessage(message, { processGroupMessages: true }),
    ).resolves.toMatchObject({
      id: "group-1",
      from: "120363426178814874@g.us",
      type: "text",
      text: "nasi goreng",
    });
  });
});
