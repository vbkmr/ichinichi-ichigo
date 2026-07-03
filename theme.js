// 🍓 theme — a light/dark switch backed by kon-iro's [data-theme].
// Loaded render-blocking in <head> so a saved choice is applied before the
// first paint (no flash). With no [data-theme] set, kon-iro follows the OS.
(() => {
  const KEY = "ichigo.theme"; // "kon" (dark) · "washi" (light) · absent = follow OS
  const root = document.documentElement;
  const mq = matchMedia("(prefers-color-scheme: light)");

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
  if (saved === "kon" || saved === "washi") root.dataset.theme = saved;

  // dark in effect now: explicit choice if any, else the OS preference
  const isDark = () =>
    root.dataset.theme ? root.dataset.theme === "kon" : !mq.matches;

  // keep the browser chrome (theme-color) on kon-iro's --kon-bg for the theme
  const meta = document.querySelector('meta[name="theme-color"]');
  const syncChrome = () => {
    if (!meta) return;
    const bg = getComputedStyle(root).getPropertyValue("--kon-bg").trim();
    if (bg) meta.setAttribute("content", bg);
  };
  syncChrome();

  let btn = null;
  const reflect = () => btn && btn.setAttribute("aria-checked", String(isDark()));

  const choose = (dark) => {
    root.dataset.theme = dark ? "kon" : "washi";
    try { localStorage.setItem(KEY, root.dataset.theme); } catch { /* ignore */ }
    syncChrome();
    reflect();
  };

  const wire = () => {
    btn = document.getElementById("theme-toggle");
    if (!btn) return;
    reflect();
    btn.addEventListener("click", () => choose(!isDark()));
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", wire);
  else wire();

  // while the visitor hasn't chosen explicitly, follow the OS live
  mq.addEventListener("change", () => {
    if (!root.dataset.theme) { syncChrome(); reflect(); }
  });
})();
