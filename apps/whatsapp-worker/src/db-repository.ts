import {
  createMealLog,
  createPendingClarification,
  createWhatsappMessage,
  findOrCreateUserByWhatsappNumber,
  getMealLogBySourceMessageId,
  getMessageByWhatsappMessageId,
  type Db,
} from "@calb/db";
import type { MealLogRepository } from "@calb/core";

export function createWorkerDbRepository(db: Db): MealLogRepository {
  return {
    findOrCreateUserByWhatsappNumber: (input) => findOrCreateUserByWhatsappNumber(db, input),
    createWhatsappMessage: async (input) =>
      (await getMessageByWhatsappMessageId(db, input.whatsappMessageId)) ??
      createWhatsappMessage(db, input),
    createMealLog: async (input) =>
      (await getMealLogBySourceMessageId(db, input.sourceMessageId)) ?? createMealLog(db, input),
    createPendingClarification: (input) => createPendingClarification(db, input),
  };
}
