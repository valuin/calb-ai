import { createDb } from "./client";
import { createMealLog, createWhatsappMessage, findOrCreateUserByWhatsappNumber } from "./queries";
import { randomUUID } from "node:crypto";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to seed the database");
}

const db = createDb(databaseUrl);
const user = await findOrCreateUserByWhatsappNumber(db, {
  whatsappNumber: "6281234567890",
  displayName: "Demo User",
});

const message = await createWhatsappMessage(db, {
  userId: user.id,
  whatsappMessageId: `seed-${randomUUID()}`,
  direction: "inbound",
  type: "text",
  text: "ayam geprek with rice",
  rawPayload: { seed: true },
});

await createMealLog(db, {
  userId: user.id,
  sourceMessageId: message.id,
  title: "Ayam geprek + rice",
  description: "Seeded demo meal",
  caloriesEstimate: 820,
  proteinG: "34",
  carbsG: "92",
  fatG: "32",
  confidence: "0.82",
  status: "logged",
  aiReasoningSummary: "Seeded mock estimate.",
});

console.log("Seeded demo data");
