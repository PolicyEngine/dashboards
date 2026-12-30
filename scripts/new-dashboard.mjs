// Makes a new dashboard from the template: bun scripts/new-dashboard.mjs <name> <country> "<title>" [address]
// Example: bun scripts/new-dashboard.mjs ctc-restoration us "Restoring the child tax credit"
// The country is us, uk or another two letters, or "both" for a page at /<name> that covers several.
// The address on policyengine.org is /<country>/<name> unless you give another, such as /us/ctc.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [name = "", country = "", title = "", zone = country === "both" ? `/${name}` : `/${country}/${name}`] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const folder = path.join(root, "apps", name);
const stop = (message) => { console.error(message); process.exit(1); };
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) stop(`"${name}" isn't a name: use small letters, digits and single hyphens.`);
if (!/^([a-z]{2}|both)$/.test(country)) stop(`"${country}" isn't a country: use two letters, such as us or uk, or "both".`);
const start = country === "both" ? "/" : `/${country}/`;
if (!zone.startsWith(start) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(zone.slice(start.length))) stop(`"${zone}" isn't an address like ${start}ctc.`);
if (!title.trim() || /['"\\<>{}\n]/.test(title)) stop("Give a title without quotation marks, brackets or backslashes. You can change it in the files later.");
// plan.yaml may be there already; nothing else may
if (fs.existsSync(folder) && fs.readdirSync(folder).some((f) => f !== "plan.yaml")) stop(`apps/${name} exists already.`);

const words = { __NAME__: name, __ZONE__: zone, __COUNTRY__: country === "both" ? "us" : country, __TITLE__: title.trim() };
const template = path.join(root, "template");
for (const file of fs.readdirSync(template, { recursive: true })) {
  const from = path.join(template, file);
  if (!fs.statSync(from).isFile()) continue;
  const to = path.join(folder, file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, fs.readFileSync(from, "utf8").replace(/__(NAME|ZONE|COUNTRY|TITLE)__/g, (word) => words[word]));
}
execFileSync("bun", ["install"], { cwd: root, stdio: "inherit" });
execFileSync("node", ["scripts/check-folder.mjs", name], { cwd: root, stdio: "inherit" });
