import { readFile, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { saveQrSvg } from "./qr";

const paths: string[] = [];

afterEach(async () => {
  await Promise.all(paths.map((path) => rm(path, { force: true })));
  paths.length = 0;
});

describe("saveQrSvg", () => {
  it("writes a scannable SVG QR file", async () => {
    const path = join(tmpdir(), `calb-qr-${randomUUID()}.svg`);
    paths.push(path);

    await saveQrSvg("qr text", path);

    await expect(readFile(path, "utf8")).resolves.toMatch(/<svg/);
  });
});
