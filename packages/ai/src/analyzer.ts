export type FoodAnalysisInput =
  | {
      kind: "text";
      text: string;
      userContext?: string;
    }
  | {
      kind: "image";
      imageUrl?: string;
      imagePath?: string;
      caption?: string;
      userContext?: string;
    };

export type FoodAnalysisResult = {
  title: string;
  description?: string;
  caloriesEstimate: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  confidence: number;
  needsClarification: boolean;
  clarificationQuestion?: string;
  reasoningSummary: string;
};

export interface FoodAnalyzer {
  analyze(input: FoodAnalysisInput): Promise<FoodAnalysisResult>;
}
