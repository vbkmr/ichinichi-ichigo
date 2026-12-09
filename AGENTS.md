# AGENTS.md

Guidance for AI coding agents working in this repo. Human-facing docs live in
[README.md](README.md).

## What this is

一日一語 (ichinichi-ichigo): a static site that shows one Japanese word a day,
plus a Scriptable iPhone widget that deep-links into it. Served from GitHub
Pages at https://vbkmr.github.io/ichinichi-ichigo. No build step, no framework,
no `package.json`.

## Layout

| Path | Role |
| --- | --- |
| `index.html` | The only page. Holds a strict Content-Security-Policy. |
| `app.js` | Site logic: random word, deep-link `/#<id>`, tap to reveal, double-tap for next, swipe right to mark 既読, daily streak. |
| `theme.js` | Light/dark toggle. Loaded render-blocking in `<head>` to avoid a flash. |
| `analytics.js` | GA4 loader, skipped on localhost. |
| `style.css` | All styling. Consumes only kon-iro `--kon-*` variables. |
| `data/index.json` | Light list (`id`, `word`, `reading`, `meaning`) used for rotation and by the widget. |
| `data/goi.json` | Full entries, adding `month` and a Markdown `explanation`. Fetched lazily on first reveal. |
| `widget/ichinichi-ichigo.js` | Scriptable widget. Fetches `data/index.json` from the live site. |

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. There are no tests or linters; check changes in
the browser, at phone width as well as desktop.

## Conventions

- **Plain browser JS.** No bundler, modules, or dependencies beyond what
  `index.html` already loads from jsDelivr / Google Fonts.
- **CSP has no `'unsafe-inline'`.** Never add inline `<script>` or inline event
  handlers; put code in a same-origin `.js` file. If you add an external
  origin, update the CSP in `index.html` too.
- **Colours come from kon-iro only.** Use semantic `--kon-*` variables in
  `style.css`; don't hard-code hex values (the widget is the one exception,
  since Scriptable can't read CSS).
- **localStorage keys are prefixed `ichigo.`** (`ichigo.streak`,
  `ichigo.read`, `ichigo.theme`). Wrap every access in `try/catch`; the site
  must still work when storage is unavailable. `ichigo.read` is versioned
  (`{ v: 1, read }`) — bump the version if you change its shape.
- **Word order is by `id`** (`localeCompare`). The site and the widget both
  rely on that order so the widget's daily word matches the deep-link; keep
  them in sync if you change it.
- **Comments explain behaviour and why**, in the existing style (a short
  header comment per file, `// why` notes beside non-obvious lines).

## Data

- `data/goi.json` and `data/index.json` must stay consistent: every `id` in
  one exists in the other with the same `word`, `reading` and `meaning`.
- Explanations follow the format of the
  [Japanese Word Explainer](https://github.com/vbkmr/waza-ichi/tree/main/plugins/japanese-word-explainer)
  skill.
- The repo is **public**: everything in `data/` is published. Never commit raw
  notes, `.env`, or anything under `scripts/` (gitignored, kept local).

## Git

- Branch off `main`; one focused change per PR.
- Update README.md when user-visible behaviour changes.
