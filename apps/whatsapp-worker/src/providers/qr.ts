import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

import QRCode from "qrcode";

export async function saveQrSvg(qr: string, outputPath: string): Promise<void> {
  await mkdir(dirname(outputPath), { recursive: true });
  await QRCode.toFile(outputPath, qr, { type: "svg" });
  if (outputPath.endsWith(".svg")) {
    await QRCode.toFile(outputPath.replace(/\.svg$/, ".png"), qr, { type: "png", width: 960 });
  }
}
