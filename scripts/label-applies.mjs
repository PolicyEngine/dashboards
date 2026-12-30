// Does the label "visible change" apply to this dashboard? node label-applies.mjs <old checkout> <new checkout> <dashboard>
// Yes, if the pull request changes the dashboard's folder, a shared package that it uses, or the listed version of one of its libraries.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [before, after, name] = process.argv.slice(2);
const read = (...p) => JSON.parse(fs.readFileSync(path.join(...p), "utf8"));
const differs = (p) => spawnSync("diff", ["-rq", path.join(before, p), path.join(after, p)]).status !== 0;
const { dependencies, devDependencies } = read(after, "apps", name, "package.json");
const libraries = Object.entries({ ...dependencies, ...devDependencies });
const listed = (root, library, version) => {
  const { catalog = {}, catalogs = {} } = read(root, "package.json").workspaces;
  return (version === "catalog:" ? catalog : catalogs[version.slice("catalog:".length)] ?? {})[library];
};
const applies = differs(`apps/${name}`) || libraries.some(([library, version]) =>
  version === "workspace:*" ? differs(`packages/${library.replace("@policyengine/", "")}`)
    : version.startsWith("catalog:") && listed(before, library, version) !== listed(after, library, version));
console.log(applies);
