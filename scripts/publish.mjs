// Publishes a merged dashboard on Vercel: node scripts/publish.mjs <name> [--api-url https://...modal.run] [--dry-run]
// The first time it makes the dashboard's own Vercel project. Later merges are published by Vercel; then this only checks them.
// It is safe to run again. --dry-run reads everything and changes nothing.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const TEAM = "policy-engine";
const ORG = "PolicyEngine";
const REPO = "dashboards";
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const apiUrl = args.includes("--api-url") ? args[args.indexOf("--api-url") + 1] : null;
const name = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--api-url") ?? "";
const root = path.resolve(import.meta.dirname, "..");
const stop = (message) => { console.error(`STOPPED: ${message}`); process.exit(1); };
const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim();
const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));

// Returns null if Vercel says that the thing doesn't exist; any other error stops the script
const vercel = (address, body) => {
  const change = body ? ["-X", "POST", "--input", "-"] : [];
  const r = spawnSync("vercel", ["api", address, "--scope", TEAM, "--raw", ...change], { input: body ? JSON.stringify(body) : undefined, encoding: "utf8" });
  if (r.error) stop(`the Vercel command didn't start (${r.error.message}). Install it with: bun add -g vercel`);
  if (r.status === 0) return JSON.parse(r.stdout);
  if (!body && /\(404\)/.test(r.stderr)) return null;
  return stop(`Vercel refused ${address}: ${r.stderr.trim().split("\n").pop()}`);
};

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) stop(`"${name}" isn't a dashboard's name`);
if (apiUrl !== null && !/^https:\/\/policyengine[a-z0-9-]*\.modal\.run$/.test(apiUrl ?? "")) stop("--api-url must be the address of a PolicyEngine Modal gateway, without a path");
const folder = `apps/${name}`;
if (!fs.existsSync(path.join(root, folder, "views.json"))) stop(`there is no dashboard ${folder}`);
const { base, views, fixtures = [], publishedFrom } = JSON.parse(fs.readFileSync(path.join(root, folder, "views.json"), "utf8"));
const settings = JSON.parse(fs.readFileSync(path.join(root, folder, "vercel.json"), "utf8"));
if (publishedFrom) stop(`${folder} is a copy. Its page is published from ${publishedFrom}`);

// Only what is merged gets published
git("fetch", "-q", "origin");
if (git("rev-parse", "HEAD") !== git("rev-parse", "origin/main")) stop("this isn't the newest main. Merge the pull request first, then: git switch main && git pull");
if (git("status", "--porcelain", "--", folder)) stop(`${folder} has changes that aren't committed`);
const commit = git("rev-parse", "HEAD"); // the whole repository counts: libraries and shared packages are part of the page

let project = vercel(`/v9/projects/${name}`);
if (project) {
  const { link, rootDirectory } = project;
  if (link?.org !== ORG || link?.repo !== REPO || rootDirectory !== folder) stop(`the Vercel project "${name}" belongs to ${link ? `${link.org}/${link.repo}` : "no repository"}, folder ${rootDirectory ?? "(root)"}. Nothing was changed`);
  console.log(`The Vercel project "${name}" exists.`);
} else {
  const wanted = { name, framework: settings.framework, rootDirectory: folder, gitRepository: { type: "github", repo: `${ORG}/${REPO}` }, enableAffectedProjectsDeployments: true };
  if (dryRun) console.log("Would make the Vercel project:", JSON.stringify(wanted));
  else { project = vercel("/v11/projects", wanted); console.log(`Made the Vercel project "${name}".`); }
}

// The address of the gateway is built into the page, so a new one needs a new deployment
const known = project && vercel(`/v9/projects/${name}/env?decrypt=true`)?.envs?.find((e) => e.key === "NEXT_PUBLIC_API_URL" && e.target.includes("production"));
const newApi = Boolean(apiUrl) && known?.value !== apiUrl;
if (newApi) {
  if (dryRun) console.log(`Would set NEXT_PUBLIC_API_URL to ${apiUrl}`);
  else vercel(`/v10/projects/${name}/env?upsert=true`, { key: "NEXT_PUBLIC_API_URL", value: apiUrl, type: "plain", target: ["production", "preview"] });
}

