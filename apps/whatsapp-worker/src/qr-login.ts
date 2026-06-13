import { createBaileysWhatsAppProvider } from "./providers/baileys-provider";

const sessionDir = process.env.WA_SESSION_DIR ?? "../../.data/wa-qr-session";
const qrOutputPath = process.env.WA_QR_OUTPUT_PATH ?? "../../.data/wa-qr-session/latest-qr.svg";
const keepAliveMs = Number(process.env.WA_QR_KEEP_ALIVE_MS ?? 300_000);

const provider = createBaileysWhatsAppProvider({ sessionDir, qrOutputPath });
provider.onMessage(async () => {});
await provider.start();

console.log(`Waiting for WhatsApp QR at ${qrOutputPath}`);
setTimeout(() => process.exit(0), keepAliveMs);
