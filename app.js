// 🍓 一日一語 — site logic.
// • Arriving via a widget deep-link (/#<id>) shows that exact word and keeps it
//   on refresh — so the widget's daily word and the site stay in sync.
// • A plain visit shows a random word, and each refresh shows a new one.
// • Single tap reveals/folds the explanation; double tap jumps to a new word.
// • Swiping the card right (or → on the keyboard, or the ✓ button in the
//   revealed panel) marks the word 既読; read words stop appearing in the
//   random rotation. Deep-links still show their word even when read.
const $ = (s) => document.querySelector(s);
const sortById = (a, b) => a.id.localeCompare(b.id);
const HINT_CLOSED = "(tap to reveal · double-tap for a new word · swipe right to mark read)";
// external links shown at the foot of the revealed card (edit / reorder freely)
const CARD_LINKS = [
  { label: "🔊 pronunciation (Forvo)", site: "Forvo", url: (w) => `https://forvo.com/word/${encodeURIComponent(w)}/#ja` },
  { label: "📖 look up on Jisho", site: "Jisho", url: (w) => `https://jisho.org/search/${encodeURIComponent(w)}` },
];

// daily streak — counts the consecutive days the site is opened, kept in
// localStorage. It extends by one on the next calendar day, and resets to 1
// after any gap. Computed once on load; the count shows where 第 N 日 used to.
const STREAK_KEY = "ichigo.streak";
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const daysApart = (a, b) =>
  Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
const streak = (() => {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(STREAK_KEY));
  } catch {
    /* ignore — treated as a first visit */
  }
  const today = todayStr();
  if (!s || !s.last) s = { last: today, count: 1 };
  else {
    const d = daysApart(s.last, today);
    if (d === 1) {
      s.count += 1; // next calendar day — extend the streak
      s.last = today;
    } else if (d > 1) {
      s.count = 1; // missed a day — start over
      s.last = today;
    } else s.last = today; // same day (or clock skew) — leave the count
  }
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(s));
  } catch {
    /* ignore — streak just won't persist */
  }
  return s.count;
})();

// read words — kept in localStorage as a versioned map of id → the date it was
// marked read. The date costs nothing now (~25 bytes/word; the whole dictionary
// is well under 1% of the storage quota) and leaves room for undo history or
// "resurface after N days" later without a schema change.
const READ_KEY = "ichigo.read";
const readStore = (() => {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(READ_KEY));
  } catch {
    /* ignore — treated as nothing read yet */
  }
  const read = s && s.v === 1 && s.read && typeof s.read === "object" ? s.read : {};
  const save = () => {
    try {
      localStorage.setItem(READ_KEY, JSON.stringify({ v: 1, read }));
    } catch {
      /* ignore — read marks just won't persist */
    }
  };
  return {
    has: (id) => Object.hasOwn(read, id),
    add: (id) => {
      read[id] = todayStr();
      save();
    },
    remove: (id) => {
      delete read[id];
      save();
    },
    clear: () => {
      for (const id of Object.keys(read)) delete read[id];
      save();
    },
  };
})();

