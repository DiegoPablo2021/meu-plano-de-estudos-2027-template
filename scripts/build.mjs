import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, "dist");
const publicFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "firebase-config.js",
  "firebase-sync.js",
  "sw.js",
  "manifest.webmanifest",
  "icon.svg",
  "avatar-placeholder.svg",
  "icon-192.png",
  "icon-512.png",
  "src/model.js",
  "src/i18n.js",
  "src/auth-ui.js",
  "src/profile.js",
  "src/profile-ui.js",
  "src/xlsx.js",
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of publicFiles) {
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await cp(join(root, file), target);
}

console.log(`Built ${publicFiles.length} public files in dist/`);
