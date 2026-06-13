import {
  createMealLog,
  createPendingClarification,
  createWhatsappMessage,
  findOrCreateUserByWhatsappNumber,
  getDashboardSummary,
  listMealLogs,
  listMessages,
  listUsers,
  updateMealLog,
  type Db,
} from "@calb/db";

import type { AppRepository, MealDto, MealLogPatch, MessageDto, UserDto } from "./app";

export function createDbRepository(db: Db): AppRepository {
  return {
    findOrCreateUserByWhatsappNumber: (input) => findOrCreateUserByWhatsappNumber(db, input),
    createWhatsappMessage: (input) => createWhatsappMessage(db, input),
    createMealLog: (input) => createMealLog(db, input),
    createPendingClarification: (input) => createPendingClarification(db, input),
    listUsers: async () => (await listUsers(db)).map(toUserDto),
    listMessages: async () => (await listMessages(db)).map(toMessageDto),
    listMealLogs: async () => (await listMealLogs(db)).map(toMealDto),
    updateMealLog: async (id: string, input: MealLogPatch) => {
      const updated = await updateMealLog(db, id, input);
      return updated ? toMealDto(updated) : undefined;
    },
    getDashboardSummary: async (input) => {
      const summary = await getDashboardSummary(db, input);
      return { ...summary, meals: summary.meals.map(toMealDto) };
    },
  };
}

function toUserDto(row: UserDto): UserDto {
  return row;
}

function toMessageDto(row: MessageDto): MessageDto {
  return row;
}

function toMealDto(row: MealDto): MealDto {
  return row;
}