let deployment = project && !newApi ? vercel(`/v7/deployments?projectId=${project.id}&sha=${commit}&target=production&limit=1`)?.deployments?.[0] : undefined;
// One from before the last change of the gateway still has the old address in it, for example when this script was cut off
if (deployment && known && !(deployment.created > known.updatedAt)) deployment = undefined;
if (!deployment || ["ERROR", "CANCELED"].includes(deployment.state ?? deployment.readyState)) {
  const wanted = { name, project: name, target: "production", gitSource: { type: "github", org: ORG, repo: REPO, ref: "main", sha: commit } };
  if (dryRun) { console.log("Would start the deployment:", JSON.stringify(wanted)); process.exit(0); }
  deployment = vercel("/v13/deployments?forceNew=1", wanted);
}
const id = deployment.uid ?? deployment.id;
console.log(`Deployment ${id} of ${commit.slice(0, 8)}`);
let state, built;
for (let i = 0; i < 75; i++) {
  const now = vercel(`/v13/deployments/${id}`);
  state = now?.readyState;
  built = now?.gitSource?.sha ?? now?.meta?.githubCommitSha;
  if (["READY", "ERROR", "CANCELED", "BLOCKED"].includes(state)) break;
  await wait(8);
}
if (state !== "READY") stop(`the deployment is ${state ?? "missing"} after 10 minutes at most. See https://vercel.com/${TEAM}/${name}`);
if (built !== commit) stop(`${id} was built from ${built ?? "an unknown commit"}, not from ${commit}`);

let live;
for (let i = 0; i < 15; i++) {
  live = vercel(`/v9/projects/${name}`)?.targets?.production;
  if (live?.id === id) break;
  await wait(4);
}
if (live?.id !== id) stop(`${id} is ready, but ${live?.id ?? "nothing"} is live (commit ${live?.meta?.githubCommitSha?.slice(0, 8) ?? "unknown"}). Somebody may have gone back to an older version, or a newer merge was faster: then run this again on the newest main`);
const hosts = (live.alias ?? []).filter((a) => a.endsWith(".vercel.app")).sort((a, b) => a.length - b.length);
const host = hosts.find((a) => !a.endsWith(`-${TEAM}.vercel.app`));
if (!host) stop("the project has no public address");

// Every view and every file that it loads must answer
const problems = [];
const files = new Set();
for (const view of views) {
  const url = `https://${host}${base}${view}`;
  const r = await fetch(url);
  const html = await r.text();
  if (!r.ok || !r.headers.get("content-type")?.includes("text/html")) problems.push(`${r.status} ${url}`);
  for (const [, file] of html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|svg|png|woff2?)(?:\?[^"]*)?)"/g)) files.add(file);
}
for (const file of files) { const r = await fetch(`https://${host}${file}`); if (!r.ok) problems.push(`${r.status} https://${host}${file}`); }
if (problems.length) stop(`the page isn't complete:\n${problems.join("\n")}`);

const zone = base.replace(/\/$/, "");
const entry = (source, destination) => `  {\n    source: "${source}",\n    destination:\n      "${destination}",\n  },`;
// The website takes the slash off an address, and this page's host puts it back. Without its own line, a subpage would go round in circles.
const pages = views.filter((v) => v && !v.startsWith("?")).map((v) => v.split(/[?#]/)[0].replace(/\/$/, "")).filter(Boolean);
console.log(`
LIVE: https://${host}${base}
${views.length} views and ${files.size} files answer. This doesn't show that the results are right: open the page and look.
${fixtures.length ? `The page asks another host for results. If that is PolicyEngine's dashboard API, it refuses this address until policyengine.org${zone} is live.\n` : ""}
For policyengine.org${zone}, website/src/data/appZoneRoutes.ts in PolicyEngine/policyengine-app-v2 needs these lines, unless it has them:

In appZoneRoutes:
${entry(zone, `https://${host}${base}`)}
In appZoneAssetRoutes:
${entry(`/_zones/${name}/:path*`, `https://${host}/_zones/${name}/:path*`)}${pages.length ? `
In appZoneRewrites, before "...appZoneRoutes.flatMap":
${[...new Set(pages)].map((p) => entry(`${zone}/${p}`, `https://${host}${zone}/${p}/`)).join("\n")}` : ""}`);
