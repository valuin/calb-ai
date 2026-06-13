import {
  Browsers,
  fetchLatestBaileysVersion,
  makeWASocket,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";

const phoneNumber = process.env.WA_PAIRING_PHONE?.replace(/\D/g, "");
if (!phoneNumber) throw new Error("WA_PAIRING_PHONE is required, e.g. 6281234567890");

const sessionDir = process.env.WA_SESSION_DIR ?? "../../.data/wa-pairing-session";
const keepAliveMs = Number(process.env.WA_PAIRING_KEEP_ALIVE_MS ?? 300_000);
const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
const { version } = await fetchLatestBaileysVersion();
const sock = makeWASocket({
  auth: state,
  browser: Browsers.macOS("Calb AI"),
  version,
  printQRInTerminal: false,
});

sock.ev.on("creds.update", saveCreds);
sock.ev.on("connection.update", (update) => {
  if (update.connection) console.log(`connection=${update.connection}`);
  if (update.connection === "close") {
    const statusCode = (update.lastDisconnect?.error as Boom | undefined)?.output?.statusCode;
    console.log(`disconnect=${statusCode ?? "unknown"}`);
  }
});

if (sock.authState.creds.registered) {
  console.log("This session is already registered.");
} else {
  await delay(3_000);
  const code = await sock.requestPairingCode(phoneNumber);
  console.log(`PAIRING_CODE=${code}`);
  console.log("Open WhatsApp > Linked devices > Link with phone number instead.");
}

setTimeout(() => process.exit(0), keepAliveMs);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
