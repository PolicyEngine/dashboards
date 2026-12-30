// Compares two builds of one dashboard: text, links, titles, errors and pictures of every view, at two widths.
// Usage: node compare.mjs <old app folder> <new app folder> <result folder>
// A new dashboard has no old version: give "none", and it only checks that every view opens without errors.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import pixelmatch from "pixelmatch";
import { chromium } from "playwright";
import { PNG } from "pngjs";

const isNew = process.argv[2] === "none";
const [oldApp, newApp, out] = process.argv.slice(2).map((p) => path.resolve(p));
const settings = (app) => JSON.parse(fs.readFileSync(path.join(app, "views.json"), "utf8"));
const { base, views: newViews } = settings(newApp);
// Answers to a page's requests to other hosts: "fixtures": [{ "method": "POST", "url": "/api/economy/compare", "status": 201, "file": "fixtures/start.json" }]
// Add "contains": "<text>" to tell requests to one address apart by what they send.
const fixturesOf = (app) => (settings(app).fixtures ?? []).map((f) => ({ method: "GET", status: 200, ...f, body: fs.readFileSync(path.join(app, f.file), "utf8") }));
// What a view must show before it counts as loaded: "shows": { "?tab=states": "Change in poverty by state" }
// Each side waits for its own text. Otherwise a slow dashboard would be pictured half loaded on one side only.
const labelled = process.env.VISIBLE_CHANGE === "true";
// A view may leave the list only with the label. Without it the check fails, because later changes to that view would go unseen.
const gone = isNew ? [] : settings(oldApp).views.filter((v) => !newViews.includes(v));
const views = [...new Set([...(labelled ? [] : gone), ...newViews])];
if (gone.length) console.log(`Views taken off the list in views.json: ${gone.join(", ")}`);
if (!views.length) throw new Error("views.json names no views");
const WIDTHS = [1280, 390];
const FEWEST = 200; // characters; a page with less has probably failed to load
const ALLOWED = 0.01; // percent of pixels; below this is noise from drawing text
fs.mkdirSync(out, { recursive: true });

const sides = [
  { name: "old", dir: oldApp, port: 4101 },
  { name: "new", dir: newApp, port: 4102 },
].filter((s) => !isNew || s.name === "new");
for (const s of sides) {
  s.fixtures = fixturesOf(s.dir);
  s.shows = settings(s.dir).shows ?? {};
  s.server = spawn("bun", ["run", "start", "--port", String(s.port)], { cwd: s.dir, stdio: "ignore", detached: true });
}
const stop = () => sides.forEach((s) => { try { process.kill(-s.server.pid); } catch { /* already gone */ } });
process.on("exit", stop);

const ready = async (url) => {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} did not start`);
};

const read = () => ({
  title: document.title,
  description: document.querySelector('meta[name="description"]')?.content ?? "",
  text: document.body.innerText,
  chart: [...document.querySelectorAll("svg text")].map((e) => e.textContent).join("|"),
  links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).join("\n"),
});

const browser = await chromium.launch();
const open = async (side, view, width) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce", timezoneId: "Europe/London" });
  const page = await context.newPage();
  const errors = [];
  // Outside hosts stay out of the test; fonts are part of the look. A page that needs results from another host
  // gets them from its fixtures. Without one it would show an error message, so that is a fault too.
  await page.route((u) => u.hostname !== "localhost" && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), (r) => {
    const url = r.request().url();
    const answer = side.fixtures.find((f) => f.method === r.request().method() && url.includes(f.url) && (!f.contains || (r.request().postData() ?? "").includes(f.contains)));
    if (answer) return r.fulfill({ status: answer.status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: answer.body });
    if (["fetch", "xhr"].includes(r.request().resourceType()) && !/(^|\.)(google-analytics|googletagmanager|analytics\.google|vercel-insights|vercel-scripts)\.com$/.test(new URL(url).hostname)) errors.push(`no fixture for ${r.request().method()} ${url.split("?")[0]}`);
    return r.abort();
  });
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  page.on("response", (r) => r.url().includes("localhost") && r.status() >= 400 && errors.push(`${r.status()} ${new URL(r.url()).pathname}`));
  await page.goto(`http://localhost:${side.port}${base}${view}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready.then(() => 1));
  const wanted = side.shows[view];
  if (wanted) {
    const there = (text) => `${document.body.innerText}\n${[...document.querySelectorAll("svg text")].map((e) => e.textContent).join("\n")}`.includes(text);
    await page.waitForFunction(there, wanted, { timeout: 20000 }).catch(() => errors.push(`doesn't show "${wanted}"`));
  }
  await page.waitForTimeout(2500); // the charts draw themselves in
  const seen = await page.evaluate(read);
  const picture = await page.screenshot({ fullPage: true, animations: "disabled" });
  await context.close();
  return { ...seen, errors: errors.sort(), picture };
};

