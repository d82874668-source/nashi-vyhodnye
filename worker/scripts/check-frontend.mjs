import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";

const root = resolve(process.cwd(), "..");
const files = {
  html: readFileSync(resolve(root, "v5/index.html"), "utf8"),
  css: readFileSync(resolve(root, "v5/theme.css"), "utf8"),
  js: readFileSync(resolve(root, "v5/app.js"), "utf8"),
  wishmap: readFileSync(resolve(root, "v5/wishmap.html"), "utf8"),
};
new vm.Script(files.js, { filename: "v5/app.js" });
const inlineScripts = [...files.wishmap.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)]
  .map(match => match[1]).filter(code => code.trim());
inlineScripts.forEach((code, index) => new vm.Script(code, { filename: `v5/wishmap.html#script-${index + 1}` }));
const generated = readFileSync(resolve(process.cwd(), "src/v5-assets.ts"), "utf8");
const match = generated.match(/^export const v5Files = (.*);\\s*$/s);
if (!match) throw new Error("src/v5-assets.ts has an unexpected format");
const embedded = JSON.parse(match[1]);
for (const key of Object.keys(files)) {
  if (embedded[key] !== files[key]) throw new Error(`Embedded ${key} asset is out of sync`);
}
console.log("Frontend checks passed:", { appJs: "syntax OK", wishmapScripts: inlineScripts.length, embeddedAssets: Object.keys(files) });
