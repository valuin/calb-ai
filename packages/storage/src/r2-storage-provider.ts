import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import type { ObjectStorageProvider, UploadObjectInput, UploadedObject } from "./storage-provider";

export type R2StorageProviderOptions = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
};

export function createR2StorageProvider(options: R2StorageProviderOptions): ObjectStorageProvider {
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${options.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: options.accessKeyId,
      secretAccessKey: options.secretAccessKey,
    },
  });

  return {
    async upload(input: UploadObjectInput): Promise<UploadedObject> {
      const body = input.body instanceof ReadableStream ? input.body : Buffer.from(input.body);
      await client.send(
        new PutObjectCommand({
          Bucket: options.bucketName,
          Key: input.key,
          Body: body,
          ContentType: input.contentType,
          Metadata: input.metadata,
        }),
      );

      return {
        provider: "r2",
        bucket: options.bucketName,
        key: input.key,
        contentType: input.contentType,
        sizeBytes: input.body instanceof ReadableStream ? undefined : input.body.byteLength,
      };
    },

    async getSignedReadUrl(input: { key: string; expiresInSeconds: number }): Promise<string> {
      return getSignedUrl(
        client,
        new GetObjectCommand({ Bucket: options.bucketName, Key: input.key }),
        { expiresIn: input.expiresInSeconds },
      );
    },

    async delete(input: { key: string }): Promise<void> {
      await client.send(new DeleteObjectCommand({ Bucket: options.bucketName, Key: input.key }));
    },
  };
}
