import OpenAI from "openai";
import { z } from "zod";

import type { FoodAnalyzer, FoodAnalysisInput, FoodAnalysisResult } from "./analyzer";
import { FOOD_ANALYSIS_SYSTEM_PROMPT } from "./prompts";

const foodAnalysisSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  caloriesEstimate: z.number().int().nullable(),
  proteinG: z.number().nullable(),
  carbsG: z.number().nullable(),
  fatG: z.number().nullable(),
  confidence: z.number().min(0).max(1),
  needsClarification: z.boolean(),
  clarificationQuestion: z.string().optional(),
  reasoningSummary: z.string(),
});

export type OpenAiFoodAnalyzerOptions = {
  apiKey: string;
  model: string;
};

export function createOpenAiFoodAnalyzer(options: OpenAiFoodAnalyzerOptions): FoodAnalyzer {
  const client = new OpenAI({ apiKey: options.apiKey });

  return {
    async analyze(input: FoodAnalysisInput): Promise<FoodAnalysisResult> {
      const userContent =
        input.kind === "text"
          ? `Analyze this meal description: ${input.text}`
          : `Analyze this food image. Image URL or path: ${input.imageUrl ?? input.imagePath ?? "not provided"}. Caption: ${input.caption ?? ""}`;

      const completion = await client.chat.completions.create({
        model: options.model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: FOOD_ANALYSIS_SYSTEM_PROMPT },
          { role: "user", content: userContent },
        ],
      });

      const content = completion.choices[0]?.message.content;
      if (!content) throw new Error("OpenAI analyzer returned empty content");
      return foodAnalysisSchema.parse(JSON.parse(content));
    },
  };
}
