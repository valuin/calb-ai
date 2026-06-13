import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  buildWhatsappMediaKey,
  createConfiguredStorageProvider,
  createLocalStorageProvider,
} from ".";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { force: true, recursive: true })));
  tempDirs.length = 0;
});

describe("buildWhatsappMediaKey", () => {
  it("builds deterministic keys without raw phone numbers", () => {
    const key = buildWhatsappMediaKey({
      userId: "4a8d-user",
      messageId: "b91c-message",
      extension: "jpg",
    });

    expect(key).toBe("users/4a8d-user/messages/b91c-message/original.jpg");
    expect(key).not.toContain("+");
  });

  it("rejects path-like extensions", () => {
    expect(() =>
      buildWhatsappMediaKey({
        userId: "user",
        messageId: "message",
        extension: "../jpg",
      }),
    ).toThrow(/extension/);
  });
});

describe("createLocalStorageProvider", () => {
  it("writes and signs objects under the configured media directory", async () => {
    const dir = await mkdtemp(join(tmpdir(), "calb-storage-"));
    tempDirs.push(dir);
    const storage = createLocalStorageProvider({ mediaDir: dir, baseUrl: "http://api.test" });

    const uploaded = await storage.upload({
      key: "users/u1/messages/m1/original.svg",
      body: new TextEncoder().encode("<svg />"),
      contentType: "image/svg+xml",
      metadata: { source: "test" },
    });

    expect(uploaded).toMatchObject({
      provider: "local",
      key: "users/u1/messages/m1/original.svg",
      contentType: "image/svg+xml",
      sizeBytes: 7,
    });
    await expect(readFile(join(dir, "users/u1/messages/m1/original.svg"), "utf8")).resolves.toBe(
      "<svg />",
    );
    await expect(
      storage.getSignedReadUrl({ key: uploaded.key, expiresInSeconds: 300 }),
    ).resolves.toBe("http://api.test/api/media/raw/users%2Fu1%2Fmessages%2Fm1%2Foriginal.svg");
  });

  it("rejects traversal keys before writing", async () => {
    const dir = await mkdtemp(join(tmpdir(), "calb-storage-"));
    tempDirs.push(dir);
    const storage = createLocalStorageProvider({ mediaDir: dir, baseUrl: "http://api.test" });

    await expect(
      storage.upload({
        key: "../outside.svg",
        body: new Uint8Array(),
        contentType: "image/svg+xml",
      }),
    ).rejects.toThrow(/Invalid object key/);
  });
});

describe("createConfiguredStorageProvider", () => {
  it("creates the local provider from configured storage options", async () => {
    const dir = await mkdtemp(join(tmpdir(), "calb-storage-"));
    tempDirs.push(dir);
    const storage = createConfiguredStorageProvider({
      provider: "local",
      localMediaDir: dir,
      apiBaseUrl: "http://api.test",
    });

    const uploaded = await storage.upload({
      key: "users/u1/messages/m1/original.txt",
      body: new TextEncoder().encode("ok"),
      contentType: "text/plain",
    });

    await expect(
      storage.getSignedReadUrl({ key: uploaded.key, expiresInSeconds: 300 }),
    ).resolves.toContain("/api/media/raw/");
  });
});
