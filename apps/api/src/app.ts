import { Hono } from "hono";
import { cors } from "hono/cors";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { createMockFoodAnalyzer } from "@calb/ai";
import { handleIncomingWhatsAppMessage, type MealLogRepository } from "@calb/core";
import { createLocalStorageProvider, type ObjectStorageProvider } from "@calb/storage";

const mockMessageSchema = z.object({
  from: z.string().min(1),
  type: z.enum(["text", "image"]),
  text: z.string().optional(),
  mockImageFixture: z.enum(["nasi-goreng", "ayam-geprek", "coffee"]).optional(),
});

type StoredUser = { id: string; whatsappNumber: string; displayName?: string | null };
type StoredMessage = {
  id: string;
  userId: string;
  whatsappMessageId: string;
  direction: "inbound" | "outbound";
  type: "text" | "image" | "audio" | "unknown";
  text?: string | null;
  mediaStorageProvider?: "local" | "r2" | null;
  mediaBucket?: string | null;
  mediaKey?: string | null;
  mediaMimeType?: string | null;
  mediaSizeBytes?: number | null;
  rawPayload?: unknown;
  createdAt: Date;
};
type StoredMealLog = {
  id: string;
  userId: string;
  sourceMessageId: string | null;
  title: string;
  description?: string | null;
  caloriesEstimate: number | null;
  proteinG: string | null;
  carbsG: string | null;
  fatG: string | null;
  confidence: string | null;
  status: string;
  aiReasoningSummary: string | null;
  mealTime: Date;
};

export type AppRepository = MealLogRepository & {
  listUsers(): Promise<UserDto[]>;
  listMessages(): Promise<MessageDto[]>;
  listMealLogs(): Promise<MealDto[]>;
  updateMealLog(id: string, input: MealLogPatch): Promise<MealDto | undefined>;
  getDashboardSummary(input: { userId: string; date: string }): Promise<DashboardSummary>;
};

export type UserDto = StoredUser;
export type MessageDto = StoredMessage & { mediaUrl?: string | null };
export type MealDto = StoredMealLog;
export type MealLogPatch = Partial<
  Pick<
    MealDto,
    "title" | "description" | "caloriesEstimate" | "proteinG" | "carbsG" | "fatG" | "mealTime"
  >
>;
export type DashboardSummary = {
  date: string;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  mealCount: number;
  meals: MealDto[];
};

export type MemoryRepository = AppRepository & {
  users: StoredUser[];
  messages: StoredMessage[];
  mealLogs: StoredMealLog[];
};

type MediaStorage = ObjectStorageProvider & {
  read?: (input: { key: string }) => Promise<Buffer>;
};

export function createApp(
  options: {
    repository?: AppRepository;
    localMediaDir?: string;
    apiBaseUrl?: string;
    storage?: MediaStorage;
  } = {},
) {
  const repository = options.repository ?? createMemoryRepository();
  const app = new Hono();
  const aiAnalyzer = createMockFoodAnalyzer();
  const storage =
    options.storage ??
    createLocalStorageProvider({
      mediaDir: options.localMediaDir ?? "./.data/media",
      baseUrl: options.apiBaseUrl ?? "http://localhost:3000",
    });

  app.use("/api/*", cors({ origin: "*" }));
  app.get("/api/health", (c) => c.json({ ok: true }));

  app.get("/api/users", async (c) => {
    return c.json(await repository.listUsers());
  });

  app.get("/api/messages", async (c) => {
    return c.json(await withMediaUrls(await repository.listMessages(), storage));
  });

  app.get("/api/meal-logs", async (c) => {
    return c.json(await repository.listMealLogs());
  });

  app.get("/api/media/:messageId/signed-url", async (c) => {
    const message = (await repository.listMessages()).find(
      (row) => row.id === c.req.param("messageId"),
    );
    if (!message?.mediaKey) return c.json({ error: "Media not found" }, 404);

    return c.json({
      url: await storage.getSignedReadUrl({ key: message.mediaKey, expiresInSeconds: 300 }),
      contentType: message.mediaMimeType,
      sizeBytes: message.mediaSizeBytes,
    });
  });

  app.get("/api/media/raw/*", async (c) => {
    if (!storage.read) return c.json({ error: "Raw media is unavailable" }, 404);
    const key = decodeURIComponent(c.req.path.slice("/api/media/raw/".length));
    const message = (await repository.listMessages()).find((row) => row.mediaKey === key);
    if (!message?.mediaKey) return c.json({ error: "Media not found" }, 404);

    const body = await storage.read({ key: message.mediaKey });
    return new Response(new Uint8Array(body), {
      headers: {
        "content-type": message.mediaMimeType ?? "application/octet-stream",
        "cache-control": "private, max-age=300",
      },
    });
  });

  app.get("/api/dashboard/summary", async (c) => {
    const userId = c.req.query("userId");
    const date = c.req.query("date");
    if (!userId || !date) return c.json({ error: "userId and date are required" }, 400);
    return c.json(await repository.getDashboardSummary({ userId, date }));
  });

  app.patch("/api/meal-logs/:id", async (c) => {
    const input = mealLogPatchSchema.parse(await c.req.json());
    const updated = await repository.updateMealLog(c.req.param("id"), input);
    if (!updated) return c.json({ error: "Meal log not found" }, 404);
    return c.json(updated);
  });

  app.post("/api/dev/mock-whatsapp-message", async (c) => {
    const parsed = mockMessageSchema.safeParse(await c.req.json());
    if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);
    const messageId = `mock-${randomUUID()}`;
    const mediaBuffer =
      parsed.data.type === "image"
        ? new TextEncoder().encode(mockSvg(parsed.data.mockImageFixture))
        : undefined;

    const result = await handleIncomingWhatsAppMessage(
      {
        id: messageId,
        from: parsed.data.from,
        type: parsed.data.type,
        text: parsed.data.text ?? parsed.data.mockImageFixture,
        mediaBuffer,
        mediaMimeType: mediaBuffer ? "image/svg+xml" : undefined,
        timestamp: new Date("2026-06-10T00:00:00.000Z"),
        raw: parsed.data,
      },
      {
        repository,
        aiAnalyzer,
        storage: mediaBuffer ? storage : undefined,
        whatsapp: { sendText: async () => {} },
      },
    );

    return c.json(result, 201);
  });

  return app;
}

