import type { MealLogRepository } from "@calb/core";

export function createWorkerMemoryRepository(): MealLogRepository {
  return {
    async findOrCreateUserByWhatsappNumber(input) {
      return { id: "worker-user-1", whatsappNumber: input.whatsappNumber };
    },
    async createWhatsappMessage(input) {
      return { id: `worker-message-${input.whatsappMessageId}` };
    },
    async createMealLog(input) {
      return {
        id: `worker-meal-${input.sourceMessageId}`,
        title: input.title,
        status: input.status,
      };
    },
    async createPendingClarification(input) {
      return { id: `worker-clarification-${input.mealLogId}` };
    },
  };
}
