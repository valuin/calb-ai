import type { FoodAnalyzer, FoodAnalysisInput, FoodAnalysisResult } from "./analyzer";

const meals: Array<FoodAnalysisResult & { matches: string[] }> = [
  {
    matches: ["ayam geprek", "geprek"],
    title: "Ayam geprek + rice",
    description: "Spicy fried chicken with rice.",
    caloriesEstimate: 820,
    proteinG: 34,
    carbsG: 92,
    fatG: 32,
    confidence: 0.82,
    needsClarification: false,
    reasoningSummary: "Mock estimate based on a common ayam geprek and rice portion.",
  },
  {
    matches: ["nasi goreng", "fried rice"],
    title: "Nasi goreng",
    description: "Indonesian fried rice with egg and seasoning.",
    caloriesEstimate: 680,
    proteinG: 21,
    carbsG: 88,
    fatG: 24,
    confidence: 0.78,
    needsClarification: false,
    reasoningSummary: "Mock estimate based on a standard plate of nasi goreng.",
  },
  {
    matches: ["coffee", "kopi", "kopi susu"],
    title: "Kopi susu",
    description: "Milk coffee with sugar.",
    caloriesEstimate: 270,
    proteinG: 7,
    carbsG: 34,
    fatG: 10,
    confidence: 0.76,
    needsClarification: false,
    reasoningSummary: "Mock estimate based on a sweet milk coffee serving.",
  },
];

export function createMockFoodAnalyzer(): FoodAnalyzer {
  return {
    async analyze(input: FoodAnalysisInput): Promise<FoodAnalysisResult> {
      const searchable = getSearchableText(input);
      const match = meals.find((meal) => meal.matches.some((token) => searchable.includes(token)));
      if (match) {
        const { matches: _matches, ...result } = match;
        return result;
      }

      return {
        title: "Meal estimate needs detail",
        description: input.kind === "text" ? input.text : input.caption,
        caloriesEstimate: null,
        proteinG: null,
        carbsG: null,
        fatG: null,
        confidence: 0.42,
        needsClarification: true,
        clarificationQuestion: "What is the main food and portion size?",
        reasoningSummary:
          "Mock analyzer could not confidently identify the meal from the provided details.",
      };
    },
  };
}

function getSearchableText(input: FoodAnalysisInput): string {
  if (input.kind === "text") return input.text.toLowerCase();
  return [input.caption, input.imagePath, input.imageUrl].filter(Boolean).join(" ").toLowerCase();
}