export function createMemoryRepository(): MemoryRepository {
  const users: StoredUser[] = [];
  const messages: StoredMessage[] = [];
  const mealLogs: StoredMealLog[] = [];

  return {
    users,
    messages,
    mealLogs,
    async findOrCreateUserByWhatsappNumber(input) {
      const existing = users.find((user) => user.whatsappNumber === input.whatsappNumber);
      if (existing) return existing;
      const user = {
        id: `user-${users.length + 1}`,
        whatsappNumber: input.whatsappNumber,
        displayName: input.displayName,
      };
      users.push(user);
      return user;
    },
    async createWhatsappMessage(input) {
      const message = { id: `message-${messages.length + 1}`, createdAt: new Date(), ...input };
      messages.push(message);
      return message;
    },
    async createMealLog(input) {
      const mealLog = { id: `meal-${mealLogs.length + 1}`, mealTime: new Date(), ...input };
      mealLogs.push(mealLog);
      return mealLog;
    },
    async createPendingClarification(input) {
      return { id: "clarification-1", ...input };
    },
    async listUsers() {
      return users;
    },
    async listMessages() {
      return messages;
    },
    async listMealLogs() {
      return mealLogs;
    },
    async updateMealLog(id, input) {
      const index = mealLogs.findIndex((mealLog) => mealLog.id === id);
      if (index === -1) return undefined;
      mealLogs[index] = { ...mealLogs[index], ...input, status: "edited" };
      return mealLogs[index];
    },
    async getDashboardSummary(input) {
      const meals = mealLogs.filter((meal) => meal.userId === input.userId);
      return {
        date: input.date,
        totalCalories: meals.reduce((sum, meal) => sum + (meal.caloriesEstimate ?? 0), 0),
        totalProteinG: sumNumeric(meals.map((meal) => meal.proteinG)),
        totalCarbsG: sumNumeric(meals.map((meal) => meal.carbsG)),
        totalFatG: sumNumeric(meals.map((meal) => meal.fatG)),
        mealCount: meals.length,
        meals,
      };
    },
  };
}

function sumNumeric(values: Array<string | null>): number {
  return values.reduce((sum, value) => sum + (value ? Number(value) : 0), 0);
}

async function withMediaUrls(messages: MessageDto[], storage: MediaStorage): Promise<MessageDto[]> {
  return Promise.all(
    messages.map(async (message) => ({
      ...message,
      mediaUrl: message.mediaKey
        ? await storage.getSignedReadUrl({ key: message.mediaKey, expiresInSeconds: 300 })
        : null,
    })),
  );
}

function mockSvg(fixture = "nasi-goreng") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#f8fafc"/><text x="24" y="128" font-size="28">${fixture}</text></svg>`;
}

const mealLogPatchSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  caloriesEstimate: z.number().int().nullable().optional(),
  proteinG: z.string().nullable().optional(),
  carbsG: z.string().nullable().optional(),
  fatG: z.string().nullable().optional(),
  mealTime: z.coerce.date().optional(),
});
