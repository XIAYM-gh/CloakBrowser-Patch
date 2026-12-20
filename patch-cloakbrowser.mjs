import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const TARGET_VERSION = "159.0.8154.58.1";
// e48a850 is the license-session init entry; e48a850 - 0x1000 is its file offset in .text.
const PATCH_OFFSET = 0xe48a850 - 0x1000;
const ORIGINAL_PROLOGUE = Buffer.from("554889e541574156", "hex");
const PATCH_OPCODE = Buffer.from([0xc3]);

const cacheDir =
  process.env.CLOAKBROWSER_CACHE_DIR ||
  path.join(os.homedir(), ".cloakbrowser");

function patchBinary() {
  if (process.platform !== "linux" || process.arch !== "x64") {
    throw new Error(
      `unsupported platform: ${process.platform} ${process.arch}`,
    );
  }

  const marker = path.join(cacheDir, `latest_pro_version_linux-x64`);
  const version = fs.readFileSync(marker, "utf8").trim();
  if (version !== TARGET_VERSION) {
    throw new Error(`expected Chromium ${TARGET_VERSION}, got ${version}`);
  }

  const binaryPath = path.join(cacheDir, `chromium-${version}-pro`, "chrome");
  const backupPath = `${binaryPath}.orig`;
  const fd = fs.openSync(binaryPath, "r+");
  try {
    const head = Buffer.alloc(ORIGINAL_PROLOGUE.length);
    fs.readSync(fd, head, 0, head.length, PATCH_OFFSET);

    if (head[0] === PATCH_OPCODE[0]) {
      console.log(`binary already patched: ${binaryPath}`);
      return;
    }

    if (!head.equals(ORIGINAL_PROLOGUE)) {
      throw new Error(
        `unexpected bytes at ${PATCH_OFFSET.toString(16)}: ${head.toString("hex")}`,
      );
    }

    if (!fs.existsSync(backupPath)) {
      fs.copyFileSync(binaryPath, backupPath);
      fs.chmodSync(backupPath, fs.statSync(binaryPath).mode);
    }

    fs.writeSync(fd, PATCH_OPCODE, 0, 1, PATCH_OFFSET);
    console.log(`patched binary: ${binaryPath}`);
  } finally {
    fs.closeSync(fd);
  }
}

patchBinary();
