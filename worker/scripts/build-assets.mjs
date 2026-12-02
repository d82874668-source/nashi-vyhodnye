import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.cwd(), "..");
const files = {
  html: readFileSync(resolve(root, "v5/index.html"), "utf8"),
  css: readFileSync(resolve(root, "v5/theme.css"), "utf8"),
  js: readFileSync(resolve(root, "v5/app.js"), "utf8"),
  wishmap: readFileSync(resolve(root, "v5/wishmap.html"), "utf8"),
};
writeFileSync(resolve(process.cwd(), "src/v5-assets.ts"), `export const v5Files = ${JSON.stringify(files)};\\n`);
console.log("Embedded v5 assets synced:", Object.fromEntries(Object.entries(files).map(([key, value]) => [key, value.length])));
