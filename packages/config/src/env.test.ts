import { describe, expect, it } from "vitest";

import { parseClientEnv, parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("keeps mock/local defaults while requiring a database URL", () => {
    const parsed = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@example.test/db?sslmode=require",
      API_PORT: "4000",
      API_BASE_URL: "http://localhost:4000",
      CORS_ORIGIN: "http://localhost:5173",
      STORAGE_PROVIDER: undefined,
      LOCAL_MEDIA_DIR: undefined,
      WA_PROVIDER: undefined,
      WA_SEND_REPLIES: undefined,
      AI_PROVIDER: undefined,
      ENABLE_DEV_ROUTES: undefined,
    });

    expect(parsed).toMatchObject({
      apiPort: 4000,
      apiBaseUrl: "http://localhost:4000",
      corsOrigin: "http://localhost:5173",
      storageProvider: "local",
      localMediaDir: "./.data/media",
      waProvider: "mock",
      waSendReplies: false,
      aiProvider: "mock",
      enableDevRoutes: true,
    });
  });

  it("rejects a missing database URL at the server boundary", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects incomplete R2 credentials when R2 storage is selected", () => {
    expect(() =>
      parseServerEnv({
        DATABASE_URL: "postgresql://user:pass@example.test/db",
        STORAGE_PROVIDER: "r2",
        R2_ACCOUNT_ID: "account",
        R2_BUCKET_NAME: "calb-dev-media",
      }),
    ).toThrow(/R2_ACCESS_KEY_ID/);
  });
});

describe("parseClientEnv", () => {
  it("exposes only Vite-safe client configuration", () => {
    const parsed = parseClientEnv({
      VITE_API_URL: "http://localhost:3000",
      DATABASE_URL: "postgresql://secret",
      R2_SECRET_ACCESS_KEY: "secret",
    });

    expect(parsed).toEqual({ apiUrl: "http://localhost:3000" });
    expect("databaseUrl" in parsed).toBe(false);
    expect("r2SecretAccessKey" in parsed).toBe(false);
  });
});
