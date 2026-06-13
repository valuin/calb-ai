import { describe, expect, it } from "vitest";

import { createMockFoodAnalyzer } from ".";

describe("createMockFoodAnalyzer", () => {
  it("estimates a recognized text meal", async () => {
    const analyzer = createMockFoodAnalyzer();

    const result = await analyzer.analyze({
      kind: "text",
      text: "ayam geprek with rice",
    });

    expect(result).toMatchObject({
      title: "Ayam geprek + rice",
      caloriesEstimate: 820,
      proteinG: 34,
      needsClarification: false,
    });
    expect(result.reasoningSummary).toMatch(/estimate/i);
  });

  it("returns a low confidence clarification for vague text", async () => {
    const analyzer = createMockFoodAnalyzer();

    const result = await analyzer.analyze({ kind: "text", text: "food" });

    expect(result.confidence).toBeLessThan(0.65);
    expect(result.needsClarification).toBe(true);
    expect(result.clarificationQuestion).toMatch(/portion/i);
  });

  it("estimates a mock image by caption or fixture hint", async () => {
    const analyzer = createMockFoodAnalyzer();

    const result = await analyzer.analyze({
      kind: "image",
      caption: "nasi goreng",
      imagePath: "./fixtures/nasi-goreng.svg",
    });

    expect(result.title).toBe("Nasi goreng");
    expect(result.caloriesEstimate).toBe(680);
  });
});
