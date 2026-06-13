import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";

import type { Db } from "./client";
import { mealLogs, pendingClarifications, users, whatsappMessages } from "./schema";

export type CreateMessageInput = typeof whatsappMessages.$inferInsert;
export type CreateMealLogInput = typeof mealLogs.$inferInsert;
export type UpdateMealLogInput = Partial<
  Pick<
    typeof mealLogs.$inferInsert,
    "title" | "description" | "caloriesEstimate" | "proteinG" | "carbsG" | "fatG" | "mealTime"
  >
>;

export async function findOrCreateUserByWhatsappNumber(
  db: Db,
  input: { whatsappNumber: string; displayName?: string | null },
) {
  const existing = await db.query.users.findFirst({
    where: eq(users.whatsappNumber, input.whatsappNumber),
  });
  if (existing) return existing;

  const [created] = await db
    .insert(users)
    .values({ whatsappNumber: input.whatsappNumber, displayName: input.displayName })
    .returning();
  return created;
}

export async function createWhatsappMessage(db: Db, input: CreateMessageInput) {
  const [created] = await db.insert(whatsappMessages).values(input).returning();
  return created;
}

export async function getMessageByWhatsappMessageId(db: Db, whatsappMessageId: string) {
  return db.query.whatsappMessages.findFirst({
    where: eq(whatsappMessages.whatsappMessageId, whatsappMessageId),
  });
}

export async function createMealLog(db: Db, input: CreateMealLogInput) {
  const [created] = await db.insert(mealLogs).values(input).returning();
  return created;
}

export async function createPendingClarification(
  db: Db,
  input: typeof pendingClarifications.$inferInsert,
) {
  const [created] = await db.insert(pendingClarifications).values(input).returning();
  return created;
}

export async function listUsers(db: Db) {
  return db.query.users.findMany({ orderBy: [desc(users.createdAt)] });
}

export async function getUser(db: Db, id: string) {
  return db.query.users.findFirst({ where: eq(users.id, id) });
}

export async function listMessages(db: Db, filters: { userId?: string; limit?: number } = {}) {
  return db.query.whatsappMessages.findMany({
    where: filters.userId ? eq(whatsappMessages.userId, filters.userId) : undefined,
    orderBy: [desc(whatsappMessages.createdAt)],
    limit: filters.limit ?? 50,
  });
}

export async function getMessage(db: Db, id: string) {
  return db.query.whatsappMessages.findFirst({ where: eq(whatsappMessages.id, id) });
}

export async function listMealLogs(db: Db, filters: { userId?: string; limit?: number } = {}) {
  return db.query.mealLogs.findMany({
    where: filters.userId ? eq(mealLogs.userId, filters.userId) : undefined,
    orderBy: [desc(mealLogs.mealTime)],
    limit: filters.limit ?? 50,
  });
}

export async function getMealLog(db: Db, id: string) {
  return db.query.mealLogs.findFirst({ where: eq(mealLogs.id, id) });
}

export async function getMealLogBySourceMessageId(db: Db, sourceMessageId: string) {
  return db.query.mealLogs.findFirst({ where: eq(mealLogs.sourceMessageId, sourceMessageId) });
}

export async function updateMealLog(db: Db, id: string, input: UpdateMealLogInput) {
  const [updated] = await db
    .update(mealLogs)
    .set({ ...input, status: "edited", updatedAt: new Date() })
    .where(eq(mealLogs.id, id))
    .returning();
  return updated;
}

export async function getDashboardSummary(db: Db, input: { userId: string; date: string }) {
  const start = new Date(`${input.date}T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const meals = await db.query.mealLogs.findMany({
    where: and(
      eq(mealLogs.userId, input.userId),
      gte(mealLogs.mealTime, start),
      lt(mealLogs.mealTime, end),
    ),
    orderBy: [asc(mealLogs.mealTime)],
  });

  return {
    date: input.date,
    totalCalories: meals.reduce((sum, meal) => sum + (meal.caloriesEstimate ?? 0), 0),
    totalProteinG: sumNumeric(meals.map((meal) => meal.proteinG)),
    totalCarbsG: sumNumeric(meals.map((meal) => meal.carbsG)),
    totalFatG: sumNumeric(meals.map((meal) => meal.fatG)),
    mealCount: meals.length,
    meals,
  };
}

export const countSql = sql<number>`count(*)`;

function sumNumeric(values: Array<string | null>): number {
  return values.reduce((sum, value) => sum + (value ? Number(value) : 0), 0);
}
