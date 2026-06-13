import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";

import type { ObjectStorageProvider, UploadObjectInput, UploadedObject } from "./storage-provider";

export type LocalStorageProviderOptions = {
  mediaDir: string;
  baseUrl: string;
};

export function createLocalStorageProvider(
  options: LocalStorageProviderOptions,
): ObjectStorageProvider & { read(input: { key: string }): Promise<Buffer> } {
  const root = resolve(options.mediaDir);

  return {
    async upload(input: UploadObjectInput): Promise<UploadedObject> {
      const target = resolveKey(root, input.key);
      const body = await toBuffer(input.body);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, body);

      return {
        provider: "local",
        key: input.key,
        contentType: input.contentType,
        sizeBytes: body.byteLength,
      };
    },

    async getSignedReadUrl(input: { key: string }): Promise<string> {
      resolveKey(root, input.key);
      const encodedKey = encodeURIComponent(input.key);
      return `${options.baseUrl.replace(/\/$/, "")}/api/media/raw/${encodedKey}`;
    },

    async delete(input: { key: string }): Promise<void> {
      await rm(resolveKey(root, input.key), { force: true });
    },

    async read(input: { key: string }): Promise<Buffer> {
      return readFile(resolveKey(root, input.key));
    },
  };
}

function resolveKey(root: string, key: string): string {
  if (!key || key.startsWith("/") || key.includes("\\") || key.split("/").includes("..")) {
    throw new Error("Invalid object key");
  }

  const resolved = resolve(root, key);
  if (resolved !== root && !resolved.startsWith(`${root}${sep}`)) {
    throw new Error("Invalid object key");
  }
  return resolved;
}

async function toBuffer(body: UploadObjectInput["body"]): Promise<Buffer> {
  if (Buffer.isBuffer(body)) return body;
  if (body instanceof Uint8Array) return Buffer.from(body);

  const chunks: Uint8Array[] = [];
  const reader = body.getReader();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
