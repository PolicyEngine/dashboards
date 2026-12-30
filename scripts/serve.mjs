// Serves a dashboard built as plain files, with the rewrites in its vercel.json.
// Usage, in the dashboard's folder: bun ../../scripts/serve.mjs [--port 3000]
import fs from "node:fs";
import path from "node:path";

const port = Number(process.argv[process.argv.indexOf("--port") + 1]) || 3000;
const { rewrites = [], outputDirectory = "out" } = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
const root = path.resolve(outputDirectory);

// Reads the two forms the dashboards use: /a/:path* and /a/:path(.*)
const rules = rewrites.map(({ source, destination }) => ({
  from: new RegExp(`^${source.replace(/\/:path\*$/, "(?:/(.*))?").replace(/:path\(\.\*\)$/, "(.*)")}$`),
  to: destination,
}));

const find = (pathname) => {
  const file = path.join(root, decodeURIComponent(pathname));
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  return [file, path.join(file, "index.html"), `${file}.html`].find((f) => fs.statSync(f, { throwIfNoEntry: false })?.isFile());
};

Bun.serve({
  port,
  fetch(request) {
    const { pathname } = new URL(request.url);
    let file = find(pathname);
    for (const { from, to } of file ? [] : rules) {
      const match = pathname.match(from);
      if (!match) continue;
      file = find(to.replace(/:path\*?/, match[1] ?? ""));
      break;
    }
    if (file) return new Response(Bun.file(file));
    const missing = find("/404.html");
    return new Response(missing ? Bun.file(missing) : "Not found", { status: 404 });
  },
});
console.log(`http://localhost:${port}`);
