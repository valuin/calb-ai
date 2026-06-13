export type NormalizedWhatsAppMessage = {
  id: string;
  from: string;
  type: "text" | "image" | "audio" | "unknown";
  text?: string;
  mediaBuffer?: Buffer | Uint8Array;
  mediaMimeType?: string;
  timestamp: Date;
  raw: unknown;
};

export interface WhatsAppProvider {
  start(): Promise<void>;
  sendText(input: { to: string; text: string }): Promise<void>;
  onMessage(handler: (message: NormalizedWhatsAppMessage) => Promise<void>): void;
}
