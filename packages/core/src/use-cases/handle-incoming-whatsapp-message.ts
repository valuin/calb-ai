import type { FoodAnalyzer, FoodAnalysisResult } from "@calb/ai";
import {
  buildWhatsappMediaKey,
  type ObjectStorageProvider,
  type UploadedObject,
} from "@calb/storage";

import { buildMealReply } from "../replies";
import type { NormalizedWhatsAppMessage } from "../types/whatsapp";

export type MealLogRepository = {
  findOrCreateUserByWhatsappNumber(input: {
    whatsappNumber: string;
    displayName?: string | null;
  }): Promise<{ id: string; whatsappNumber: string }>;
  createWhatsappMessage(input: {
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
  }): Promise<{ id: string }>;
  createMealLog(input: {
    userId: string;
    sourceMessageId: string;
    title: string;
    description?: string | null;
    caloriesEstimate: number | null;
    proteinG: string | null;
    carbsG: string | null;
    fatG: string | null;
    confidence: string;
    status: "logged" | "needs_clarification" | "failed";
    aiReasoningSummary: string;
  }): Promise<{ id: string; title: string; status: string }>;
  createPendingClarification(input: {
    userId: string;
    mealLogId: string;
    question: string;
    status: "open";
    expiresAt: Date;
  }): Promise<{ id: string }>;
};

export type HandleIncomingWhatsAppDeps = {
  repository: MealLogRepository;
  aiAnalyzer: FoodAnalyzer;
  storage?: ObjectStorageProvider;
  whatsapp: Pick<{ sendText(input: { to: string; text: string }): Promise<void> }, "sendText">;
};

export async function handleIncomingWhatsAppMessage(
  message: NormalizedWhatsAppMessage,
  deps: HandleIncomingWhatsAppDeps,
) {
  const user = await deps.repository.findOrCreateUserByWhatsappNumber({
    whatsappNumber: message.from,
  });
  const uploaded = await uploadMediaIfPresent(message, user.id, deps.storage);
  const savedMessage = await deps.repository.createWhatsappMessage({
    userId: user.id,
    whatsappMessageId: message.id,
    direction: "inbound",
    type: message.type,
    text: message.text,
    mediaStorageProvider: uploaded?.provider ?? null,
    mediaBucket: uploaded?.bucket ?? null,
    mediaKey: uploaded?.key ?? null,
    mediaMimeType: uploaded?.contentType ?? message.mediaMimeType ?? null,
    mediaSizeBytes: uploaded?.sizeBytes ?? null,
    rawPayload: message.raw,
  });

  const analysis = await deps.aiAnalyzer.analyze({
    kind: message.type === "image" ? "image" : "text",
    text: message.text ?? "",
    caption: message.text,
    imagePath: uploaded?.key,
  });
  const mealLog = await deps.repository.createMealLog({
    userId: user.id,
    sourceMessageId: savedMessage.id,
    title: analysis.title,
    description: analysis.description,
    caloriesEstimate: analysis.caloriesEstimate,
    proteinG: macroToDb(analysis.proteinG),
    carbsG: macroToDb(analysis.carbsG),
    fatG: macroToDb(analysis.fatG),
    confidence: analysis.confidence.toString(),
    status: analysis.needsClarification ? "needs_clarification" : "logged",
    aiReasoningSummary: analysis.reasoningSummary,
  });

  if (analysis.needsClarification && analysis.clarificationQuestion) {
    const expiresAt = new Date(message.timestamp);
    expiresAt.setHours(expiresAt.getHours() + 24);
    await deps.repository.createPendingClarification({
      userId: user.id,
      mealLogId: mealLog.id,
      question: analysis.clarificationQuestion,
      status: "open",
      expiresAt,
    });
  }

  const replyText = buildMealReply(analysis);
  await deps.whatsapp.sendText({ to: message.from, text: replyText });

  return { user, message: savedMessage, mealLog, analysis, replyText };
}

async function uploadMediaIfPresent(
  message: NormalizedWhatsAppMessage,
  userId: string,
  storage: ObjectStorageProvider | undefined,
): Promise<UploadedObject | undefined> {
  if (message.type !== "image" || !message.mediaBuffer) return undefined;
  if (!storage) throw new Error("Storage provider is required for image messages");

  return storage.upload({
    key: buildWhatsappMediaKey({
      userId,
      messageId: message.id,
      extension: extensionFromMimeType(message.mediaMimeType ?? "application/octet-stream"),
    }),
    body: message.mediaBuffer,
    contentType: message.mediaMimeType ?? "application/octet-stream",
    metadata: { whatsappMessageId: message.id },
  });
}

function extensionFromMimeType(mimeType: string): string {
  const subtype = mimeType.split("/")[1]?.split(";")[0]?.trim().toLowerCase();
  if (!subtype) return "bin";
  if (subtype === "jpeg") return "jpg";
  if (subtype === "svg+xml") return "svg";
  return subtype.replace(/[^a-z0-9]/g, "");
}

function macroToDb(value: FoodAnalysisResult["proteinG"]): string | null {
  return value === null ? null : value.toString();
}
