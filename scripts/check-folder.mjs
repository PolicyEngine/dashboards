// Checks the settings of one dashboard: node scripts/check-folder.mjs <name>
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const name = process.argv[2] ?? "";
const dir = path.join(root, "apps", name);
const problems = [];
const read = (file) => {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { problems.push(`${path.relative(root, file)}: ${e.message}`); return {}; }
};
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || !fs.existsSync(dir)) {
  console.error(`There is no dashboard apps/${name}. A name has small letters, digits and single hyphens.`);
  process.exit(2);
}

const { catalog, catalogs } = read(path.join(root, "package.json")).workspaces;
const app = read(path.join(dir, "package.json"));
const libraries = { ...app.dependencies, ...app.devDependencies };
const usesKit = "@policyengine/ui-kit" in libraries;
for (const [library, version] of Object.entries(libraries)) {
  const list = { "catalog:": catalog, "catalog:kit": catalogs.kit }[version];
  if (version === "workspace:*") {
    if (!fs.existsSync(path.join(root, "packages", library.replace("@policyengine/", ""), "package.json"))) problems.push(`package.json: there is no shared package ${library}`);
    continue;
  }
  if (!list) problems.push(`package.json: ${library} has "${version}". Write "catalog:" or "catalog:kit"`);
  else if (!(library in list)) problems.push(`package.json: ${library} is not in the list that "${version}" names`);
  else if (usesKit && version === "catalog:" && library in catalogs.kit) problems.push(`package.json: ${library} must be "catalog:kit" in a dashboard that uses the design kit`);
}
for (const script of ["build", "start", ...(usesKit ? ["test"] : [])]) if (!app.scripts?.[script]) problems.push(`package.json: no "${script}" script`);
if (usesKit && app.name !== name) problems.push(`package.json: the name is "${app.name}", not "${name}"`);

const { base = "", views, fixtures = [], shows = {}, publishedFrom } = read(path.join(dir, "views.json"));
if (typeof base !== "string" || !/^\/([a-z]{2}\/)?[a-z0-9]+(-[a-z0-9]+)*\/?$/.test(base)) problems.push(`views.json: "base" must be the address on policyengine.org, like "/us/${name}/"`);
if (!Array.isArray(views) || !views.length || views.some((v) => typeof v !== "string") || new Set(views).size !== views.length) problems.push('views.json: "views" must be a list with every view once, for example ["", "method/"]');
if (!Array.isArray(fixtures)) problems.push('views.json: "fixtures" must be a list');
else for (const f of fixtures) if (typeof f?.url !== "string" || !f.url || !fs.existsSync(path.join(dir, String(f.file)))) problems.push(`views.json: a fixture needs "url" and an existing "file": ${JSON.stringify(f)}`);
if (usesKit && Array.isArray(views)) {
  for (const view of views) if (typeof shows[view] !== "string" || shows[view].length < 4) problems.push(`views.json: "shows" needs a text for the view "${view}" that is there only once its results are`);
  if (new Set(Object.values(shows)).size !== Object.values(shows).length) problems.push('views.json: two views have the same text in "shows", so a page stuck on one of them would pass');
}
if (publishedFrom !== undefined && !/^PolicyEngine\/[\w.-]+$/.test(publishedFrom)) problems.push('views.json: "publishedFrom" must name a repository, like "PolicyEngine/bus-fare-cap"');

const vercel = read(path.join(dir, "vercel.json"));
if (usesKit && vercel.framework !== null) problems.push('vercel.json: "framework" must be null, because the page is built as plain files');
if (vercel.framework === null) {
  // Plain files. Vercel finds a page only through these three rewrites; ":path*" would miss addresses that end in a slash.
  const page = String(base).replace(/\/$/, "");
  const needed = { [`/_zones/${name}/_next/:path*`]: "/_next/:path*", [page]: "/", [`${page}/:path(.*)`]: "/:path" };
  const found = Object.fromEntries((vercel.rewrites ?? []).map((r) => [r.source, r.destination]));
  for (const [source, destination] of Object.entries(needed)) if (found[source] !== destination) problems.push(`vercel.json: no rewrite from "${source}" to "${destination}"`);
  if (!vercel.trailingSlash) problems.push('vercel.json: "trailingSlash" must be true');
  if (vercel.outputDirectory !== "out") problems.push('vercel.json: "outputDirectory" must be "out"');
  if (!app.scripts?.start?.includes("scripts/serve.mjs")) problems.push('package.json: "start" must be "bun ../../scripts/serve.mjs"');
}
for (const extra of ["bun.lock", "package-lock.json", "yarn.lock", ".git", ".github"]) if (fs.existsSync(path.join(dir, extra))) problems.push(`${extra} doesn't belong in a dashboard's folder`);

console.log(problems.length ? `apps/${name} has ${problems.length} problem(s):\n${problems.map((p) => `- ${p}`).join("\n")}` : `apps/${name}: the settings are right.`);
process.exitCode = problems.length ? 1 : 0;
