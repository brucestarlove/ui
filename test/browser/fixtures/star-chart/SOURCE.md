# The star chart's fixture data

`projects.json`, `families.json` and `figures.json` are starscape.biz's star chart records, converted once from its YAML by `convert.mjs` with the `yaml` package biz reads them with:

- starscape.biz at `28c1cbe1040f1876d7ec63c2085d88741acb6dbe` (2026-10-22)
- the records last changed in `140cb4ab344f9d5d9200a596224bc205dbced51e` (2026-10-20, "Round 9: the centre star, the chart regrouped")
- `src/data/projects.yaml` (14 records: the centre, starscape.app, and 13 projects), `src/data/families.yaml` (4), `src/data/figures.yaml` (11)

They are biz's public data, unchanged, so starscape.biz's own chart tests can run against them here. biz's `case_study` key is its own: the tests declare it with `validateChartData`'s `keys` option, as biz would. The data stays in each site; nothing in the package reads these files.

To refresh them after biz's records change: `node test/browser/fixtures/star-chart/convert.mjs ~/projects/starscape.biz`, then update the commits above and the generated pages (`node test/browser/fixtures/star-chart/build.mjs`).
