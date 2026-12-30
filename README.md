# PolicyEngine dashboards

PolicyEngine's dashboards live here together, so that a library update or a change to the shared header is made once instead of in every dashboard. New dashboards start here, each in its own folder under `apps/`.

Three older dashboards are copied here but not yet published from here. Their pages are still built from their own repositories:

| Folder | Published page | Repository | Copied from |
|---|---|---|---|
| `apps/bus-fare-cap` | [policyengine.org/uk/bus-fare-cap](https://www.policyengine.org/uk/bus-fare-cap) | [PolicyEngine/bus-fare-cap](https://github.com/PolicyEngine/bus-fare-cap) | `ad268f82` |
| `apps/electricity-vat-cut` | [policyengine.org/uk/electricity-vat-cut](https://www.policyengine.org/uk/electricity-vat-cut) | [PolicyEngine/electricity-vat-cut](https://github.com/PolicyEngine/electricity-vat-cut) | `825ff3a5` |
| `apps/young-worker-nics` | [policyengine.org/uk/young-worker-nics](https://www.policyengine.org/uk/young-worker-nics) | [PolicyEngine/young-worker-nics](https://github.com/PolicyEngine/young-worker-nics) | `7a05548b` |

Only each repository's `dashboard` folder is here. The analysis code that makes the results stays where it is, so change text and numbers there, not here.

## Adding a dashboard

In Claude Code, `/create-dashboard` plans and builds one and opens a pull request. After the merge, `/deploy-dashboard` publishes it. By hand:

```bash
git switch -c add-ctc-restoration
bun scripts/new-dashboard.mjs ctc-restoration us "Restoring the child tax credit"
cd apps/ctc-restoration && bun run dev
```

The script copies `template/` to `apps/ctc-restoration` and updates `bun.lock`. The page is built as plain files. If it needs a server for its calculations, the visitor's browser calls that server.

`views.json` tells the check what to open:

- `base`: the page's address on policyengine.org.
- `views`: every page and tab, for example `["", "method/", "?tab=states"]`.
- `shows`: for each view a text that is there only once its results are, such as a chart's title or a figure. The check waits for it, so an error message or the wrong tab fails.
- `fixtures`, for a page that asks another host for results: `[{ "method": "POST", "url": "/api/economy/compare", "status": 201, "file": "fixtures/start.json" }]`. Add `"contains"` with a text from the request's body where one address gets several different requests. The check answers from these files and never calls the real host. `method` is GET and `status` 200 unless you say otherwise.
- `publishedFrom`: only in the older copies, the repository that still publishes the page.

After the merge, `node scripts/publish.mjs ctc-restoration` on `main` makes its Vercel project and checks that every page answers. From then on, Vercel publishes each merge that touches the dashboard. `--dry-run` shows what it would do.

Before you push, `scripts/check-folder.mjs <name>` checks the settings and `scripts/check-scope.sh <name>` makes sure that only this dashboard changed.

## What a pull request has to pass

For every dashboard, the check **Compare** builds the page before and after the change and opens each view at two widths. It fails if any text, link or title differs, if the picture differs, or if the new page reports an error. Each dashboard has its own result, so a problem in one is easy to see. The pictures are attached to the run.

A new dashboard has nothing to compare with. The check then makes sure that every view opens without errors and isn't almost empty. A dashboard's own tests run too, if it has a `test` script.

If a pull request is meant to change how a page looks or reads, give it the label `visible change`. For the dashboards that it touches, the check then lists the differences without failing. Errors and almost empty pages always fail. Taking a view off the list needs the label too. Removing or renaming a whole dashboard needs the label `remove dashboard`.

## Library versions

The root `package.json` lists the version of each library, and `bun.lock` fixes the exact versions for all dashboards. To update a library, change it there, run `bun install`, and open one pull request. Tailwind and Recharts are in both lists, because the older dashboards still use Tailwind 3.

There are two lists. `catalog` has what every dashboard uses, and the Tailwind 3 and design system versions of the older ones. `catalogs.kit` has what a new dashboard adds: the design kit (`@policyengine/ui-kit`), Tailwind 4 and the test tools. In a dashboard's `package.json`, write `catalog:` for the first and `catalog:kit` for the second.

## Shared parts

New dashboards take their header, footer and styles from the design kit. The older ones share `packages/dashboard-shell`, which holds the header, footer, analytics tag, colours, base styles and the Next.js and Tailwind settings. A dashboard keeps its own text, charts and results. A change to the package reaches every dashboard, and the check shows what it does to each one.

## Working on a dashboard

```bash
bun install
cd apps/bus-fare-cap
bun run dev
```

The views that the check opens are listed in `apps/<name>/views.json`.
