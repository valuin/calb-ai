import { serve } from "@hono/node-server";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { parseServerEnv } from "@calb/config";
import { createDb } from "@calb/db";
import { createConfiguredStorageProvider } from "@calb/storage";

import { createApp } from "./app";
import { createDbRepository } from "./db-repository";

const env = parseServerEnv(process.env);
const localMediaDir = resolveFromWorkspace(env.localMediaDir);
const app = createApp({
  repository: createDbRepository(createDb(env.databaseUrl)),
  localMediaDir,
  apiBaseUrl: env.apiBaseUrl,
  storage:
    env.storageProvider === "r2"
      ? createConfiguredStorageProvider({
          provider: "r2",
          accountId: env.r2AccountId!,
          accessKeyId: env.r2AccessKeyId!,
          secretAccessKey: env.r2SecretAccessKey!,
          bucketName: env.r2BucketName!,
        })
      : createConfiguredStorageProvider({
          provider: "local",
          localMediaDir,
          apiBaseUrl: env.apiBaseUrl,
        }),
});

serve({ fetch: app.fetch, port: env.apiPort });
console.log(`API listening on http://localhost:${env.apiPort}`);

function resolveFromWorkspace(path: string): string {
  if (isAbsolute(path)) return path;
  return resolve(findWorkspaceRoot(), path);
}

function findWorkspaceRoot(): string {
  let current = dirname(fileURLToPath(import.meta.url));
  while (current !== dirname(current)) {
    if (existsSync(join(current, "pnpm-workspace.yaml"))) return current;
    current = dirname(current);
  }
  return process.cwd();
}
