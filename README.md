# high-level-report

Interactive high-level research reports and playbooks hosted on GitHub Pages.

Live hub: [https://jin-jue.github.io/high-level-report/](https://jin-jue.github.io/high-level-report/)

## Pages

- Hub: `/index.html`
- X: `/x/content-monetization-playbook/`
- Facebook Reels: `/facebook-reels/reels-monetization-trends-2026/`
- YouTube Shorts: `/youtube-shorts/shorts-monetization-trends-2026/`
- Path of Exile 2: `/poe2/cheat-sheet-and-gameplay-guide/`

The site is pure static HTML, CSS, and vanilla JavaScript. GitHub Pages can serve it from `main` `/` with no build step. `.nojekyll` is included so nested folders are published as-is.

## Add a future report

1. Create `/{platform}/{slug}/index.html` using one of the existing report shells.
2. Add `/{platform}/{slug}/data.json` with the same report schema (`metrics`, `updates`, `mechanics`, `niches`, `playbook`, `sources`).
3. Point the shell at `../../shared/` assets and `./data.json`.
4. Add an entry to `reports.json` with `href`, `updated`, `summary`, and `headlineMetric`.

Shared design, theme toggle, snowfall, and report rendering live in `/shared/`.

## Themes

- **Professional Light** is the default when no preference is saved.
- **Snowy Dark** is available from the sticky top-bar pill and is stored in `localStorage` as `high-level-report-theme`.
