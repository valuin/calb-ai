import { describe, expect, it } from "vitest";

import { createApp, createMemoryRepository } from "./app";

describe("api app", () => {
  it("returns health", async () => {
    const app = createApp({ repository: createMemoryRepository() });

    const res = await app.request("/api/health");

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    await expect(res.json()).resolves.toEqual({ ok: true });
  });

  it("creates a meal log through the mock WhatsApp endpoint", async () => {
    const repository = createMemoryRepository();
    const app = createApp({ repository });

    const res = await app.request("/api/dev/mock-whatsapp-message", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        from: "628123",
        type: "text",
        text: "ayam geprek with rice",
      }),
    });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.replyText).toMatch(/Logged: Ayam geprek/);
    expect(repository.mealLogs).toHaveLength(1);
    expect(repository.messages[0]?.text).toBe("ayam geprek with rice");
  });

  it("serves dashboard summary from stored mock logs", async () => {
    const repository = createMemoryRepository();
    const app = createApp({ repository });
    const created = await app.request("/api/dev/mock-whatsapp-message", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ from: "628123", type: "text", text: "nasi goreng" }),
    });
    const body = await created.json();

    const summary = await app.request(
      `/api/dashboard/summary?userId=${body.user.id}&date=2026-06-10`,
    );

    expect(summary.status).toBe(200);
    const summaryBody = await summary.json();
    expect(summaryBody.mealCount).toBe(1);
    expect(summaryBody.totalCalories).toBe(680);
  });

  it("edits a meal estimate", async () => {
    const repository = createMemoryRepository();
    const app = createApp({ repository });
    const created = await app.request("/api/dev/mock-whatsapp-message", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ from: "628123", type: "text", text: "nasi goreng" }),
    });
    const body = await created.json();

    const edited = await app.request(`/api/meal-logs/${body.mealLog.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Nasi goreng corrected", caloriesEstimate: 700 }),
    });

    expect(edited.status).toBe(200);
    const editedBody = await edited.json();
    expect(editedBody.title).toBe("Nasi goreng corrected");
    expect(editedBody.status).toBe("edited");
  });

  it("creates unique mock message ids for parallel dev posts", async () => {
    const repository = createMemoryRepository();
    const app = createApp({ repository });

    const responses = await Promise.all(
      ["ayam geprek with rice", "nasi goreng"].map((text) =>
        app.request("/api/dev/mock-whatsapp-message", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ from: "628123", type: "text", text }),
        }),
      ),
    );

    expect(responses.map((response) => response.status)).toEqual([201, 201]);
    expect(new Set(repository.messages.map((message) => message.whatsappMessageId)).size).toBe(2);
  });

  it("serves uploaded mock image media through the media API", async () => {
    const repository = createMemoryRepository();
    const app = createApp({
      repository,
      localMediaDir: ".data/test-media",
      apiBaseUrl: "http://api.test",
    });
    await app.request("/api/dev/mock-whatsapp-message", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        from: "628123",
        type: "image",
        text: "nasi goreng",
        mockImageFixture: "nasi-goreng",
      }),
    });
    const messageId = repository.messages[0]?.id;

    const messages = await app.request("/api/messages");
    const [message] = await messages.json();
    const signedUrl = await app.request(`/api/media/${messageId}/signed-url`);
    const signedBody = await signedUrl.json();
    const raw = await app.request(new URL(signedBody.url).pathname);

    expect(message.mediaUrl).toContain("/api/media/raw/");
    expect(signedUrl.status).toBe(200);
    expect(signedBody).toMatchObject({ contentType: "image/svg+xml" });
    expect(signedBody.url).toContain("/api/media/raw/");
    expect(raw.status).toBe(200);
    expect(raw.headers.get("content-type")).toBe("image/svg+xml");
    await expect(raw.text()).resolves.toContain("nasi-goreng");
  });
});
