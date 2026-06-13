export type UploadObjectInput = {
  key: string;
  body: Buffer | Uint8Array | ReadableStream;
  contentType: string;
  metadata?: Record<string, string>;
};

export type UploadedObject = {
  provider: "local" | "r2";
  bucket?: string;
  key: string;
  contentType: string;
  sizeBytes?: number;
};

export interface ObjectStorageProvider {
  upload(input: UploadObjectInput): Promise<UploadedObject>;
  getSignedReadUrl(input: { key: string; expiresInSeconds: number }): Promise<string>;
  delete(input: { key: string }): Promise<void>;
}
