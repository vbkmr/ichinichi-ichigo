# 🍓 一日一語 (ichinichi-ichigo)

**One Japanese word a day.** A small daily-vocabulary project built from years of
class notes. A home-screen widget shows the word of the day; tap it to open the
website on that word. On the site, tap the word to reveal a full breakdown —
meaning, kanji, nuance, and example sentences — and refresh or double-tap to
explore another word.

🔗 **Live site:** https://vbkmr.github.io/ichinichi-ichigo

## Screenshots

| Home-screen widget                       | Website                     | Tap to reveal                       |
| ---------------------------------------- | --------------------------- | ----------------------------------- |
| <img width="1290" height="868" alt="image" src="https://github.com/user-attachments/assets/382671c1-82cc-43bb-9212-b0630c19a6cb" /> | ![Website](assets/site.png) | ![Revealed](assets/site-open.png)   |

> `assets/site.png` / `assets/site-open.png` are captured from the site.
> `assets/widget.png` must come from a real iPhone home screen — drop your
> screenshot there and commit it (a real home-screen widget can't be captured
> programmatically).

## Word explanations

Each word's breakdown — meaning, kanji components, nuance, formality, example
sentences, and comparison tables — follows the
**[Japanese Word Explainer](https://github.com/vbkmr/waza-ichi/tree/main/plugins/japanese-word-explainer)**
skill (part of the [技市 / waza-ichi](https://github.com/vbkmr/waza-ichi) skill
marketplace), which was used to write and format the explanations shown here.

## Design tokens: kon-iro (紺色)

The site's colours come from **[kon-iro](https://github.com/vbkmr/kon-iro)**, a
Japanese-traditional (和色) design theme published as design tokens — an
indigo-grounded dark theme and a washi-paper (和紙) light theme. The palette
was originally extracted *from* this project, then adopted back as a package.

- `index.html` loads the pinned [`kon-iro`](https://www.npmjs.com/package/kon-iro)
  npm package from jsDelivr (with an SRI hash), just like the site's other
  dependencies.
- `style.css` defines no colours of its own — it only consumes kon-iro's
  semantic CSS variables (`--kon-bg`, `--kon-text`, `--kon-accent`, …).
- Light/dark follows the OS `prefers-color-scheme`, and the browser
  `theme-color` is derived from the resolved `--kon-bg` token at runtime.

## Set up the iPhone widget

1. Install **[Scriptable](https://scriptable.app/)**.
2. New script → paste [`widget/ichinichi-ichigo.js`](widget/ichinichi-ichigo.js) → name it `一日一語`.
3. Long-press the home screen → **+** → **Scriptable** → choose a size.
4. Edit the widget: **Script** → `一日一語`; **When Interacting** → **Open URL**.
5. Tap the widget any day to open the site on that day's word.

## Privacy

The repo and site are **public**, so every word and note in `data/goi.json` is
publicly readable. The raw Notion notes are *not* committed — only the cleaned,
enriched dataset is.
