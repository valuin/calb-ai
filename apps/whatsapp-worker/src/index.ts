import { createMockFoodAnalyzer, createOpenAiFoodAnalyzer, type FoodAnalyzer } from "@calb/ai";
import { parseServerEnv } from "@calb/config";
import { handleIncomingWhatsAppMessage, type WhatsAppProvider } from "@calb/core";
import { createDb } from "@calb/db";
import { createConfiguredStorageProvider, type ObjectStorageProvider } from "@calb/storage";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createWorkerDbRepository } from "./db-repository";
import { createBaileysWhatsAppProvider } from "./providers/baileys-provider";
import { createMockWhatsAppProvider } from "./providers/mock-provider";

const env = parseServerEnv(process.env);
const provider = createProvider();
const repository = createWorkerDbRepository(createDb(env.databaseUrl));
const aiAnalyzer = createAnalyzer();
const storage = createStorageProvider();
const outbound = env.waSendReplies ? provider : createDryRunWhatsAppProvider();

provider.onMessage(async (message) => {
  try {
    const result = await handleIncomingWhatsAppMessage(message, {
      repository,
      aiAnalyzer,
      storage,
      whatsapp: outbound,
    });
    console.log(`Logged meal "${result.mealLog.title}" from ${message.from}`);
  } catch (error) {
    console.error("Failed to process WhatsApp message", error);
  }
});

await provider.start();
console.log(
  `WhatsApp worker started with ${env.waProvider} provider, ${env.storageProvider} storage, ${env.aiProvider} AI, replies=${env.waSendReplies}`,
);

function createProvider(): WhatsAppProvider {
  if (env.waProvider === "baileys") {
    const sessionDir = resolveFromWorkspace(env.waSessionDir);
    return createBaileysWhatsAppProvider({
      sessionDir,
      qrOutputPath: join(sessionDir, "latest-qr.svg"),
      processGroupMessages: env.waProcessGroupMessages,
      processOwnMessages: env.waProcessOwnMessages,
    });
  }

  return createMockWhatsAppProvider([
    {
      id: "worker-mock-1",
      from: "6281234567890",
      type: "text",
      text: "ayam geprek with rice",
      timestamp: new Date(),
      raw: { source: "mock-worker" },
    },
  ]);
}

function createAnalyzer(): FoodAnalyzer {
  if (env.aiProvider === "openai") {
    if (!env.openaiApiKey) throw new Error("OPENAI_API_KEY is required when AI_PROVIDER=openai");
    return createOpenAiFoodAnalyzer({ apiKey: env.openaiApiKey, model: env.openaiModel });
  }
  return createMockFoodAnalyzer();
}

function createStorageProvider(): ObjectStorageProvider {
  if (env.storageProvider === "r2") {
    return createConfiguredStorageProvider({
      provider: "r2",
      accountId: env.r2AccountId!,
      accessKeyId: env.r2AccessKeyId!,
      secretAccessKey: env.r2SecretAccessKey!,
      bucketName: env.r2BucketName!,
    });
  }

  return createConfiguredStorageProvider({
    provider: "local",
    localMediaDir: resolveFromWorkspace(env.localMediaDir),
    apiBaseUrl: env.apiBaseUrl,
  });
}

function createDryRunWhatsAppProvider(): Pick<WhatsAppProvider, "sendText"> {
  return {
    async sendText(input) {
      console.log(`Dry-run WhatsApp reply to ${input.to}: ${input.text}`);
    },
  };
}

function resolveFromWorkspace(path: string): string {
  if (isAbsolute(path)) return path;
  return resolve(findWorkspaceRoot(), path);
}

function findWorkspaceRoot(): string {
  let current = dirname(fileURLToPath(import.meta.url));
  while (current !== dirname(current)) {
    if (existsSync(join(current, "pnpm-workspace.yaml"))) return current;
    current = dirname(current);
  }
  return process.cwd();
}
