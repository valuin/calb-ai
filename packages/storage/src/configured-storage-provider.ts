import { createLocalStorageProvider } from "./local-storage-provider";
import { createR2StorageProvider } from "./r2-storage-provider";
import type { ObjectStorageProvider } from "./storage-provider";

export type ConfiguredStorageOptions =
  | {
      provider: "local";
      localMediaDir: string;
      apiBaseUrl: string;
    }
  | {
      provider: "r2";
      accountId: string;
      accessKeyId: string;
      secretAccessKey: string;
      bucketName: string;
    };

export function createConfiguredStorageProvider(
  options: ConfiguredStorageOptions,
): ObjectStorageProvider {
  if (options.provider === "r2") {
    return createR2StorageProvider({
      accountId: options.accountId,
      accessKeyId: options.accessKeyId,
      secretAccessKey: options.secretAccessKey,
      bucketName: options.bucketName,
    });
  }

  return createLocalStorageProvider({
    mediaDir: options.localMediaDir,
    baseUrl: options.apiBaseUrl,
  });
}
