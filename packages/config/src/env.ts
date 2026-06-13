import { z } from "zod";

const booleanFromEnv = z.union([z.boolean(), z.string(), z.undefined()]).transform((value) => {
  if (typeof value === "boolean") return value;
  if (value === undefined || value === "") return true;
  return value.toLowerCase() === "true";
});

const serverEnvSchema = z
  .object({
    DATABASE_URL: z.string().min(1),
    API_PORT: z.coerce.number().int().positive().default(3000),
    API_BASE_URL: z.string().url().default("http://localhost:3000"),
    CORS_ORIGIN: z.string().url().default("http://localhost:5173"),
    WA_PROVIDER: z.enum(["mock", "baileys"]).default("mock"),
    WA_SESSION_DIR: z.string().min(1).default("./.data/baileys-auth"),
    WA_PROCESS_GROUP_MESSAGES: booleanFromEnv.default(false),
    WA_PROCESS_OWN_MESSAGES: booleanFromEnv.default(false),
    WA_SEND_REPLIES: booleanFromEnv.default(false),
    STORAGE_PROVIDER: z.enum(["local", "r2"]).default("local"),
    LOCAL_MEDIA_DIR: z.string().min(1).default("./.data/media"),
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET_NAME: z.string().optional(),
    R2_PUBLIC_BASE_URL: z.string().optional(),
    AI_PROVIDER: z.enum(["mock", "openai"]).default("mock"),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().min(1).default("gpt-5-mini"),
    ENABLE_DEV_ROUTES: booleanFromEnv.default(true),
  })
  .superRefine((value, ctx) => {
    if (value.STORAGE_PROVIDER !== "r2") return;

    for (const key of [
      "R2_ACCOUNT_ID",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "R2_BUCKET_NAME",
    ] as const) {
      if (!value[key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${key} is required when STORAGE_PROVIDER=r2`,
          path: [key],
        });
      }
    }
  });

const clientEnvSchema = z.object({
  VITE_API_URL: z.string().url().default("http://localhost:3000"),
});

export type ServerEnv = ReturnType<typeof parseServerEnv>;
export type ClientEnv = ReturnType<typeof parseClientEnv>;

export function parseServerEnv(input: Record<string, unknown>) {
  const parsed = serverEnvSchema.parse(input);

  return {
    databaseUrl: parsed.DATABASE_URL,
    apiPort: parsed.API_PORT,
    apiBaseUrl: parsed.API_BASE_URL,
    corsOrigin: parsed.CORS_ORIGIN,
    waProvider: parsed.WA_PROVIDER,
    waSessionDir: parsed.WA_SESSION_DIR,
    waProcessGroupMessages: parsed.WA_PROCESS_GROUP_MESSAGES,
    waProcessOwnMessages: parsed.WA_PROCESS_OWN_MESSAGES,
    waSendReplies: parsed.WA_SEND_REPLIES,
    storageProvider: parsed.STORAGE_PROVIDER,
    localMediaDir: parsed.LOCAL_MEDIA_DIR,
    r2AccountId: parsed.R2_ACCOUNT_ID,
    r2AccessKeyId: parsed.R2_ACCESS_KEY_ID,
    r2SecretAccessKey: parsed.R2_SECRET_ACCESS_KEY,
    r2BucketName: parsed.R2_BUCKET_NAME,
    r2PublicBaseUrl: parsed.R2_PUBLIC_BASE_URL,
    aiProvider: parsed.AI_PROVIDER,
    openaiApiKey: parsed.OPENAI_API_KEY,
    openaiModel: parsed.OPENAI_MODEL,
    enableDevRoutes: parsed.ENABLE_DEV_ROUTES,
  };
}

export function parseClientEnv(input: Record<string, unknown>) {
  const parsed = clientEnvSchema.parse(input);

  return {
    apiUrl: parsed.VITE_API_URL,
  };
}
