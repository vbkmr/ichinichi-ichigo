---
name: verify
description: Verify ichinichi-ichigo changes by serving the static site and driving it with headless Chromium (Playwright). Use after changing app.js/index.html/style.css/theme.js.
---

# Verify ichinichi-ichigo

Static site — no build. Serve the repo root and drive it in a browser.

## Launch

```bash
python3 -m http.server 8642 --bind 127.0.0.1 &   # from the repo/worktree root
```

## Drive (headless Chromium via playwright-core)

No playwright in the repo; install `playwright-core` in a scratch dir and use
the machine's cached browser (check `~/Library/Caches/ms-playwright/` for the
newest `chromium-*`):

```js
import { chromium } from "playwright-core";
const EXE = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1217/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: EXE, headless: true });
```

## Flows worth driving

- Single tap `#word` → panel reveals (240 ms tap-timer + goi.json fetch — wait ~900 ms).
- Double tap → shuffle (use `click({ clickCount: 2 })`).
- Swipe right = mark read: `mouse.down()` at the word's center, `mouse.move(cx+220, cy, {steps: 12})`, `mouse.up()`; commits past 80 px. Check `#toast` (undo), `#meta` (読了 N/M), `localStorage["ichigo.read"]`.
- Deep-link: goto `/#<id>` — must show that word even if read.
- All-read state: write `{v:1, read:{<every id>: "YYYY-MM-DD"}}` to `ichigo.read`, reload → 🍓 + `#reset-read` visible.
- localStorage keys: `ichigo.streak`, `ichigo.theme`, `ichigo.read`.

## Gotchas

- Headless Chromium's `/favicon.ico` request 404s (repo has no favicon) — a
  pre-existing console error, not a regression.
- The word's `rise` animation uses `forwards` fill; JS parks it with a `.risen`
  class before inline transforms work — if drag styles seem dead, that's why.
- Kill the server when done: `pkill -f "http.server 8642"`.
