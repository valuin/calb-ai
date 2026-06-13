import { describe, expect, it } from "vitest";

import { createMockFoodAnalyzer } from "@calb/ai";

import { handleIncomingWhatsAppMessage, type MealLogRepository } from ".";

function createRepo(): MealLogRepository & { mealLogs: Array<{ status: string; title: string }> } {
  const mealLogs: Array<{ status: string; title: string }> = [];
  return {
    mealLogs,
    async findOrCreateUserByWhatsappNumber(input) {
      return { id: "user-1", whatsappNumber: input.whatsappNumber };
    },
    async createWhatsappMessage(input) {
      return { id: "message-1", ...input };
    },
    async createMealLog(input) {
      mealLogs.push({ status: input.status, title: input.title });
      return { id: "meal-1", ...input };
    },
    async createPendingClarification(input) {
      return { id: "clarification-1", ...input };
    },
  };
}

describe("handleIncomingWhatsAppMessage", () => {
  it("logs a text meal and sends an approximate reply", async () => {
    const repo = createRepo();
    const replies: string[] = [];

    const result = await handleIncomingWhatsAppMessage(
      {
        id: "wa-1",
        from: "628123",
        type: "text",
        text: "ayam geprek with rice",
        timestamp: new Date("2026-06-10T04:00:00.000Z"),
        raw: { test: true },
      },
      {
        repository: repo,
        aiAnalyzer: createMockFoodAnalyzer(),
        storage: undefined,
        whatsapp: {
          sendText: async ({ text }) => {
            replies.push(text);
          },
        },
      },
    );

    expect(result.mealLog.title).toBe("Ayam geprek + rice");
    expect(repo.mealLogs[0]?.status).toBe("logged");
    expect(replies[0]).toMatch(/estimate/i);
  });

  it("uploads image media before saving media metadata", async () => {
    const repo = createRepo();
    const uploadedKeys: string[] = [];

    await handleIncomingWhatsAppMessage(
      {
        id: "wa-image",
        from: "628123",
        type: "image",
        text: "nasi goreng",
        mediaBuffer: new TextEncoder().encode("<svg />"),
        mediaMimeType: "image/svg+xml",
        timestamp: new Date("2026-06-10T04:00:00.000Z"),
        raw: { test: true },
      },
      {
        repository: repo,
        aiAnalyzer: createMockFoodAnalyzer(),
        storage: {
          async upload(input) {
            uploadedKeys.push(input.key);
            return {
              provider: "local",
              key: input.key,
              contentType: input.contentType,
              sizeBytes: 7,
            };
          },
          async getSignedReadUrl() {
            return "http://api.test/media.svg";
          },
          async delete() {},
        },
        whatsapp: { sendText: async () => {} },
      },
    );

    expect(uploadedKeys[0]).toBe("users/user-1/messages/wa-image/original.svg");
  });

  it("creates a pending clarification for low-confidence meals", async () => {
    const repo = createRepo();
    const replies: string[] = [];

    await handleIncomingWhatsAppMessage(
      {
        id: "wa-vague",
        from: "628123",
        type: "text",
        text: "food",
        timestamp: new Date("2026-06-10T04:00:00.000Z"),
        raw: { test: true },
      },
      {
        repository: repo,
        aiAnalyzer: createMockFoodAnalyzer(),
        storage: undefined,
        whatsapp: {
          sendText: async ({ text }) => {
            replies.push(text);
          },
        },
      },
    );

    expect(repo.mealLogs[0]?.status).toBe("needs_clarification");
    expect(replies[0]).toMatch(/need one detail/i);
  });
});
