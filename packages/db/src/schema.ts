import { relations, sql } from "drizzle-orm";
import {
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const messageDirectionValues = ["inbound", "outbound"] as const;
export const messageTypeValues = ["text", "image", "audio", "unknown"] as const;
export const storageProviderValues = ["local", "r2"] as const;
export const mealStatusValues = [
  "draft",
  "logged",
  "needs_clarification",
  "edited",
  "failed",
] as const;
export const clarificationStatusValues = ["open", "answered", "expired"] as const;

export const messageDirectionEnum = pgEnum("message_direction", messageDirectionValues);
export const messageTypeEnum = pgEnum("message_type", messageTypeValues);
export const storageProviderEnum = pgEnum("storage_provider", storageProviderValues);
export const mealStatusEnum = pgEnum("meal_status", mealStatusValues);
export const clarificationStatusEnum = pgEnum("clarification_status", clarificationStatusValues);

const now = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  whatsappNumber: text("whatsapp_number").notNull().unique(),
  displayName: text("display_name"),
  timezone: text("timezone").notNull().default("Asia/Jakarta"),
  dailyCalorieTarget: integer("daily_calorie_target"),
  dailyProteinTargetG: integer("daily_protein_target_g"),
  createdAt: now(),
  updatedAt: updatedAt(),
});

export const whatsappMessages = pgTable("whatsapp_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  whatsappMessageId: text("whatsapp_message_id").notNull().unique(),
  direction: messageDirectionEnum("direction").notNull(),
  type: messageTypeEnum("type").notNull(),
  text: text("text"),
  mediaStorageProvider: storageProviderEnum("media_storage_provider"),
  mediaBucket: text("media_bucket"),
  mediaKey: text("media_key"),
  mediaMimeType: text("media_mime_type"),
  mediaSizeBytes: integer("media_size_bytes"),
  rawPayload: jsonb("raw_payload"),
  createdAt: now(),
});

export const mealLogs = pgTable("meal_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  sourceMessageId: uuid("source_message_id").references(() => whatsappMessages.id),
  mealTime: timestamp("meal_time", { withTimezone: true }).notNull().defaultNow(),
  title: text("title").notNull(),
  description: text("description"),
  caloriesEstimate: integer("calories_estimate"),
  proteinG: numeric("protein_g", { precision: 8, scale: 2 }),
  carbsG: numeric("carbs_g", { precision: 8, scale: 2 }),
  fatG: numeric("fat_g", { precision: 8, scale: 2 }),
  confidence: numeric("confidence", { precision: 4, scale: 3 }),
  status: mealStatusEnum("status").notNull().default("logged"),
  aiReasoningSummary: text("ai_reasoning_summary"),
  createdAt: now(),
  updatedAt: updatedAt(),
});

export const pendingClarifications = pgTable("pending_clarifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  mealLogId: uuid("meal_log_id").references(() => mealLogs.id),
  question: text("question").notNull(),
  status: clarificationStatusEnum("status").notNull().default("open"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: now(),
  updatedAt: updatedAt(),
});

export const usersRelations = relations(users, ({ many }) => ({
  messages: many(whatsappMessages),
  mealLogs: many(mealLogs),
  pendingClarifications: many(pendingClarifications),
}));

export const whatsappMessagesRelations = relations(whatsappMessages, ({ one, many }) => ({
  user: one(users, {
    fields: [whatsappMessages.userId],
    references: [users.id],
  }),
  mealLogs: many(mealLogs),
}));

export const mealLogsRelations = relations(mealLogs, ({ one, many }) => ({
  user: one(users, {
    fields: [mealLogs.userId],
    references: [users.id],
  }),
  sourceMessage: one(whatsappMessages, {
    fields: [mealLogs.sourceMessageId],
    references: [whatsappMessages.id],
  }),
  pendingClarifications: many(pendingClarifications),
}));

export const pendingClarificationsRelations = relations(pendingClarifications, ({ one }) => ({
  user: one(users, {
    fields: [pendingClarifications.userId],
    references: [users.id],
  }),
  mealLog: one(mealLogs, {
    fields: [pendingClarifications.mealLogId],
    references: [mealLogs.id],
  }),
}));

export const schema = {
  users,
  whatsappMessages,
  mealLogs,
  pendingClarifications,
};

export const numericToNumber = sql<number>`0`;