(async () => {
  const word = $("#word"),
    panel = $("#panel"),
    reading = $("#reading"),
    meta = $("#meta"),
    hint = $("#hint"),
    toastEl = $("#toast"),
    resetBtn = $("#reset-read");

  let index;
  try {
    index = (await (await fetch("data/index.json")).json()).sort(sortById);
  } catch {
    word.textContent = "…";
    hint.textContent = "couldn't load the word list";
    return;
  }
  if (!index.length) {
    word.textContent = "🍓";
    hint.textContent = "no words yet";
    return;
  }

  let full = null;
  let current = null;

  // random picks come from the unread pool; read words only reappear via a
  // deep-link or after a reset. Counting against `index` (not the stored map)
  // keeps ids of since-removed words from inflating the progress number.
  const unread = () => index.filter((e) => !readStore.has(e.id));
  const readCount = () => index.length - unread().length;
  const randomFrom = (pool, excludeId) => {
    const c = pool.length > 1 ? pool.filter((e) => e.id !== excludeId) : pool;
    return c[Math.floor(Math.random() * c.length)];
  };

  const renderMeta = () => {
    meta.textContent = `🔥 ${streak} 日連続\n(読了 ${readCount()}/${index.length})`;
  };

  function fold() {
    panel.classList.add("hidden");
    word.setAttribute("aria-expanded", "false");
    hint.textContent = HINT_CLOSED;
  }

  function show(entry) {
    current = entry;
    word.textContent = entry.word;
    reading.textContent = entry.reading || "";
    document.title = `${entry.word} — 🍓 一日一語`;
    resetBtn.hidden = true;
    fold();
  }

  // every word read — celebrate and offer a fresh start. `current` stays null
  // so tap/swipe/→ are inert until the list is reset (or a deep-link arrives).
  function showAllDone() {
    current = null;
    word.textContent = "🍓";
    reading.textContent = "";
    document.title = "🍓 一日一語";
    fold();
    hint.textContent = "全部読みました 🎉 — every word is marked read";
    resetBtn.hidden = false;
  }

  // transient confirmation with an undo — swipes are easy to fire by accident
  let toastTimer = null;
  const hideToast = () => {
    clearTimeout(toastTimer);
    toastEl.classList.remove("show");
  };
  function toast(message, onUndo) {
    toastEl.textContent = message;
    const undo = document.createElement("button");
    undo.type = "button";
    undo.textContent = "取り消す";
    undo.addEventListener("click", () => {
      hideToast();
      onUndo();
    });
    toastEl.appendChild(undo);
    clearTimeout(toastTimer);
    toastEl.classList.add("show");
    toastTimer = setTimeout(hideToast, 6000);
  }

  function markRead(entry) {
    readStore.add(entry.id);
    renderMeta();
    if (typeof gtag === "function") gtag("event", "mark_read", { word_id: entry.id });
    toast("既読にしました", () => {
      readStore.remove(entry.id);
      renderMeta();
      show(entry); // bring the card back — the swipe may have been accidental
    });
    const pool = unread();
    if (pool.length) show(randomFrom(pool, entry.id));
    else showAllDone();
  }

  async function reveal() {
    if (!current) return; // the all-done 🍓 has nothing to reveal
    if (!panel.classList.contains("hidden")) {
      fold();
      return;
    }
    if (!full) {
      try {
        full = await (await fetch("data/goi.json")).json();
      } catch {
        full = [];
      }
    }
    const w = full.find((e) => e.id === current.id);
    // Sanitize the rendered markdown before it touches the DOM. The data is
    // author-written today, but this keeps a stray <script>/onerror out of
    // innerHTML if the dataset ever ingests anything not hand-written.
    panel.innerHTML = DOMPurify.sanitize(
      marked.parse(w?.explanation || "*まだ説明がありません。*"),
    );
    // wrap tables so wide ones scroll inside the card instead of widening the page
    panel.querySelectorAll("table").forEach((t) => {
      const wrap = document.createElement("div");
      wrap.className = "table-wrap";
      t.replaceWith(wrap);
      wrap.appendChild(t);
    });
    // external links at the foot of the card
    const links = document.createElement("div");
    links.className = "card-links";
    for (const L of CARD_LINKS) {
      const a = document.createElement("a");
      a.href = L.url(current.word);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", `${current.word} on ${L.site} (opens in a new tab)`);
      a.innerHTML = `<span>${L.label} ↗</span>`;
      links.appendChild(a);
    }
    panel.appendChild(links);
    // marking read from inside the panel — the accessible path for keyboard,
    // switch, and screen-reader visitors who can't (or won't) swipe
    const done = document.createElement("button");
    done.type = "button";
    done.className = "mark-read";
    done.textContent = "✓ 既読にする — got it, skip from now on";
    done.addEventListener("click", () => current && markRead(current));
    panel.appendChild(done);
    panel.classList.remove("hidden");
    word.setAttribute("aria-expanded", "true");
    hint.textContent = "tap again to fold";
  }

  const shuffle = () => {
    const pool = unread();
    if (!pool.length) return showAllDone();
    show(randomFrom(pool, current && current.id));
  };

  // streak and read-count for the session's start; re-rendered on each mark
  renderMeta();

  resetBtn.addEventListener("click", () => {
    readStore.clear();
    renderMeta();
    show(randomFrom(unread(), null));
  });

  // initial word: a widget deep-link always wins (even for a read word — the
  // link is explicit intent); a plain visit draws from the unread pool
  const start = index.find((e) => e.id === location.hash.slice(1));
  const pool = unread();
  if (start) show(start);
  else if (pool.length) show(randomFrom(pool, null));
  else showAllDone();
  if (new URLSearchParams(location.search).has("open")) queueMicrotask(reveal);

  // disambiguate single tap (reveal) from double tap (new word)
  let clickTimer = null;
  let suppressClick = false; // set when a swipe ends — its click is not a tap
  word.addEventListener("click", () => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (clickTimer) {
      clearTimeout(clickTimer);
      clickTimer = null;
      shuffle();
    } else {
      clickTimer = setTimeout(() => {
        clickTimer = null;
        reveal();
      }, 240);
    }
  });

  // keyboard fallback for the swipe — the card is a button, so → marks it read
  word.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" && current) markRead(current);
  });

  // swipe right → 既読. Pointer events cover touch, pen, and mouse; the gesture
  // only claims clearly-horizontal rightward drags (touch-action: pan-y in the
  // CSS leaves vertical scrolling to the browser), and taps under SWIPE_START
  // px of travel fall through to the click handler untouched.
  const SWIPE_START = 12; // px of travel before a press becomes a drag
  const SWIPE_COMMIT = 80; // px of rightward travel that marks the word read
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let drag = null; // the pointer being tracked: { id, x0, y0, dx, active }

  // the rise animation's `forwards` fill pins transform/opacity, so it must be
  // parked (.risen — see style.css) before inline drag styles can take effect
  word.addEventListener("animationend", () => word.classList.add("risen"));
  word.addEventListener("animationcancel", () => word.classList.add("risen"));
  const rerise = () => {
    word.classList.remove("risen");
    void word.offsetWidth; // reflow so the rise animation restarts
  };

  word.addEventListener("pointerdown", (e) => {
    suppressClick = false;
    if (!current || !e.isPrimary) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, active: false };
  });

  word.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0,
      dy = e.clientY - drag.y0;
    if (!drag.active) {
      if (Math.abs(dx) < SWIPE_START || Math.abs(dx) <= Math.abs(dy)) return;
      drag.active = true;
      word.setPointerCapture(e.pointerId);
      word.classList.add("dragging");
      if (clickTimer) {
        clearTimeout(clickTimer); // a drag is not a tap — drop the pending reveal
        clickTimer = null;
      }
    }
    drag.dx = Math.max(0, dx); // the card only travels right
    word.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx / 60}deg)`;
    word.style.opacity = String(Math.max(0.35, 1 - drag.dx / 480));
  });

  const endDrag = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.active) return;
    suppressClick = true;
    word.classList.remove("dragging");
    const entry = current;
    if (cancelled || d.dx < SWIPE_COMMIT || !entry) {
      word.classList.add("springing"); // transition back to rest
      word.style.transform = "";
      word.style.opacity = "";
      setTimeout(() => word.classList.remove("springing"), 260);
      return;
    }
    if (reduceMotion.matches) {
      word.style.transform = "";
      word.style.opacity = "";
      markRead(entry);
      return;
    }
    word.classList.add("flying");
    word.style.transform = "translateX(120vw) rotate(5deg)";
    word.style.opacity = "0";
    setTimeout(() => {
      word.classList.remove("flying");
      word.style.transform = "";
      word.style.opacity = "";
      rerise(); // the next word rises in like a fresh card
      markRead(entry);
    }, 240);
  };
  word.addEventListener("pointerup", (e) => endDrag(e, false));
  word.addEventListener("pointercancel", (e) => endDrag(e, true));
})();
