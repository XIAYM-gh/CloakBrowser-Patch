import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// License-session init entry point per Chromium build; offset is in .text (file offset).
const OLD_PROLOGUE = Buffer.from(
  "554889e54157415641554154534881ecc80000004989f780bf22010000000f84",
  "hex",
);
const NEW_PROLOGUE = Buffer.from(
  "554889e54157415641554154534881ecf80000004989f780bf2c010000000f84",
  "hex",
);
const PATCHES = {
  "159.0.8154.58.1": {
    offset: 0xe48a850 - 0x1000,
    prologue: OLD_PROLOGUE,
  },
  "159.0.8154.58.4": {
    offset: 0xedc5e00 - 0x1000,
    prologue: OLD_PROLOGUE,
  },
  "159.0.8154.58.5": {
    offset: 0xedc5f00 - 0x1000,
    prologue: OLD_PROLOGUE,
  },
  "159.0.8154.58.6": {
    offset: 0x155d6cd0 - 0x1000,
    prologue: NEW_PROLOGUE,
  },
  "159.0.8154.58.7": {
    offset: 0x1569fa30 - 0x1000,
    prologue: NEW_PROLOGUE,
  },
  "159.0.8154.58.8": {
    offset: 0x156a3800 - 0x1000,
    prologue: NEW_PROLOGUE,
  },
};
const PATCH_OPCODE = Buffer.from([0xc3]);
const cacheDir =
  process.env.CLOAKBROWSER_CACHE_DIR ||
  path.join(os.homedir(), ".cloakbrowser");

function patchBinary(binaryPath, spec) {
  const backupPath = `${binaryPath}.orig`;
  const fd = fs.openSync(binaryPath, "r+");
  try {
    const head = Buffer.alloc(spec.prologue.length);
    fs.readSync(fd, head, 0, head.length, spec.offset);

    if (head[0] === PATCH_OPCODE[0]) {
      console.log(`binary already patched: ${binaryPath}`);
      return;
    }

    if (!head.equals(spec.prologue)) {
      throw new Error(
        `unexpected bytes at ${spec.offset.toString(16)} in ${binaryPath}`,
      );
    }

    if (!fs.existsSync(backupPath)) {
      fs.copyFileSync(binaryPath, backupPath);
      fs.chmodSync(backupPath, fs.statSync(binaryPath).mode);
    }

    fs.writeSync(fd, PATCH_OPCODE, 0, 1, spec.offset);
    console.log(`patched binary: ${binaryPath}`);
  } finally {
    fs.closeSync(fd);
  }
}

if (process.platform !== "linux" || process.arch !== "x64") {
  throw new Error(
    `unsupported platform: ${process.platform} ${process.arch}`,
  );
}

const entries = fs.existsSync(cacheDir) ? fs.readdirSync(cacheDir) : [];
let found = 0;
for (const entry of entries) {
  if (!entry.startsWith("chromium-") || !entry.endsWith("-pro")) {
    continue;
  }

  const version = entry.slice("chromium-".length, -"-pro".length);
  const spec = PATCHES[version];
  if (!spec) {
    console.warn(`skipping unsupported Chromium ${version}`);
    continue;
  }

  const binaryPath = path.join(cacheDir, entry, "chrome");
  if (!fs.existsSync(binaryPath)) {
    continue;
  }

  patchBinary(binaryPath, spec);
  found++;
}

if (found === 0) {
  const supported = Object.keys(PATCHES).join(", ");
  throw new Error(
    `no supported cached binaries found in ${cacheDir} (supported: ${supported})`,
  );
}