const rows = [];
try {
  await Promise.all(sides.map((s) => ready(`http://localhost:${s.port}${base}`)));
  for (const view of views) for (const width of WIDTHS) {
    if (isNew) {
      const page = await open(sides[0], view, width);
      const faults = page.errors.length ? [`errors: ${page.errors.slice(0, 3).join("; ")}`] : [];
      if (page.text.length < FEWEST) faults.push(`only ${page.text.length} characters on the page`);
      fs.writeFileSync(path.join(out, `${rows.length}-new.png`), page.picture);
      rows.push({ n: rows.length, view: view || "(first view)", width, characters: page.text.length, faults, problems: faults });
      continue;
    }
    const [a, b] = [await open(sides[0], view, width), await open(sides[1], view, width)];
    const problems = ["title", "description", "text", "chart", "links"].filter((k) => a[k] !== b[k]).map((k) => `${k} differs`);
    const faults = b.text.length < FEWEST ? [`only ${b.text.length} characters on the page`] : [];
    const fresh = b.errors.filter((e) => !a.errors.includes(e) || e.startsWith("doesn't show")); // two pages stuck on "loading" look the same
    if (fresh.length) faults.push(`new errors: ${fresh.slice(0, 3).join("; ")}`);
    problems.push(...faults);
    const [x, y] = [PNG.sync.read(a.picture), PNG.sync.read(b.picture)];
    let pixels = null;
    if (x.width !== y.width || x.height !== y.height) problems.push(`size ${x.width}x${x.height} became ${y.width}x${y.height}`);
    else {
      const diff = new PNG({ width: x.width, height: x.height });
      pixels = (100 * pixelmatch(x.data, y.data, diff.data, x.width, x.height, { threshold: 0.1 })) / (x.width * x.height);
      if (pixels > ALLOWED) { problems.push(`${pixels.toFixed(2)}% of the picture differs`); }
      if (pixels > 0) fs.writeFileSync(path.join(out, `${rows.length}-difference.png`), PNG.sync.write(diff));
    }
    const n = rows.length;
    fs.writeFileSync(path.join(out, `${n}-old.png`), a.picture);
    fs.writeFileSync(path.join(out, `${n}-new.png`), b.picture);
    rows.push({ n, view: view || "(first view)", width, characters: a.text.length, size: `${x.width}x${x.height}`, pixels, faults, problems, oldErrors: a.errors });
  }
} finally {
  await browser.close();
  stop();
}

const bad = rows.filter((r) => r.problems.length);
const table = ["| View | Width | Characters | Result |", "|---|---|---|---|", ...rows.map((r) => `| ${r.view} | ${r.width} | ${r.characters} | ${r.problems.join("; ").replaceAll("|", "\\|") || (isNew ? "opens" : "same")} |`)].join("\n");
const [wrong, right] = isNew ? ["views have problems", "views of this new dashboard open"] : ["views differ", "views are the same"];
const title = `### ${path.basename(newApp)}: ${bad.length ? `${bad.length} of ${rows.length} ${wrong}` : `all ${rows.length} ${right}`}`;
fs.writeFileSync(path.join(out, "result.json"), JSON.stringify(rows, null, 1));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${title}\n\n${table}\n`);
console.log(`${title}\n${table}`);
if (gone.length && !labelled) console.log("That needs the label 'visible change'.");
const faulty = bad.filter((r) => r.faults.length).length;
const allowed = labelled && !faulty;
if (bad.length && allowed) console.log("The pull request is labelled as a visible change, so differences don't fail.");
if (faulty) console.log("Errors and almost empty pages always fail, whatever the label.");
process.exitCode = (bad.length || gone.length) && !allowed ? 1 : 0;
