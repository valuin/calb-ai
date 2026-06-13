import { describe, expect, it } from "vitest";

import {
  mealStatusValues,
  messageDirectionValues,
  messageTypeValues,
  storageProviderValues,
} from ".";

describe("database enum contracts", () => {
  it("exports the canonical message and storage enum values", () => {
    expect(messageDirectionValues).toEqual(["inbound", "outbound"]);
    expect(messageTypeValues).toEqual(["text", "image", "audio", "unknown"]);
    expect(storageProviderValues).toEqual(["local", "r2"]);
  });

  it("exports the canonical meal status values", () => {
    expect(mealStatusValues).toEqual([
      "draft",
      "logged",
      "needs_clarification",
      "edited",
      "failed",
    ]);
  });
});
