# PolicyEngine dashboards

A trial of keeping small PolicyEngine dashboards in one repository, so that a library update or a change to the shared header is made once instead of in every dashboard.

Nothing here is live. The published pages are still built from their own repositories:

| Folder | Published page | Repository | Copied from |
|---|---|---|---|
| `apps/bus-fare-cap` | [policyengine.org/uk/bus-fare-cap](https://www.policyengine.org/uk/bus-fare-cap) | [PolicyEngine/bus-fare-cap](https://github.com/PolicyEngine/bus-fare-cap) | `ad268f82` |
| `apps/electricity-vat-cut` | [policyengine.org/uk/electricity-vat-cut](https://www.policyengine.org/uk/electricity-vat-cut) | [PolicyEngine/electricity-vat-cut](https://github.com/PolicyEngine/electricity-vat-cut) | `825ff3a5` |
| `apps/young-worker-nics` | [policyengine.org/uk/young-worker-nics](https://www.policyengine.org/uk/young-worker-nics) | [PolicyEngine/young-worker-nics](https://github.com/PolicyEngine/young-worker-nics) | `7a05548b` |

Only each repository's `dashboard` folder is here. The analysis code that makes the results stays where it is, so change text and numbers there, not here.

## What a pull request has to pass

For every dashboard, the check **Compare** builds the page before and after the change and opens each view at two widths. It fails if any text, link or title differs, if the picture differs, or if the new page reports an error. Each dashboard has its own result, so a problem in one is easy to see. The pictures are attached to the run.

If a pull request is meant to change how a page looks or reads, give it the label `visible change`. The check then lists the differences without failing.

## Library versions

The root `package.json` holds one version of each library in `catalog`, and `bun.lock` fixes the exact versions for all dashboards. To update a library, change it there, run `bun install`, and open one pull request.

## Shared parts

`packages/dashboard-shell` holds the header, footer, analytics tag, colours, base styles and the Next.js and Tailwind settings. A dashboard keeps its own text, charts and results. A change to the package reaches every dashboard, and the check shows what it does to each one.

## Working on a dashboard

```bash
bun install
cd apps/bus-fare-cap
bun run dev
```

The views that the check opens are listed in `apps/<name>/views.json`.
