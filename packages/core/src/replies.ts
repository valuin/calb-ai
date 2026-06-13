import type { FoodAnalysisResult } from "@calb/ai";

export function buildMealReply(result: FoodAnalysisResult): string {
  if (result.needsClarification) {
    return `I can log this, but I need one detail first: ${result.clarificationQuestion ?? "what portion size was this?"}`;
  }

  return [
    `Logged: ${result.title}, estimated ~${result.caloriesEstimate ?? "unknown"} kcal.`,
    "",
    "Approx macros:",
    `Protein: ${formatMacro(result.proteinG)}`,
    `Carbs: ${formatMacro(result.carbsG)}`,
    `Fat: ${formatMacro(result.fatG)}`,
    "",
    "This is an estimate. You can correct it from the dashboard.",
  ].join("\n");
}

function formatMacro(value: number | null): string {
  return value === null ? "unknown" : `${value}g`;
}
