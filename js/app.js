/* =========================================================
   SHOW STOPPER - app.js
   A small, dependency-free single-page app.
   Design language: design.md. Data: data/catalog.js.
   ========================================================= */
(() => {
  "use strict";

  const DATA = window.AFTERGLOW_DATA;
  const TITLES = DATA.titles;
  const byId = new Map(TITLES.map((t) => [t.id, t]));
  const MOODS = DATA.moods;
  const MOOD_BY_ID = new Map(MOODS.map((m) => [m.id, m]));
  const COLLECTIONS = DATA.collections;
  const IMAGES = window.AFTERGLOW_IMAGES || {};
  const BOOK_SHELVES = DATA.bookShelves || [];
  const BOOK_EDITIONS = DATA.bookEditions || {};

  /* -------------------------------------------------------
     Persistence (localStorage - this device only)
     ------------------------------------------------------- */
  const AUTH_STORE = "afterglow.auth.v1";
  const AUTH_SEEN = "afterglow.auth.lastSeen";
  const AUTH_IDLE_MS = 2 * 60 * 60 * 1000; // ask again after two hours without use
  const bootAuth = (() => {
    try { return JSON.parse(localStorage.getItem(AUTH_STORE) || "null"); } catch (err) { return null; }
  })();
  const bootStamp = (() => {
    if (!bootAuth) return 0;
    let seen = 0;
    try { seen = Number(localStorage.getItem(AUTH_SEEN)) || 0; } catch (err) { seen = 0; }
    return Number(bootAuth.at) || seen || 0;
  })();
  const bootExpired = !!bootAuth && (!bootStamp || Date.now() - bootStamp > AUTH_IDLE_MS);
  if (bootExpired) {
    try { localStorage.removeItem(AUTH_STORE); } catch (err) { /* storage may be blocked */ }
  }
  let currentUser = !bootExpired && bootAuth && bootAuth.user ? bootAuth.user : null;
  let authToken = !bootExpired && bootAuth && bootAuth.token ? bootAuth.token : "";

  // Keep the session alive while the site is used; ask for sign-in after two idle hours.
  function expireSession() {
    try { localStorage.removeItem(AUTH_STORE); } catch (err) { /* storage may be blocked */ }
    location.hash = "#/";
    location.reload();
  }
  if (currentUser) {
    let lastActiveAt = Date.now();
    let lastPersisted = 0;
    const noteActivity = () => {
      lastActiveAt = Date.now();
      if (lastActiveAt - lastPersisted < 30000) return;
      lastPersisted = lastActiveAt;
      try { localStorage.setItem(AUTH_SEEN, String(lastActiveAt)); } catch (err) { /* storage may be blocked */ }
    };
    try { localStorage.setItem(AUTH_SEEN, String(lastActiveAt)); } catch (err) { /* storage may be blocked */ }
    ["pointerdown", "keydown", "scroll", "touchstart"].forEach((ev) =>
      window.addEventListener(ev, noteActivity, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") noteActivity();
      else if (Date.now() - lastActiveAt > AUTH_IDLE_MS) expireSession();
      else noteActivity();
    });
    setInterval(() => {
      if (Date.now() - lastActiveAt > AUTH_IDLE_MS) expireSession();
    }, 60000);
  }
  const accountSuffix = currentUser ? `.${currentUser.id}` : "";
  const LS = {
    library: `afterglow.library.v1${accountSuffix}`,
    memories: `afterglow.memories.v1${accountSuffix}`,
    prefs: `afterglow.prefs.v1${accountSuffix}`
  };

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage may be blocked */ }
  }

  // First sign-in on this browser inherits the guest shelf.
  function adoptGuestData(userId) {
    [
      ["afterglow.library.v1", `afterglow.library.v1.${userId}`],
      ["afterglow.memories.v1", `afterglow.memories.v1.${userId}`],
      ["afterglow.prefs.v1", `afterglow.prefs.v1.${userId}`]
    ].forEach(([from, to]) => {
      try {
        const source = localStorage.getItem(from);
        if (source && !localStorage.getItem(to)) localStorage.setItem(to, source);
      } catch (err) { /* storage may be blocked */ }
    });
  }

  let library = load(LS.library, {});
  let memories = load(LS.memories, []);
  let prefs = load(LS.prefs, { savedCollections: [] });
  if (!Array.isArray(prefs.savedCollections)) prefs.savedCollections = [];
  if (!Array.isArray(prefs.customCollections)) prefs.customCollections = [];
  if (!prefs.profile || typeof prefs.profile !== "object") {
    prefs.profile = { name: "", favouriteUniverses: [], watchlistPrivacy: "private", notesPrivacy: "private" };
  }

  /* -------------------------------------------------------
     Tiny utilities
     ------------------------------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));

  const enc = encodeURIComponent;
  const unique = (list) => [...new Set(list)];
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const shortDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  };

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < String(str).length; i += 1) {
      h ^= String(str).charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function rng(seed) {
    let s = seed || 1;
    return () => {
      s |= 0;
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initials(name) {
    const clean = String(name || "").replace(/[^\p{L}\p{N} ]/gu, " ").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (!parts.length) return "·";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  const TYPE_LABEL = { show: "Series", movie: "Film", book: "Book" };
  const typeLabel = (item) => TYPE_LABEL[item.type] || "Story";

  const COUNTRY_SHORT = {
    "South Korea": "Korea", Japan: "Japan", Thailand: "Thailand",
    China: "China", "United States": "US", Taiwan: "Taiwan", "Hong Kong": "Hong Kong"
  };
  const countryShort = (country) => COUNTRY_SHORT[country] || country || "";

  // Small inline flags so every platform renders them (Windows has no flag emoji).
  const COUNTRY_FLAGS = {
    "South Korea": `<svg viewBox="0 0 30 20" class="country-flag" aria-hidden="true"><rect width="30" height="20" fill="#F5F5F5"/><circle cx="15" cy="10" r="5" fill="#CD2E3A"/><path d="M10 10a5 5 0 0 0 10 0z" fill="#0047A0"/></svg>`,
    Japan: `<svg viewBox="0 0 30 20" class="country-flag" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#BC002D"/></svg>`,
    Thailand: `<svg viewBox="0 0 30 20" class="country-flag" aria-hidden="true"><rect width="30" height="20" fill="#A51931"/><rect y="3.33" width="30" height="13.34" fill="#F4F5F8"/><rect y="6.67" width="30" height="6.66" fill="#2D2A4A"/></svg>`,
    China: `<svg viewBox="0 0 30 20" class="country-flag" aria-hidden="true"><rect width="30" height="20" fill="#DE2910"/><circle cx="6" cy="6" r="2.2" fill="#FFDE00"/></svg>`,
    Taiwan: `<svg viewBox="0 0 30 20" class="country-flag" aria-hidden="true"><rect width="30" height="20" fill="#FE0000"/><rect width="15" height="10" fill="#000095"/><circle cx="7.5" cy="5" r="2.6" fill="#fff"/></svg>`,
    "Hong Kong": `<svg viewBox="0 0 30 20" class="country-flag" aria-hidden="true"><rect width="30" height="20" fill="#DE2910"/><circle cx="15" cy="10" r="4" fill="#fff"/></svg>`,
    "United States": `<svg viewBox="0 0 30 20" class="country-flag" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><g fill="#B22234"><rect width="30" height="1.54"/><rect y="3.08" width="30" height="1.54"/><rect y="6.15" width="30" height="1.54"/><rect y="9.23" width="30" height="1.54"/><rect y="12.31" width="30" height="1.54"/><rect y="15.38" width="30" height="1.54"/><rect y="18.46" width="30" height="1.54"/></g><rect width="12" height="10.77" fill="#3C3B6E"/></svg>`
  };
  const countryFlag = (country) => COUNTRY_FLAGS[country] || "";

  // Branded placeholder shown wherever a live source has no artwork.
  const DEFAULT_IMAGE = (() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#262633"/><stop offset="1" stop-color="#171820"/>
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.38" r="0.5">
          <stop offset="0" stop-color="#C49A78" stop-opacity="0.32"/>
          <stop offset="1" stop-color="#C49A78" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="300" height="450" fill="url(#bg)"/>
      <rect width="300" height="450" fill="url(#glow)"/>
      <circle cx="150" cy="172" r="70" fill="none" stroke="#C49A78" stroke-opacity="0.5"/>
      <circle cx="150" cy="172" r="42" fill="#C49A78" fill-opacity="0.16"/>
      <text x="150" y="298" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="#E9DED2">show stopper.</text>
      <text x="150" y="330" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="10" letter-spacing="3" fill="#8C887F">IMAGE COMING SOON</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  })();

  // Genre-aware placeholder for live cards that have no poster.
  function genreDefaultImage(genres) {
    const genre = (Array.isArray(genres) ? genres[0] : genres) || "Story";
    const [a, , c] = GENRE_PALETTES[hash(genre) % GENRE_PALETTES.length];
    const label = String(genre).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[ch]));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="#171820"/>
        </linearGradient>
        <radialGradient id="r" cx="0.72" cy="0.2" r="0.62">
          <stop offset="0" stop-color="${c}" stop-opacity="0.55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="300" height="450" fill="url(#g)"/>
      <rect width="300" height="450" fill="url(#r)"/>
      <circle cx="208" cy="96" r="62" fill="none" stroke="${c}" stroke-opacity="0.45"/>
      <circle cx="208" cy="96" r="34" fill="${c}" fill-opacity="0.16"/>
      <text x="28" y="330" font-family="Georgia, serif" font-size="38" fill="#E9DED2">${label}</text>
      <text x="28" y="368" font-family="Helvetica, Arial, sans-serif" font-size="10" letter-spacing="3" fill="#E9DED2" fill-opacity="0.6">SHOW STOPPER</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  const COUNTRY_NAMES = {
    KR: "South Korea", CN: "China", TH: "Thailand", JP: "Japan", TW: "Taiwan",
    HK: "Hong Kong", US: "United States", GB: "United Kingdom", IN: "India",
    PH: "Philippines", ID: "Indonesia", VN: "Vietnam", MY: "Malaysia",
    SG: "Singapore", CA: "Canada", AU: "Australia", NZ: "New Zealand",
    FR: "France", DE: "Germany", IT: "Italy", ES: "Spain", BR: "Brazil",
    MX: "Mexico", ZA: "South Africa", NG: "Nigeria", TR: "Turkey", RU: "Russia"
  };
  const LANGUAGE_NAMES = {
    ko: "Korean", zh: "Chinese", th: "Thai", ja: "Japanese", en: "English",
    hi: "Hindi", tl: "Filipino", id: "Indonesian", vi: "Vietnamese", ms: "Malay",
    fr: "French", de: "German", es: "Spanish", it: "Italian", pt: "Portuguese",
    ru: "Russian", tr: "Turkish", ar: "Arabic", nl: "Dutch", pl: "Polish",
    sv: "Swedish", da: "Danish", no: "Norwegian", fi: "Finnish"
  };

  const KIND_LABEL = { stream: "Streaming", read: "Reading", buy: "Buy", find: "Find a copy", check: "Live availability" };

  const SERVICE_LINKS = {
    "Netflix": (q) => `https://www.netflix.com/search?q=${enc(q)}`,
    "Viki": (q) => `https://www.viki.com/search?q=${enc(q)}`,
    "Crunchyroll": (q) => `https://www.crunchyroll.com/search?q=${enc(q)}`,
    "iQIYI": (q) => `https://www.iq.com/search?query=${enc(q)}`,
    "GMMTV YouTube": (q) => `https://www.youtube.com/@GMMTV/search?query=${enc(q)}`,
    "Prime Video": (q) => `https://www.amazon.com/s?k=${enc(q)}&i=instant-video`,
    "Open Library": (q) => `https://openlibrary.org/search?q=${enc(q)}`,
    "Goodreads": (q) => `https://www.goodreads.com/search?q=${enc(q)}`,
    "NovelUpdates": (q) => `https://www.novelupdates.com/?s=${enc(q)}`,
    "Webtoon": (q) => `https://www.webtoons.com/en/search?keyword=${enc(q)}`,
    "Tappytoon": (q) => `https://www.tappytoon.com/en/search?q=${enc(q)}`,
    "Seven Seas": (q) => `https://sevenseasentertainment.com/?s=${enc(q)}`,
    "Lunarwrite": () => "https://play.google.com/store/apps/details?id=com.meb.lunarwrite",
    "Mebmarket": () => "https://www.mebmarket.com/",
    "Google Books": (q) => `https://www.google.com/search?tbm=bks&q=${enc(q)}`,
    "WorldCat": (q) => `https://search.worldcat.org/search?q=${enc(q)}`,
    "JustWatch": (q) => `https://www.justwatch.com/us/search?q=${enc(q)}`
  };

  function serviceUrl(service, query) {
    const fn = SERVICE_LINKS[service];
    return fn ? fn(query) : null;
  }

  function matchesQuery(item, query) {
    const hay = norm([
      item.title, item.originalTitle, item.author, item.country, item.language,
      ...(item.genres || []), ...(item.moods || []),
      ...(item.cast || []).flatMap((c) => [c.actor, c.role]),
      ...((item.book && item.book.adaptationIds) || []).map((id) => (byId.get(id) || {}).title || ""),
      ...(item.type !== "book" ? adaptedBooksFor(item.id).map((b) => b.title) : []),
      item.book?.format, item.book?.status,
      ...(BOOK_EDITIONS[item.id] || []).flatMap((ed) => [ed.language, ed.publisher, ed.format])
    ].filter(Boolean).join(" "));
    return norm(query).split(/\s+/).filter(Boolean).every((token) => hay.includes(token));
  }

  function universesOf(item) {
    const list = [];
    if (item.type !== "book") {
      if (item.country === "South Korea") list.push("kdrama");
      if (item.country === "China") list.push("cdrama");
      if (item.country === "Thailand") list.push("thai");
      if (item.country === "Japan") list.push("japanese");
    }
    if (item.bl) list.push("bl");
    return list;
  }

  const toastEl = () => document.getElementById("toast");
  let toastTimer = null;
  function toast(message) {
    const el = toastEl();
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
  }

  // Designed confirmation dialog (replaces the browser's native confirm).
  function askConfirm({ title = "Are you sure?", message = "", confirmLabel = "Delete" } = {}) {
    const root = document.getElementById("modal-root");
    if (!root) return Promise.resolve(window.confirm(message || title));
    root.innerHTML = `<div class="confirm-overlay" data-confirm-overlay>
      <div class="confirm-panel" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
        <p class="eyebrow">Please confirm</p>
        <h2 class="confirm-title" id="confirm-title">${esc(title)}</h2>
        ${message ? `<p class="confirm-message" id="confirm-msg">${esc(message)}</p>` : ""}
        <div class="confirm-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-confirm-cancel>Cancel</button>
          <button class="btn btn-danger btn-sm" type="button" data-confirm-ok>${esc(confirmLabel)}</button>
        </div>
      </div>
    </div>`;
    document.body.style.overflow = "hidden";
    const overlay = root.querySelector("[data-confirm-overlay]");
    overlay.querySelector("[data-confirm-cancel]")?.focus();
    return new Promise((resolve) => {
      const done = (value) => {
        root.innerHTML = "";
        document.body.style.overflow = "";
        document.removeEventListener("keydown", onKey);
        resolve(value);
      };
      const onKey = (ev) => {
        if (ev.key === "Escape") done(false);
        if (ev.key === "Enter") done(true);
      };
      document.addEventListener("keydown", onKey);
      overlay.addEventListener("click", (ev) => {
        if (ev.target === overlay || ev.target.closest("[data-confirm-cancel]")) return done(false);
        if (ev.target.closest("[data-confirm-ok]")) return done(true);
      });
    });
  }

  /* -------------------------------------------------------
     Cover art - procedural, clearly illustrative
     ------------------------------------------------------- */
  const COVER_PALETTES = {
    korean: [
      ["#241E2B", "#4E3445", "#C49A78", "#E9DED2"],
      ["#1D2430", "#34445A", "#A8B9D0", "#E9DED2"],
      ["#271F1D", "#4F3830", "#C9879C", "#E7B9A6"]
    ],
    chinese: [
      ["#241D1A", "#4A3230", "#B99A60", "#E9DED2"],
      ["#1D2420", "#33443D", "#526C65", "#D8C7A7"],
      ["#241A1D", "#43282D", "#762F39", "#E9DED2"]
    ],
    japanese: [
      ["#1B2230", "#31435E", "#A8B9D0", "#E9DED2"],
      ["#221D2A", "#3F3250", "#B8A9C9", "#E9DED2"],
      ["#1D2427", "#33443F", "#A9B7AD", "#E9DED2"]
    ],
    thai: [
      ["#271F1C", "#4F352C", "#E7B9A6", "#E9DED2"],
      ["#1D2422", "#35453D", "#A9B7AD", "#E9DED2"],
      ["#272019", "#4C3A25", "#B99A60", "#E9DED2"]
    ],
    bl: [
      ["#251C23", "#4E2F3E", "#C9879C", "#E9DED2"],
      ["#211C29", "#3E314F", "#B8A9C9", "#E9DED2"],
      ["#261F1C", "#4F3630", "#E7B9A6", "#E9DED2"]
    ],
    books: [
      ["#211D16", "#443A29", "#B99A60", "#E9DED2"],
      ["#1B2220", "#2F423B", "#526C65", "#D8C7A7"],
      ["#231E20", "#432E33", "#762F39", "#E9DED2"]
    ]
  };

  function coverTheme(item) {
    const key = item.type === "book" ? "books"
      : item.bl ? "bl"
      : item.country === "China" ? "chinese"
      : item.language === "Korean" ? "korean"
      : item.language === "Japanese" ? "japanese"
      : item.language === "Thai" ? "thai"
      : "korean";
    const pal = COVER_PALETTES[key][hash(item.id) % 3];
    return { key, pal };
  }

  let artSeq = 0;
  function coverArtSVG(item) {
    const { key, pal } = coverTheme(item);
    const accent = pal[2];
    const light = pal[3];
    const rand = rng(hash(item.id));
    const uid = `ag-${item.id}-${artSeq += 1}`;

    const stars = Array.from({ length: 16 }, () => {
      const x = (rand() * 300).toFixed(1);
      const y = (rand() * 265).toFixed(1);
      const r = (0.5 + rand() * 1.3).toFixed(2);
      const o = (0.12 + rand() * 0.38).toFixed(2);
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${light}" opacity="${o}"/>`;
    }).join("");

    let motif = "";

    if (key === "korean") {
      const cx = (80 + rand() * 150).toFixed(0);
      const cy = (88 + rand() * 92).toFixed(0);
      const rad = (34 + rand() * 28).toFixed(0);
      motif = `
        <circle cx="${cx}" cy="${cy}" r="${rad}" fill="${accent}" opacity=".26"/>
        <circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${light}" stroke-opacity=".16"/>
        <path d="M0 352 Q 70 306 150 342 T 300 322 L300 450 L0 450 Z" fill="${accent}" opacity=".16"/>
        <path d="M0 384 Q 90 354 180 378 T 300 366 L300 450 L0 450 Z" fill="${light}" opacity=".06"/>`;
    } else if (key === "japanese") {
      const cx = (62 + rand() * 170).toFixed(0);
      const cy = (86 + rand() * 74).toFixed(0);
      const rad = (38 + rand() * 30).toFixed(0);
      const waves = Array.from({ length: 7 }, (_, i) => {
        const y = 248 + i * 18;
        return `<path d="M-10 ${y} Q 40 ${y - 14} 90 ${y} T 190 ${y} T 290 ${y}" fill="none" stroke="${light}" stroke-opacity="${(0.17 - i * 0.013).toFixed(3)}" stroke-width="1"/>`;
      }).join("");
      const petals = Array.from({ length: 9 }, () => {
        const x = (rand() * 300).toFixed(0);
        const y = (rand() * 260).toFixed(0);
        const rot = (rand() * 180).toFixed(0);
        const o = (0.18 + rand() * 0.3).toFixed(2);
        return `<ellipse cx="${x}" cy="${y}" rx="3.4" ry="1.5" fill="${accent}" opacity="${o}" transform="rotate(${rot} ${x} ${y})"/>`;
      }).join("");
      motif = `
        <circle cx="${cx}" cy="${cy}" r="${rad}" fill="${accent}" opacity=".22"/>
        <circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${light}" stroke-opacity=".18"/>
        ${waves}${petals}`;
    } else if (key === "thai") {
      const petals = [56, 84, 112, 140].map((rx, i) => `
        <ellipse cx="150" cy="296" rx="${rx}" ry="${(rx * 0.42).toFixed(0)}" fill="none"
          stroke="${i % 2 ? light : accent}" stroke-opacity="${(0.28 - i * 0.05).toFixed(2)}"
          transform="rotate(${i % 2 ? -8 : 5} 150 296)"/>`).join("");
      motif = `
        <circle cx="150" cy="${(112 + rand() * 20).toFixed(0)}" r="${(38 + rand() * 16).toFixed(0)}" fill="${accent}" opacity=".2"/>
        ${petals}
        <path d="M0 392 Q 150 352 300 392 L300 450 L0 450 Z" fill="${accent}" opacity=".12"/>`;
    } else if (key === "bl") {
      const gap = (20 + rand() * 22).toFixed(0);
      motif = `
        <circle cx="${150 - gap}" cy="204" r="64" fill="${accent}" opacity=".15"/>
        <circle cx="${150 - gap}" cy="204" r="64" fill="none" stroke="${light}" stroke-opacity=".2"/>
        <circle cx="${Number(150) + Number(gap)}" cy="222" r="64" fill="${light}" opacity=".05"/>
        <circle cx="${Number(150) + Number(gap)}" cy="222" r="64" fill="none" stroke="${accent}" stroke-opacity=".38"/>
        <path d="M0 374 Q 80 342 160 368 T 300 352 L300 450 L0 450 Z" fill="${accent}" opacity=".1"/>`;
    } else {
      const x = (62 + rand() * 38).toFixed(0);
      const w = (114 + rand() * 42).toFixed(0);
      const lines = Array.from({ length: 8 }, (_, i) =>
        `<line x1="${Number(x) + 16}" y1="${168 + i * 13}" x2="${Number(x) + Number(w) - 16}" y2="${168 + i * 13}" stroke="${light}" stroke-opacity=".11"/>`).join("");
      motif = `
        <path d="M ${x} 332 L ${x} 172 Q ${x} 118 ${Number(x) + Number(w) / 2} 118 Q ${Number(x) + Number(w)} 118 ${Number(x) + Number(w)} 172 L ${Number(x) + Number(w)} 332 Z"
          fill="none" stroke="${light}" stroke-opacity=".2"/>
        <circle cx="${Number(x) + Number(w) / 2}" cy="198" r="${(28 + rand() * 10).toFixed(0)}" fill="${accent}" opacity=".2"/>
        ${lines}
        <path d="M0 392 Q 150 362 300 392 L300 450 L0 450 Z" fill="${accent}" opacity=".1"/>`;
    }

    return `<svg viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice" role="presentation" focusable="false" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${pal[0]}"/>
          <stop offset="1" stop-color="${pal[1]}"/>
        </linearGradient>
      </defs>
      <rect width="300" height="450" fill="url(#${uid})"/>
      ${stars}
      ${motif}
      <rect x="10" y="10" width="280" height="430" fill="none" stroke="${light}" stroke-opacity=".1"/>
    </svg>`;
  }

  function coverMeta(item) {
    const bits = [];
    if (item.year) bits.push(item.year);
    if (item.type === "book") bits.push(item.book?.format || "Book");
    else if (item.type === "movie") bits.push("Film");
    else if (item.episodes) bits.push(`${item.episodes} EP`);
    return bits.join(" · ");
  }

  function coverHTML(item, opts = {}) {
    const theme = coverTheme(item);
    const img = IMAGES[item.id] || {};
    const photo = img.poster || img.cover || "";
    const typeText = item.type === "book" ? (item.book?.format || "Novel") : item.type === "movie" ? "Film" : "Series";
    const status = item.type === "book" && item.book ? item.book.status : "";
    const mark = status
      ? `<span class="cover-mark ${status === "Complete" ? "cover-mark--done" : "cover-mark--ongoing"}">${esc(status)}</span>`
      : `<span class="cover-mark">${esc(countryShort(item.country))}</span>`;
    const classes = ["cover", photo ? "cover--photo" : "", opts.small ? "cover--sm" : "", opts.xs ? "cover--xs" : "", opts.large ? "cover--lg" : ""].filter(Boolean).join(" ");
    return `<div class="${classes}" style="--c1:${theme.pal[0]};--c2:${theme.pal[1]};--ca:${theme.pal[2]};--cb:${theme.pal[3]}">
      ${photo ? `<img class="cover-img" src="${esc(photo)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'">` : `<div class="cover-art">${coverArtSVG(item)}</div>`}
      <div class="cover-top">
        <span class="cover-type">${esc(typeText)}${item.bl ? " · BL" : ""}</span>
        ${mark}
      </div>
      <div class="cover-bottom">
        <p class="cover-title">${esc(item.title)}</p>
        <p class="cover-meta">${esc(coverMeta(item))}</p>
      </div>
    </div>`;
  }

  function miniArt(item) {
    const img = IMAGES[item.id] || {};
    const photo = img.poster || img.cover;
    if (photo) return `<span class="mini-art mini-art--photo"><img src="${esc(photo)}" alt="" loading="lazy"></span>`;
    const theme = coverTheme(item);
    return `<span class="mini-art" style="--m1:${theme.pal[1]};--m2:${theme.pal[0]}">${esc(initials(item.title))}</span>`;
  }

  /* -------------------------------------------------------
     Cards, rails, shared components
     ------------------------------------------------------- */
  function cardMeta(item) {
    const bits = [];
    if (item.year) bits.push(item.year);
    bits.push(countryShort(item.country));
    if (item.type === "show" && item.episodes) bits.push(`${item.episodes} ep`);
    if (item.type === "movie" && item.minutes) bits.push(`${item.minutes} min`);
    return bits.filter(Boolean).join(" · ");
  }

  function whereSummary(item) {
    if (item.type === "book" && item.book) return [item.book.status, item.book.format].filter(Boolean).join(" · ") || "Book";
    const services = (item.availability || []).map((a) => a.service).slice(0, 2);
    return services.length ? services.join(" · ") : "Availability unlisted";
  }

  function titleCard(item, opts = {}) {
    return `<a class="title-card" href="#/title/${item.id}">
      ${coverHTML(item)}
      <div class="title-card-body">
        <p class="title-card-kicker">${esc([typeLabel(item), item.language].filter(Boolean).join(" · "))}</p>
        <h3 class="title-card-title">${esc(item.title)}</h3>
        <p class="title-card-meta">${esc(cardMeta(item))}</p>
        <p class="title-card-where">${esc(whereSummary(item))}</p>
        ${opts.reason ? `<p class="title-card-reason">${esc(opts.reason)}</p>` : ""}
      </div>
    </a>`;
  }

  function railSection({ id, eyebrow, title, sub, items, link, linkLabel }) {
    return `<section class="section" aria-labelledby="${id}-title">
      <div class="container">
        <div class="section-head">
          <div class="section-head-copy">
            <p class="eyebrow">${esc(eyebrow)}</p>
            <h2 class="section-title" id="${id}-title">${esc(title)}</h2>
            ${sub ? `<p class="section-sub">${esc(sub)}</p>` : ""}
          </div>
          <div class="rail-controls">
            ${link ? `<a class="section-link" href="${link}">${esc(linkLabel || "View all")} →</a>` : ""}
            <button class="rail-btn" type="button" data-action="rail" data-target="${id}" data-dir="-1" aria-label="Scroll ${esc(title)} left">←</button>
            <button class="rail-btn" type="button" data-action="rail" data-target="${id}" data-dir="1" aria-label="Scroll ${esc(title)} right">→</button>
          </div>
        </div>
        <div class="rail-wrap">
          <div class="rail" id="${id}">
            ${items.map((item) => titleCard(item)).join("")}
          </div>
        </div>
      </div>
    </section>`;
  }

  function moodCard(m, opts = {}) {
    const inner = `<span class="mood-label">${esc(m.label)}</span><span class="mood-blurb">${esc(m.blurb)}</span>`;
    const style = `--mood-accent:${m.accent}`;
    if (opts.link) {
      return `<a class="mood-card ${opts.active ? "is-active" : ""}" href="${opts.link}" style="${style}">${inner}</a>`;
    }
    return `<button type="button" class="mood-card ${opts.active ? "is-active" : ""}" data-action="toggle-mood" data-mood="${m.id}" aria-pressed="${!!opts.active}" style="${style}">${inner}</button>`;
  }

  function collectionCard(c) {
    return `<a class="collection-card" href="#/collection/${c.id}" style="--col-accent:${c.accent}">
      <div class="collection-card-top">
        <p class="collection-eyebrow">${esc(c.eyebrow)}</p>
        <h3 class="collection-title">${esc(c.title)}</h3>
        <p class="collection-desc">${esc(c.description)}</p>
      </div>
      <div class="collection-card-bottom">
        <span>${c.titleIds.length} stories</span>
        <span class="collection-arrow">→</span>
      </div>
    </a>`;
  }

  const UNIVERSES = {
    kdrama: {
      kicker: "THE K-DRAMA UNIVERSE",
      cardTitle: "K-Drama Universe",
      cardDesc: "Seoul nights, warm cafés, rain, city lights and contemporary romance.",
      eyebrow: "UNIVERSE · K-DRAMA",
      pageTitle: "Stories that make ordinary moments unforgettable.",
      pageDesc: "Contemporary romance, character dramas, thrillers and films from South Korea. Dusty rose, muted blue and sage appear in selected collections.",
      accent: "#C49A78",
      match: (t) => t.type !== "book" && t.country === "South Korea",
      filterParam: "universe=kdrama"
    },
    cdrama: {
      kicker: "THE C-DRAMA UNIVERSE",
      cardTitle: "C-Drama Universe",
      cardDesc: "Palaces, mountains, lanterns, silk, jade and moonlight.",
      eyebrow: "UNIVERSE · C-DRAMA",
      pageTitle: "Where love survives a thousand lifetimes.",
      pageDesc: "Historical romance, xianxia, wuxia, palace drama and modern Chinese romance. Imperial wine, antique gold and jade are used as selective accents.",
      accent: "#B99A60",
      match: (t) => t.type !== "book" && t.country === "China",
      filterParam: "universe=cdrama"
    },
    bl: {
      kicker: "BOYS LOVE",
      cardTitle: "BL Universe",
      cardDesc: "Intimate stories of love, connection and everything left unsaid.",
      eyebrow: "UNIVERSE · BOYS LOVE",
      pageTitle: "Stories of love, connection and everything left unsaid.",
      pageDesc: "Boys' Love series, films and novels from Thailand, Korea, Japan, Taiwan, China and beyond - warm, intimate and treated with care. On-screen pairings are kept clearly separate from private lives.",
      accent: "#C9879C",
      match: (t) => t.bl,
      filterParam: "universe=bl"
    },
    thai: {
      kicker: "THE THAI DRAMA UNIVERSE",
      cardTitle: "Thai Drama Universe",
      cardDesc: "Golden-hour warmth, campus stories, BL and GL from Thailand.",
      eyebrow: "UNIVERSE · THAI",
      pageTitle: "Sunlight, sea and stubborn hearts.",
      pageDesc: "Thai series and films - romance, campus chaos, BL and GL - with warm amber accents over the shared midnight foundation.",
      accent: "#D5A36A",
      match: (t) => t.type !== "book" && t.country === "Thailand",
      filterParam: "universe=thai"
    },
    japanese: {
      kicker: "THE JAPANESE UNIVERSE",
      cardTitle: "Japanese Universe",
      cardDesc: "Quiet frames, midnight diners and strange cities.",
      eyebrow: "UNIVERSE · JAPANESE",
      pageTitle: "Quiet frames, loud feelings.",
      pageDesc: "Japanese series and films - romance, slice of life, survival and everything in between.",
      accent: "#A8B9D0",
      match: (t) => t.type !== "book" && t.country === "Japan",
      filterParam: "universe=japanese"
    }
  };

  const UNIVERSE_ORDER = ["kdrama", "cdrama", "thai", "japanese", "bl"];
  const HOME_UNIVERSE_ORDER = ["kdrama", "cdrama", "bl"];

  function universeCard(key) {
    const u = UNIVERSES[key];
    const count = TITLES.filter(u.match).length;
    return `<a class="universe-card" href="#/universe/${key}" style="--uni-accent:${u.accent}">
      <p class="universe-kicker">${esc(u.kicker)}</p>
      <h3 class="universe-title">${esc(u.cardTitle)}</h3>
      <p class="universe-desc">${esc(u.cardDesc)}</p>
      <span class="universe-count">${count} stories · Explore</span>
    </a>`;
  }

  /* -------------------------------------------------------
     Performers and on-screen pairings
     ------------------------------------------------------- */
  const PAIRINGS = DATA.pairings || [];
  const PAIRING_BY_ID = new Map(PAIRINGS.map((p) => [p.id, p]));

  const ACTORS = (() => {
    const map = new Map();
    TITLES.forEach((t) => (t.cast || []).forEach((c) => {
      if (!map.has(c.actor)) map.set(c.actor, { name: c.actor, works: [], countries: new Set() });
      const actor = map.get(c.actor);
      actor.works.push({ titleId: t.id, role: c.role });
      if (t.country) actor.countries.add(t.country);
    }));
    return map;
  })();

  function pairingsForActor(name) {
    return PAIRINGS.filter((p) => p.actors.includes(name));
  }

  function pairingsForTitle(id) {
    return PAIRINGS.filter((p) => p.entries.some((e) => e.titleId === id));
  }

  function pairingAvatar(pair, index) {
    const entry = pair.entries[0] || {};
    const item = byId.get(entry.titleId);
    const img = item ? (IMAGES[item.id] || {}) : {};
    const src = img.poster || img.cover || DEFAULT_IMAGE;
    return `<span class="pairing-avatar pairing-avatar--photo"><img src="${esc(src)}" alt="" loading="lazy" style="object-position:${index ? "72%" : "28%"} 24%" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'"></span>`;
  }

  function pairingCard(p) {
    const first = p.entries[0] || {};
    const item = byId.get(first.titleId);
    const bl = p.entries.some((e) => byId.get(e.titleId)?.bl);
    return `<a class="pairing-card ${bl ? "pairing-card--bl" : ""}" href="#/pairing/${p.id}">
      <span class="pairing-avatars" aria-hidden="true">
        ${pairingAvatar(p, 0)}${pairingAvatar(p, 1)}
      </span>
      <span class="pairing-title">On-screen pairing</span>
      <span class="pairing-names">${esc(p.actors[0])} &amp; ${esc(p.actors[1])}</span>
      <span class="pairing-characters">${esc((first.characters || []).join(" & "))}${item ? ` · ${esc(item.title)}` : ""}</span>
    </a>`;
  }

  function pairingSection(list, opts = {}) {
    if (!list.length) return "";
    return `<section class="section" ${opts.compact ? 'style="padding-top:0"' : ""} aria-labelledby="${opts.id || "pairings"}-title">
      <div class="container">
        <div class="section-head">
          <div class="section-head-copy">
            <p class="eyebrow">${esc(opts.eyebrow || "On-screen chemistry")}</p>
            <h2 class="section-title" id="${opts.id || "pairings"}-title">${esc(opts.title || "Couples you will never forget.")}</h2>
            <p class="section-sub">Pairings are fictional characters played by real performers. Nothing here implies a real-life relationship.</p>
          </div>
        </div>
        <div class="rail-shell" data-rail-shell>
          <div class="pairing-rail" data-rail>${list.map(pairingCard).join("")}</div>
          <button class="rail-nav rail-nav--prev" type="button" data-action="rail-scroll" data-rail-dir="-1" aria-label="Scroll pairings back">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m14 6-6 6 6 6"/></svg>
          </button>
          <button class="rail-nav rail-nav--next" type="button" data-action="rail-scroll" data-rail-dir="1" aria-label="Scroll pairings forward">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m10 6 6 6-6 6"/></svg>
          </button>
          <div class="rail-progress" aria-hidden="true"><span data-rail-progress></span></div>
        </div>
      </div>
    </section>`;
  }

  function updateRailNav(rail) {
    const shell = rail.closest("[data-rail-shell]");
    if (!shell) return;
    const max = rail.scrollWidth - rail.clientWidth;
    shell.querySelectorAll("[data-rail-dir]").forEach((btn) => {
      const dir = Number(btn.dataset.railDir);
      btn.disabled = max <= 4 || (dir < 0 ? rail.scrollLeft <= 4 : rail.scrollLeft >= max - 4);
    });
    const bar = shell.querySelector("[data-rail-progress]");
    if (!bar) return;
    if (max <= 4) {
      bar.style.width = "100%";
      bar.style.transform = "none";
      return;
    }
    const ratio = Math.min(1, Math.max(0, rail.scrollLeft / max));
    bar.style.width = "28%";
    bar.style.transform = `translateX(${ratio * (72 / 28) * 100}%)`;
  }

  function initRails() {
    $$("[data-rail]").forEach((rail) => {
      if (rail.dataset.railBound) return;
      rail.dataset.railBound = "1";
      rail.addEventListener("scroll", () => updateRailNav(rail), { passive: true });
      updateRailNav(rail);
    });
  }

  /* -------------------------------------------------------
     Library
     ------------------------------------------------------- */
  const STATUSES = [
    { id: "plan", label: "Plan" },
    { id: "watching", label: "Watching" },
    { id: "completed", label: "Completed" },
    { id: "on-hold", label: "On hold" },
    { id: "dropped", label: "Dropped" }
  ];

  function shelfStatusLabel(status, item) {
    const book = item && item.type === "book";
    if (status === "plan") return book ? "Plan to read" : "Plan to watch";
    if (status === "watching") return book ? "Reading" : "Watching";
    if (status === "completed") return "Completed";
    if (status === "on-hold") return "On hold";
    if (status === "dropped") return "Dropped";
    return "Not saved";
  }

  function setLibraryEntry(id, patch) {
    if (!byId.has(id)) return;
    const existing = library[id] || {
      status: "plan", progress: 0, rating: 0, note: "", favourite: false, updatedAt: Date.now()
    };
    library[id] = { ...existing, ...patch, updatedAt: Date.now() };
    save(LS.library, library);
  }

  function removeLibraryEntry(id) {
    delete library[id];
    save(LS.library, library);
  }

  function markStatus(id, status) {
    const entry = library[id] || {};
    const today = new Date().toISOString().slice(0, 10);
    const patch = { status };
    if ((status === "watching" || status === "completed") && !entry.startedAt) patch.startedAt = today;
    if (status === "completed") patch.completedAt = today;
    if (status !== "completed") patch.completedAt = null;
    setLibraryEntry(id, patch);
  }

  function libraryEntries() {
    return Object.entries(library)
      .map(([id, entry]) => ({ id, entry, item: byId.get(id) }))
      .filter((e) => e.item)
      .sort((a, b) => (b.entry.updatedAt || 0) - (a.entry.updatedAt || 0));
  }

  const progressTotal = (item) => item && (item.episodes || item.book?.chapters || 0);
  const progressUnit = (item) => (item && item.type === "book" ? "Chapter" : "Episode");

  function pct(value, total) {
    if (!total) return 0;
    return Math.max(0, Math.min(100, Math.round((value / total) * 100)));
  }

  function starsRow(rating) {
    return "★".repeat(rating) + "☆".repeat(Math.max(0, 5 - rating));
  }

  /* -------------------------------------------------------
     Recommendations (simple, explainable rules)
     ------------------------------------------------------- */
  function similarTo(item, limit = 6) {
    return TITLES
      .filter((t) => t.id !== item.id)
      .map((t) => {
        let score = 0;
        const bits = [];
        const sharedGenres = t.genres.filter((g) => item.genres.includes(g));
        if (sharedGenres.length) {
          score += sharedGenres.length * 3;
          bits.push(sharedGenres.slice(0, 2).join(" · "));
        }
        if (t.language === item.language) { score += 2; bits.push(`Also ${t.language}`); }
        if (t.type === item.type) score += 1;
        if (t.bl === item.bl) score += 1;
        const sharedMoods = t.moods.filter((m) => item.moods.includes(m));
        if (sharedMoods.length) {
          score += 2;
          const m = MOOD_BY_ID.get(sharedMoods[0]);
          if (m) bits.push(m.label);
        }
        return { t, score, reason: bits.length ? bits.slice(0, 2).join(" · ") : "" };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.t.title.localeCompare(b.t.title))
      .slice(0, limit);
  }

  function personalRecommendations(limit = 6) {
    const saved = libraryEntries();
    if (!saved.length) {
      return {
        personal: false,
        items: TITLES.filter((t) => t.trending).slice(0, limit),
        heading: "Popular right now",
        sub: "Save a few stories and this row will start following your taste."
      };
    }
    const langWeight = {};
    const genreWeight = {};
    const moodSet = new Set();
    let likesBl = false;
    saved.forEach(({ item }) => {
      langWeight[item.language] = (langWeight[item.language] || 0) + 1;
      item.genres.forEach((g) => { genreWeight[g] = (genreWeight[g] || 0) + 1; });
      item.moods.forEach((m) => moodSet.add(m));
      if (item.bl) likesBl = true;
    });
    const scored = TITLES
      .filter((t) => !library[t.id])
      .map((t) => {
        let score = 0;
        if (langWeight[t.language]) score += 3;
        t.genres.forEach((g) => { if (genreWeight[g]) score += genreWeight[g]; });
        if (likesBl && t.bl) score += 2;
        if (t.moods.some((m) => moodSet.has(m))) score += 2;
        return { t, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.t.title.localeCompare(b.t.title))
      .slice(0, limit);
    return {
      personal: true,
      items: scored.map((x) => x.t),
      heading: "Chosen from your shelf",
      sub: "Rule-based picks from the genres, languages and moods you saved - not an AI model."
    };
  }

  /* -------------------------------------------------------
     Hero
     ------------------------------------------------------- */
  let heroIndex = 0;

  function heroItem() { return byId.get(DATA.heroIds[heroIndex]) || TITLES[0]; }
  function heroAccent(item) { return coverTheme(item).pal[2]; }

  function stackHTML() {
    const ids = DATA.heroIds;
    const current = ids[heroIndex];
    const others = ids.filter((_, i) => i !== heroIndex);
    return `<div class="stack-back one">${coverHTML(byId.get(others[0]))}</div>
      <div class="stack-back two">${coverHTML(byId.get(others[1]))}</div>
      <div class="stack-front">${coverHTML(byId.get(current), { large: true })}</div>`;
  }

  function heroCaption(item) {
    const idx = DATA.heroIds.indexOf(item.id);
    const line = DATA.heroLines[idx] || "";
    return `<a class="hero-caption-link" href="#/title/${esc(item.id)}"><strong>${esc(item.title)}</strong></a>
      <span class="dot"></span>${esc(item.language)} ${item.type === "book" ? "novel" : "story"} · ${item.year || ""}
      <span class="dot"></span><span class="serif italic muted">${esc(line)}</span>`;
  }

  function heroBackdropImg(item) {
    const img = IMAGES[item.id] || {};
    const src = img.backdrop || img.poster;
    return src ? `<img src="${esc(src)}" alt="" aria-hidden="true" decoding="async">` : "";
  }

  function heroHTML() {
    const item = heroItem();
    return `<section class="hero" id="hero" style="--hero-accent:${heroAccent(item)}">
      <div class="hero-backdrop" id="hero-backdrop" aria-hidden="true">${heroBackdropImg(item)}</div>
      ${petalsHTML()}
      <div class="container hero-inner">
        <div class="hero-copy">
          <p class="eyebrow">A world of stories</p>
          <h1 class="display">Some stories <em>never really</em> end.</h1>
          <p class="lede hero-lede">Find the stories that make you laugh, cry, fall in love and stay a little longer - K-dramas, C-dramas, Thai dramas, Boys' Love and the books beside them.</p>
          <div class="hero-actions">
            <a class="btn btn-solid" href="#/discover">Explore stories
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </a>
          </div>
          <div class="hero-caption">
            <div class="hero-dots" role="group" aria-label="Featured stories">
              ${DATA.heroIds.map((id, i) => `<button type="button" class="hero-dot ${i === heroIndex ? "is-active" : ""}" data-action="hero-dot" data-index="${i}" aria-label="Feature ${esc(byId.get(id).title)}" aria-pressed="${i === heroIndex}"></button>`).join("")}
            </div>
            <span id="hero-caption-text">${heroCaption(item)}</span>
          </div>
        </div>
        <div class="hero-art">
          <div class="poster-stack" id="hero-stack">${stackHTML()}</div>
        </div>
      </div>
    </section>`;
  }

  function petalsHTML() {
    return `<div class="petals" aria-hidden="true">
      ${Array.from({ length: 6 }, (_, i) => `<span class="petal" style="--x:${12 + i * 14}%;--dur:${14 + i * 3}s;--delay:${i * 2.4}s;--drift:${i % 2 ? -60 : 50}px"></span>`).join("")}
    </div>`;
  }

  function updateHero(index) {
    heroIndex = index;
    const item = heroItem();
    const stack = document.getElementById("hero-stack");
    if (stack) {
      stack.innerHTML = stackHTML();
      stack.classList.remove("hero-stack-fade");
      void stack.offsetWidth;
      stack.classList.add("hero-stack-fade");
    }
    $$(".hero-dot").forEach((dot, i) => {
      dot.classList.toggle("is-active", i === index);
      dot.setAttribute("aria-pressed", String(i === index));
    });
    const caption = document.getElementById("hero-caption-text");
    if (caption) caption.innerHTML = heroCaption(item);
    const backdrop = document.getElementById("hero-backdrop");
    if (backdrop) backdrop.innerHTML = heroBackdropImg(item);
    const hero = document.getElementById("hero");
    if (hero) hero.style.setProperty("--hero-accent", heroAccent(item));
  }

  /* -------------------------------------------------------
     Home page
     ------------------------------------------------------- */
  function shelfStrip() {
    const entries = libraryEntries().slice(0, 6);
    if (!entries.length) {
      return `<div class="continue-empty">
        <div>
          <p class="eyebrow">Your shelf</p>
          <h2 class="section-title">Your shelf is waiting.</h2>
          <p class="section-sub">Save a story to keep it close - progress, ratings and private notes live here.</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="#/discover">Find something to keep</a>
      </div>`;
    }
    return `<div class="continue-head">
      <div>
        <p class="eyebrow">Your shelf</p>
        <h2 class="section-title">Pick up where you left off</h2>
      </div>
      <a class="section-link" href="#/my">Open My Universe →</a>
    </div>
    <div class="continue-rail">
      ${entries.map(({ item, entry }) => {
        const total = progressTotal(item);
        const done = entry.progress || 0;
        return `<a class="continue-card" href="#/title/${item.id}">
          <div class="continue-cover">${coverHTML(item, { small: true })}</div>
          <div class="continue-info">
            <p class="title-card-kicker">${esc(shelfStatusLabel(entry.status, item))} · ${typeLabel(item)}</p>
            <h3 class="continue-title">${esc(item.title)}</h3>
            <p class="title-card-meta">${total ? `${progressUnit(item)} ${done} of ${total}` : esc(cardMeta(item))}</p>
            ${total ? `<div class="progress-track"><div class="progress-fill" style="width:${pct(done, total)}%"></div></div>` : ""}
          </div>
        </a>`;
      }).join("")}
    </div>`;
  }

  function actorList() {
    const map = new Map();
    TITLES.forEach((t) => (t.cast || []).forEach((c) => {
      if (!map.has(c.actor)) map.set(c.actor, { name: c.actor, country: t.country, titles: [] });
      map.get(c.actor).titles.push(t);
    }));
    return Array.from(map.values()).sort((a, b) => b.titles.length - a.titles.length || a.name.localeCompare(b.name));
  }

  const AVATAR_PALETTES = [
    ["#5A3A4B", "#2B222D"], ["#3E4460", "#232532"], ["#4F4432", "#28241B"],
    ["#3F5148", "#1F2624"], ["#4A3A55", "#241F2B"], ["#5C4038", "#29221F"]
  ];
  function avatarVars(name) {
    const p = AVATAR_PALETTES[hash(name) % AVATAR_PALETTES.length];
    return `--av-a:${p[0]};--av-b:${p[1]}`;
  }

  function actorCard(actor) {
    return `<a class="actor-card" href="#/actor/${enc(actor.name)}">
      <span class="avatar" style="${avatarVars(actor.name)}">${esc(initials(actor.name))}</span>
      <span class="actor-name">${esc(actor.name)}</span>
      <span class="actor-meta">${esc(countryShort(actor.country))} · ${actor.titles.length} ${actor.titles.length === 1 ? "story" : "stories"}</span>
    </a>`;
  }

  function pageHome() {
    const trending = TITLES.filter((t) => t.trending);
    const fresh = [...TITLES].filter((t) => t.year).sort((a, b) => b.year - a.year).slice(0, 8);
    const actors = actorList().slice(0, 10);
    return `${heroHTML()}

      

      


     

      <section class="section" aria-labelledby="fresh-title">
        <div class="container">
          <div class="section-head">
            <div class="section-head-copy">
              <p class="eyebrow">Fresh in the library</p>
              <h2 class="section-title" id="fresh-title">Newly added stories.</h2>
              <p class="section-sub">The newest titles in this catalogue. Release dates are only shown when they are real.</p>
            </div>
            <a class="section-link" href="#/discover">Browse everything →</a>
          </div>
          <div class="poster-grid">
            ${fresh.map((t) => titleCard(t)).join("")}
          </div>
        </div>
      </section>


      ${pairingSection(PAIRINGS.slice(0, 6))}

      <section class="editorial-close">
        <p class="eyebrow eyebrow--plain">The stories that stayed</p>
        <blockquote>Some stories end. Some become <em>a part of us.</em></blockquote>
        <a class="btn btn-ghost" href="#/my">Enter My Universe</a>
      </section>`;
  }

  /* -------------------------------------------------------
     Discover
     ------------------------------------------------------- */
  const defaultFilters = () => ({ q: "", type: "all", lang: "all", universe: "all", country: "all", genre: "all", mood: "all", episodes: "all", status: "all", bl: false, sort: "curated" });
  let discoverState = defaultFilters();

  const LANGUAGES = [...new Set(TITLES.map((t) => t.language))].sort();
  const GENRES = [...new Set(TITLES.flatMap((t) => t.genres))].sort((a, b) => a.localeCompare(b));
  const COUNTRIES = [...new Set(TITLES.map((t) => t.country))].sort();

  const EPISODE_RANGES = {
    short: { label: "1–12 episodes", test: (n) => typeof n === "number" && n <= 12 },
    mid: { label: "13–24 episodes", test: (n) => typeof n === "number" && n > 12 && n <= 24 },
    long: { label: "25–50 episodes", test: (n) => typeof n === "number" && n > 24 && n <= 50 },
    epic: { label: "More than 50 episodes", test: (n) => typeof n === "number" && n > 50 }
  };

  function readFilters(params) {
    return {
      q: params.get("q") || "",
      type: params.get("type") || "all",
      lang: params.get("lang") || "all",
      universe: params.get("universe") || "all",
      country: params.get("country") || "all",
      genre: params.get("genre") || "all",
      mood: params.get("mood") || "all",
      episodes: params.get("episodes") || "all",
      status: params.get("status") || "all",
      bl: params.get("bl") === "1",
      sort: params.get("sort") || "curated"
    };
  }

  function syncDiscoverUrl() {
    const p = new URLSearchParams();
    Object.entries(discoverState).forEach(([key, value]) => {
      if (!value || value === "all") return;
      p.set(key, value === true ? "1" : value);
    });
    const qs = p.toString();
    try {
      history.replaceState(null, "", `#/discover${qs ? `?${qs}` : ""}`);
    } catch (err) { /* file:// edge cases - filters still work in memory */ }
  }

  function filteredTitles(state) {
    const list = TITLES.filter((t) => {
      if (state.type !== "all" && t.type !== state.type) return false;
      if (state.lang !== "all" && t.language !== state.lang) return false;
      if (state.universe !== "all" && !universesOf(t).includes(state.universe)) return false;
      if (state.country !== "all" && t.country !== state.country) return false;
      if (state.genre !== "all" && !t.genres.includes(state.genre)) return false;
      if (state.mood !== "all" && !(t.moods || []).includes(state.mood)) return false;
      if (state.episodes !== "all" && !(EPISODE_RANGES[state.episodes]?.test(t.episodes))) return false;
      if (state.bl && !t.bl) return false;
      if (state.status !== "all") {
        if (t.type !== "book") return false;
        const statusText = t.book?.status || "";
        if (state.status === "complete" && !/^complete/i.test(statusText)) return false;
        if (state.status === "ongoing" && !/ongoing/i.test(statusText)) return false;
      }
      if (state.q && !matchesQuery(t, state.q)) return false;
      return true;
    });
    if (state.sort === "newest") list.sort((a, b) => (b.year || 0) - (a.year || 0));
    else if (state.sort === "oldest") list.sort((a, b) => (a.year || 9999) - (b.year || 9999));
    else if (state.sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }

  function option(value, label, selected) {
    return `<option value="${esc(value)}" ${selected === value ? "selected" : ""}>${esc(label)}</option>`;
  }

  function activeFilterChips() {
    const chips = [];
    if (discoverState.q) chips.push({ key: "q", label: `“${discoverState.q}”` });
    if (discoverState.type !== "all") chips.push({ key: "type", label: TYPE_LABEL[discoverState.type] });
    if (discoverState.lang !== "all") chips.push({ key: "lang", label: discoverState.lang });
    if (discoverState.universe !== "all") chips.push({ key: "universe", label: UNIVERSES[discoverState.universe]?.cardTitle || discoverState.universe });
    if (discoverState.country !== "all") chips.push({ key: "country", label: discoverState.country });
    if (discoverState.genre !== "all") chips.push({ key: "genre", label: discoverState.genre });
    if (discoverState.mood !== "all") chips.push({ key: "mood", label: MOOD_BY_ID.get(discoverState.mood)?.label || discoverState.mood });
    if (discoverState.episodes !== "all") chips.push({ key: "episodes", label: EPISODE_RANGES[discoverState.episodes]?.label || discoverState.episodes });
    if (discoverState.status !== "all") chips.push({ key: "status", label: discoverState.status === "complete" ? "Book complete" : "Book ongoing" });
    if (discoverState.bl) chips.push({ key: "bl", label: "Boys' Love" });
    return chips;
  }

  function pageDiscover(params) {
    discoverState = readFilters(params);
    const s = discoverState;
    return `<header class="page-head">
      <div class="container">
        <p class="eyebrow">Discover</p>
        <h1>Find the story that fits tonight.</h1>
        <p class="lede">Search the curated catalogue or filter by universe, country, language, genre, mood, cast or episode count. Every result says whether it is a series, film or book.</p>
        <p class="fine" data-tmdb-sync-note style="margin-top:10px">The catalogue refreshes automatically.</p>
      </div>
    </header>
    <section class="section" style="padding-top:0" aria-label="Catalogue">
      <div class="container discover-body">
        <div class="discover-search" role="search">
          <label class="sr-only" for="fd-q">Search</label>
          <input class="input discover-search-input" id="fd-q" type="search" value="${esc(s.q)}" placeholder="Search every story - title, actor, author, genre, country…" autocomplete="off">
        </div>
        <div class="filter-bar" role="group" aria-label="Filters">
          <div class="field">
            <label for="fd-type">Type</label>
            <select class="select" id="fd-type" data-filter="type">
              ${option("all", "Everything", s.type)}
              ${option("show", "Series", s.type)}
              ${option("movie", "Films", s.type)}
              ${option("book", "Books", s.type)}
            </select>
          </div>
          <div class="field">
            <label for="fd-universe">Universe</label>
            <select class="select" id="fd-universe" data-filter="universe">
              ${option("all", "All universes", s.universe)}
              ${UNIVERSE_ORDER.map((key) => option(key, UNIVERSES[key].cardTitle, s.universe)).join("")}
            </select>
          </div>
          <div class="field">
            <label for="fd-country">Country</label>
            <select class="select" id="fd-country" data-filter="country">
              ${option("all", "Any country", s.country)}
              ${COUNTRIES.map((country) => option(country, country, s.country)).join("")}
            </select>
          </div>
          <div class="field">
            <label for="fd-lang">Language</label>
            <select class="select" id="fd-lang" data-filter="lang">
              ${option("all", "Any language", s.lang)}
              ${LANGUAGES.map((l) => option(l, l, s.lang)).join("")}
            </select>
          </div>
          <div class="field">
            <label for="fd-genre">Genre</label>
            <select class="select" id="fd-genre" data-filter="genre">
              ${option("all", "Any genre", s.genre)}
              ${GENRES.map((g) => option(g, g, s.genre)).join("")}
            </select>
          </div>
          <div class="field">
            <label for="fd-mood">Mood</label>
            <select class="select" id="fd-mood" data-filter="mood">
              ${option("all", "Any mood", s.mood)}
              ${MOODS.map((m) => option(m.id, m.label, s.mood)).join("")}
            </select>
          </div>
          <div class="field">
            <label for="fd-episodes">Episodes</label>
            <select class="select" id="fd-episodes" data-filter="episodes">
              ${option("all", "Any length", s.episodes)}
              ${Object.entries(EPISODE_RANGES).map(([key, range]) => option(key, range.label, s.episodes)).join("")}
            </select>
          </div>
          <div class="field">
            <label for="fd-status">Book status</label>
            <select class="select" id="fd-status" data-filter="status">
              ${option("all", "Any status", s.status)}
              ${option("complete", "Book complete", s.status)}
              ${option("ongoing", "Book ongoing", s.status)}
            </select>
          </div>
          <button type="button" class="chip chip--rose ${s.bl ? "is-active" : ""}" data-action="toggle-bl" aria-pressed="${s.bl}">Boys' Love only</button>
          <div class="field field--sort">
            <label for="fd-sort">Sort</label>
            <select class="select" id="fd-sort">
              ${option("curated", "Curated", s.sort)}
              ${option("newest", "Newest", s.sort)}
              ${option("oldest", "Oldest", s.sort)}
              ${option("title", "Title A-Z", s.sort)}
            </select>
          </div>
        </div>
        <div class="active-filters" id="active-filters"></div>
        <div class="results-head">
          <p class="results-count" id="results-count"></p>
          <p class="results-context" id="results-context"></p>
        </div>
        <div class="poster-grid" id="discover-results"></div>
        <div id="discover-live" class="discover-live" hidden></div>
      </div>
    </section>`;
  }

  function emptyDiscoverState() {
    return `<div class="empty-state">
      <div class="empty-moon"></div>
      <h3>No stories match that yet.</h3>
      <p>Try removing a filter, or search a shorter word. The catalogue only contains real entries - nothing is invented to fill the space.</p>
      <button class="btn btn-ghost btn-sm" type="button" data-action="clear-filters">Clear all filters</button>
    </div>`;
  }

  function hasActiveFilters() {
    const s = discoverState;
    return !!(s.q.trim() || s.bl || s.type !== "all" || s.lang !== "all" || s.universe !== "all" ||
      s.country !== "all" || s.genre !== "all" || s.mood !== "all" || s.episodes !== "all" || s.status !== "all");
  }

  function renderDiscoverResults() {
    const grid = document.getElementById("discover-results");
    if (!grid) return;
    const count = document.getElementById("results-count");
    const context = document.getElementById("results-context");
    const active = document.getElementById("active-filters");
    // Nothing typed and no category chosen: leave the area empty.
    if (!hasActiveFilters()) {
      grid.innerHTML = "";
      if (count) count.innerHTML = "";
      if (context) context.textContent = "";
      if (active) active.innerHTML = "";
      scheduleDiscoverLive();
      return;
    }
    const list = filteredTitles(discoverState);
    grid.innerHTML = list.length ? list.map((t) => titleCard(t)).join("") : emptyDiscoverState();

    if (count) count.innerHTML = `<strong>${list.length}</strong> ${list.length === 1 ? "story" : "stories"} found`;

    if (context) {
      const chips = activeFilterChips();
      context.textContent = chips.length ? `Because you chose ${chips.slice(0, 3).map((c) => c.label).join(" · ")}` : "";
    }

    if (active) {
      const chips = activeFilterChips();
      active.innerHTML = chips.length
        ? `${chips.map((c) => `<button type="button" class="chip is-active" data-action="remove-filter" data-key="${c.key}">${esc(c.label)} <span class="chip-x">×</span></button>`).join("")}
           <button type="button" class="clear-all" data-action="clear-filters">Clear all</button>`
        : "";
    }
    scheduleDiscoverLive();
  }

  // Discover searches every section: TMDB shows and films plus live books.
  let discoverLiveTimer = null;
  let discoverLiveSeq = 0;
  function scheduleDiscoverLive() {
    clearTimeout(discoverLiveTimer);
    const box = document.getElementById("discover-live");
    if (!box) return;
    const q = discoverState.q.trim();
    if (q.length < 3) {
      discoverLiveSeq += 1;
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    discoverLiveTimer = setTimeout(loadDiscoverLive, 350);
  }

  async function loadDiscoverLive() {
    const box = document.getElementById("discover-live");
    if (!box) return;
    const q = discoverState.q.trim();
    if (q.length < 3) return;
    const seq = ++discoverLiveSeq;
    box.hidden = false;
    box.innerHTML = `<div class="results-head"><p class="results-count">Searching the live catalogue…</p></div>`;
    const get = (url) => fetch(url, { signal: AbortSignal.timeout(25000) }).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
    const [showsRes, booksRes] = await Promise.allSettled([
      get(`${LIVE_API}/api/search?section=all&q=${encodeURIComponent(q)}&page=1`),
      get(`${LIVE_API}/api/search?section=books&category=&q=${encodeURIComponent(q)}`)
    ]);
    if (seq !== discoverLiveSeq || document.getElementById("discover-live") !== box) return;
    const shows = showsRes.status === "fulfilled" ? (showsRes.value.results || []).slice(0, 12) : [];
    const books = booksRes.status === "fulfilled" ? (booksRes.value.results || []).slice(0, 12) : [];
    if (!shows.length && !books.length) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.innerHTML = `
      ${shows.length ? `<div class="results-head"><p class="results-count"><strong>${shows.length}</strong> shows &amp; films from the live catalogue</p></div>
        <div class="poster-grid">${shows.map(tmdbPosterCardHTML).join("")}</div>` : ""}
      ${books.length ? `<div class="results-head" style="margin-top:26px"><p class="results-count"><strong>${books.length}</strong> books from the live catalogue</p><a class="section-link" href="#/live?section=books&q=${enc(q)}">Open live books →</a></div>
        <div class="book-grid">${books.map(malBookCard).join("")}</div>` : ""}`;
  }

  function syncDiscoverControls() {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    set("fd-q", discoverState.q);
    set("fd-type", discoverState.type);
    set("fd-universe", discoverState.universe);
    set("fd-country", discoverState.country);
    set("fd-lang", discoverState.lang);
    set("fd-genre", discoverState.genre);
    set("fd-mood", discoverState.mood);
    set("fd-episodes", discoverState.episodes);
    set("fd-status", discoverState.status);
    set("fd-sort", discoverState.sort);
    const bl = $('[data-action="toggle-bl"]');
    if (bl) {
      bl.classList.toggle("is-active", discoverState.bl);
      bl.setAttribute("aria-pressed", String(discoverState.bl));
    }
  }

  /* -------------------------------------------------------
     Universe page
     ------------------------------------------------------- */
  function pageUniverse(key) {
    const u = UNIVERSES[key];
    if (!u) return pageNotFound();
    const items = TITLES.filter(u.match);
    const genres = [...new Set(items.flatMap((t) => t.genres))].sort((a, b) => a.localeCompare(b));
    const relatedCollections = COLLECTIONS.filter((c) => c.scope === key);
    let extra = "";

    if (key === "bl") {
      const countries = ["Thailand", "South Korea", "Japan", "Taiwan", "China"];
      extra = `<section class="section" aria-labelledby="bl-countries">
        
          <div class="genre-grid">
            ${countries.map((country) => {
              const n = items.filter((t) => t.type !== "book" && t.country === country).length;
            }).join("")}
          </div>
        </div>
      </section>
      ${pairingSection(PAIRINGS.filter((p) => p.entries.some((e) => byId.get(e.titleId)?.bl)), { id: "bl-pairings", eyebrow: "The chemistry department", title: "Couples you will never forget.", compact: true })}`;
    } else if (key === "cdrama") {
      extra = "";
    }

    return `<header class="page-head page-head--universe" style="--uni-accent:${u.accent}">
      <div class="container">
        <p class="eyebrow">${esc(u.eyebrow)}</p>
        <h1>${esc(u.pageTitle)}</h1>
        <p class="lede">${esc(u.pageDesc)}</p>
      </div>
    </header>
    ${extra}
    <section class="section section--line" aria-label="${esc(u.cardTitle)} catalogue" data-universe-live data-universe-key="${key}">
      <div class="container">
        <div class="results-head">
          <p class="results-count" data-universe-count><strong>${items.length}</strong> stories in this universe</p>
          <div class="results-actions">
            <button class="text-btn" type="button" data-universe-refresh>Refresh the shelf</button>
          </div>
        </div>
        <p class="fine" data-universe-status>Loading the newest ${esc(u.cardTitle)} stories…</p>
        <div class="genre-grid" data-universe-genres hidden></div>
        <div class="universe-filter" data-universe-filtered hidden></div>
        <div class="universe-genres" data-universe-sections></div>
      </div>
    </section>
    ${relatedCollections.length ? `<section class="section section--line" aria-labelledby="universe-collections">
      <div class="container">
        <div class="section-head">
          <div class="section-head-copy"><p class="eyebrow">Editorial collections</p><h2 class="section-title" id="universe-collections">Shelves inside the universe.</h2></div>
          <a class="section-link" href="#/collections?scope=${key}">All collections →</a>
        </div>
        <div class="collection-grid">${relatedCollections.slice(0, 6).map(collectionCard).join("")}</div>
      </div>
    </section>` : ""}`;
  }

  /* -------------------------------------------------------
     Availability
     ------------------------------------------------------- */
  function availabilityFor(item) {
    const entries = (item.availability || []).map((a) => ({ ...a, url: a.url || serviceUrl(a.service, item.title) }));
    if (item.type === "book") {
      entries.push({ service: "Open Library", kind: "find", source: "official", note: "Editions and library copies", url: serviceUrl("Open Library", item.title) });
      entries.push({ service: "Goodreads", kind: "find", source: "community", note: "Editions and reader reviews", url: serviceUrl("Goodreads", item.title) });
    } else {
      entries.push({ service: "JustWatch", kind: "check", source: "official", note: "Live streaming availability by region", url: serviceUrl("JustWatch", item.title) });
    }
    return entries;
  }

  function serviceRow(s) {
    const inner = `<span class="service-glyph">${esc(s.service.charAt(0).toUpperCase())}</span>
      <span class="service-info"><strong>${esc(s.service)}</strong><small>${KIND_LABEL[s.kind] || "Find it"}${s.note ? ` · ${esc(s.note)}` : ""}</small></span>
      <span class="service-badge">${s.source === "official" ? "Official" : "Community"}</span>
      ${s.url ? '<span class="service-arrow">↗</span>' : ""}`;
    return s.url
      ? `<a class="service-row" href="${s.url}" target="_blank" rel="noopener noreferrer">${inner}</a>`
      : `<div class="service-row">${inner}</div>`;
  }

  function availabilityPanel(item) {
    const listed = item.availability || [];
    const summary = listed.length
      ? `Listed on ${listed.map((a) => a.service).join(", ")}. Availability varies by region.`
      : "No specific platform is listed for this title in the demo catalogue. Use the live check below.";
    return `<section class="panel" aria-labelledby="where-h">
      <div class="panel-head">
        <h2 class="panel-title" id="where-h">Where to find it</h2>
        <span class="badge badge--soft">Region varies</span>
      </div>
      <p class="panel-sub">${esc(summary)}</p>
      <div class="availability-list">
        ${availabilityFor(item).map(serviceRow).join("")}
      </div>
      <div class="availability-foot">
        <p class="fine">Platform notes are community-compiled for this demo. They are not licensed real-time availability data. Always confirm on the service.</p>
      </div>
    </section>`;
  }

  function bookPanel(item) {
    if (item.type !== "book") return "";
    const b = item.book || {};
    const complete = b.status === "Complete";
    return `<section class="panel" aria-labelledby="book-h">
      <div class="panel-head">
        <h2 class="panel-title" id="book-h">About this book</h2>
        <span class="badge">${esc(b.format || "Book")}</span>
      </div>
      <div class="book-status-head">
        ${b.status ? `<span class="status-pill ${complete ? "is-complete" : "is-ongoing"}">${esc(b.status)}</span>` : `<span class="status-pill is-neutral">Status not listed</span>`}
        ${b.chapters ? `<span class="fine">${b.chapters} chapters</span>` : ""}
        ${b.relationship ? `<span class="badge badge--soft">${esc(b.relationship)}</span>` : ""}
      </div>
      <dl class="fact-list">
        ${item.author ? `<div><dt>Author</dt><dd>${esc(item.author)}</dd></div>` : ""}
        ${item.country ? `<div><dt>Country</dt><dd>${esc(item.country)}</dd></div>` : ""}
        ${item.language ? `<div><dt>Original language</dt><dd>${esc(item.language)}</dd></div>` : ""}
        ${b.format ? `<div><dt>Original format</dt><dd>${esc(b.format)}</dd></div>` : ""}
      </dl>
      ${b.note ? `<p class="book-status-note">${esc(b.note)}</p>` : ""}
      ${(BOOK_EDITIONS[item.id] || []).length ? `<div class="edition-list">
        <p class="edition-heading">Editions</p>
        ${(BOOK_EDITIONS[item.id] || []).map((ed) => `<div class="edition-row">
          <span class="edition-format">${esc([ed.language, ed.format].filter(Boolean).join(" · "))}</span>
          <span class="edition-pub">${esc([ed.publisher, ed.access].filter(Boolean).join(" · "))}</span>
          ${ed.url ? `<a class="section-link" href="${esc(ed.url)}" target="_blank" rel="noopener noreferrer">Check edition →</a>` : ""}
        </div>`).join("")}
      </div>` : ""}
      <p class="fine">For serialized works, completion can change. Check the source before starting. Editions and translations may differ.</p>
    </section>`;
  }

  /* -------------------------------------------------------
     Detail page
     ------------------------------------------------------- */
  function metaBadges(item) {
    const bits = [];
    if (item.year) bits.push(String(item.year));
    if (item.country) bits.push(item.country);
    if (item.type === "show") {
      if (item.episodes) bits.push(`${item.episodes} episodes`);
      if (item.network) bits.push(item.network);
    }
    if (item.type === "movie" && item.minutes) bits.push(`${item.minutes} min`);
    if (item.type === "book") {
      if (item.author) bits.push(`by ${item.author}`);
      if (item.book?.chapters) bits.push(`${item.book.chapters} chapters`);
    }
    return bits.filter(Boolean).map((b) => `<span class="badge">${esc(b)}</span>`).join("")
      + item.genres.map((g) => `<span class="badge">${esc(g)}</span>`).join("");
  }

  function statusButtons(item, entry) {
    return STATUSES.map((s) => `<button type="button" class="${entry?.status === s.id ? "is-active" : ""}" data-action="set-status" data-id="${item.id}" data-status="${s.id}">${esc(shelfStatusLabel(s.id, item))}</button>`).join("");
  }

  function starButtons(item, rating) {
    return Array.from({ length: 5 }, (_, i) => {
      const n = i + 1;
      return `<button type="button" class="star-btn ${n <= rating ? "is-on" : ""}" data-action="rate" data-id="${item.id}" data-value="${n}" aria-label="Rate ${n} out of 5">★</button>`;
    }).join("");
  }

  function progressPanel(item, entry) {
    const total = progressTotal(item);
    if (!total) {
      return `<p class="fine" style="margin-top:12px">Progress tracking is not available for this title - its total length is not listed. Use the shelf status to mark it watched, read or dropped.</p>`;
    }
    if (!entry) {
      return `<p class="fine" style="margin-top:12px">Add it to your shelf to track ${item.type === "book" ? "chapters" : "episodes"}.</p>`;
    }
    const done = entry.progress || 0;
    return `<div class="progress-block">
      <div class="progress-label">
        <span id="progress-label-${item.id}">${progressUnit(item)} ${done} of ${total}</span>
        <span>${pct(done, total)}%</span>
      </div>
      <div class="progress-track"><div class="progress-fill" id="progress-fill-${item.id}" style="width:${pct(done, total)}%"></div></div>
      <input class="range" type="range" min="0" max="${total}" step="1" value="${done}" data-progress data-id="${item.id}" aria-label="Progress for ${esc(item.title)}">
    </div>`;
  }

  function shelfPanel(item, entry) {
    return `<section class="panel" aria-labelledby="shelf-h">
      <div class="panel-head">
        <h2 class="panel-title" id="shelf-h">Your shelf</h2>
        ${entry ? `<button type="button" class="btn btn-quiet btn-sm" data-action="remove-entry" data-id="${item.id}">Remove</button>` : ""}
      </div>
      <p class="shelf-empty">${entry ? "Saved." : "Save this story to track it, rate it and keep a private note."}</p>
      <div class="segmented" role="group" aria-label="Shelf status">
        ${statusButtons(item, entry)}
      </div>
      ${progressPanel(item, entry)}
      ${item.type === "show" && item.episodes ? `<details class="episode-details">
        <summary class="text-btn">Episode tracker</summary>
        <div class="episode-grid">
          ${Array.from({ length: item.episodes }, (_, i) => {
            const n = i + 1;
            return `<label class="episode-chip ${n <= (entry?.progress || 0) ? "is-watched" : ""}"><input type="checkbox" data-episode data-id="${item.id}" value="${n}" ${n <= (entry?.progress || 0) ? "checked" : ""}> Ep ${String(n).padStart(2, "0")}</label>`;
          }).join("")}
        </div>
      </details>` : ""}
      <div class="rating-row">
        <span class="rating-label">Your rating</span>
        <div class="stars">${starButtons(item, entry?.rating || 0)}</div>
        <span class="rating-value">${entry?.rating ? `${entry.rating}/5` : "Not rated"}</span>
      </div>
      <div class="field">
        <label for="note-${item.id}">Private note</label>
        <textarea class="textarea" id="note-${item.id}" maxlength="500" placeholder="A line for yourself…">${esc(entry?.note || "")}</textarea>
      </div>
      <div class="note-actions">
        <span class="fine">Saved only in this browser.</span>
        <button type="button" class="btn btn-ghost btn-sm" data-action="save-note" data-id="${item.id}">Save note</button>
      </div>
      ${entry?.note ? `<p class="saved-note">“${esc(entry.note)}”</p>` : ""}
    </section>`;
  }

  function glancePanel(item) {
    const facts = [];
    facts.push(["Type", typeLabel(item)]);
    facts.push(["Country", item.country]);
    facts.push(["Language", item.language]);
    if (item.year) facts.push(["Year", item.year]);
    if (item.author) facts.push(["Author", item.author]);
    if (item.type === "show" && item.episodes) facts.push(["Episodes", item.episodes]);
    if (item.type === "show" && item.network) facts.push(["Network", item.network]);
    if (item.type === "movie" && item.minutes) facts.push(["Runtime", `${item.minutes} min`]);
    if (item.book?.format) facts.push(["Format", item.book.format]);
    if (item.book?.chapters) facts.push(["Chapters", item.book.chapters]);
    if (item.book?.status) facts.push(["Book status", item.book.status]);
    facts.push(["Genres", item.genres.join(" · ")]);
    return `<section class="panel" aria-labelledby="glance-h">
      <div class="panel-head"><h2 class="panel-title" id="glance-h">At a glance</h2></div>
      <dl class="fact-list">
        ${facts.map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join("")}
      </dl>
    </section>`;
  }

  function castPanel(item) {
    if (!item.cast || !item.cast.length) return "";
    return `<section class="panel" aria-labelledby="cast-h">
      <div class="panel-head">
        <h2 class="panel-title" id="cast-h">Cast &amp; characters</h2>
        <span class="badge badge--soft">On-screen</span>
      </div>
      <p class="panel-sub">Actor and character names are kept separate. Nothing here implies a real-life relationship.</p>
      <div class="cast-list">
        ${item.cast.map((c) => `<a class="cast-chip" href="#/actor/${enc(c.actor)}">
          <span class="cast-avatar" style="${avatarVars(c.actor)}" aria-hidden="true">${esc(initials(c.actor))}</span>
          <span><strong>${esc(c.actor)}</strong><small>as ${esc(c.role)}</small></span>
        </a>`).join("")}
      </div>
    </section>`;
  }

  function adaptedBooksFor(showId) {
    return TITLES.filter((t) => t.type === "book" && (t.book?.adaptationIds || []).includes(showId));
  }

  function sourceBookPanel(item) {
    if (item.type === "book") return "";
    const books = adaptedBooksFor(item.id);
    if (!books.length) {
      return `<section class="panel" aria-labelledby="source-book-h">
        <div class="panel-head"><h2 class="panel-title" id="source-book-h">The Story Behind the Screen</h2></div>
        <p class="panel-sub">No verified source novel is listed for this drama yet. It may be an original screenplay, or the relationship may not be documented in this catalogue.</p>
      </section>`;
    }
    return `<section class="panel" aria-labelledby="source-book-h">
      <div class="panel-head"><h2 class="panel-title" id="source-book-h">The Story Behind the Screen</h2><span class="badge badge--soft">Book relationship</span></div>
      <p class="panel-sub">A verified source work in this catalogue. Adaptations can change plot and relationships.</p>
      <div class="source-book-list">
        ${books.map((b) => `<a class="source-book" href="#/title/${b.id}">
          <div class="source-book-cover">${coverHTML(b, { small: true })}</div>
          <div class="source-book-info">
            <p class="title-card-kicker">${esc(b.book?.relationship || "Related book")}</p>
            <h3>${esc(b.title)}</h3>
            <p>${esc(b.author || "Author not listed")} · ${esc(b.book?.format || "Book")}</p>
            <span class="text-btn">Open the book →</span>
          </div>
        </a>`).join("")}
      </div>
    </section>`;
  }

  function adaptationPanel(item) {
    if (item.type !== "book") return "";
    const ids = item.book?.adaptationIds || [];
    if (!ids.length) return "";
    const shows = ids.map((id) => byId.get(id)).filter(Boolean);
    if (!shows.length) return "";
    return `<section class="panel" aria-labelledby="adaptation-h">
      <div class="panel-head"><h2 class="panel-title" id="adaptation-h">A story brought to the screen</h2><span class="badge badge--soft">${esc(item.book?.relationship || "Adaptation")}</span></div>
      <p class="panel-sub">Adaptations are separate works and may change characters, relationships and plot.</p>
      <div class="adaptation-list">
        ${shows.map((s) => `<a class="adaptation-row" href="#/title/${s.id}">
          <div class="adaptation-cover">${coverHTML(s, { xs: true })}</div>
          <div class="adaptation-info"><strong>${esc(s.title)}</strong><small>${esc([s.country, s.year].filter(Boolean).join(" · "))}${s.episodes ? ` · ${s.episodes} episodes` : ""}</small></div>
          <span aria-hidden="true">→</span>
        </a>`).join("")}
      </div>
    </section>`;
  }

  function collectionMenuHTML(id) {
    return `<div class="collection-add">
      <button type="button" class="btn btn-solid collection-add-btn" data-action="toggle-collection-menu" data-id="${esc(id)}" aria-expanded="false">Add to collection</button>
      <div class="collection-menu" data-collection-menu="${esc(id)}" hidden>
        ${(prefs.customCollections || []).map((c) => `<button type="button" class="collection-option" data-action="add-to-collection" data-id="${esc(id)}" data-collection="${c.id}">${esc(c.name)}</button>`).join("")}
        <a class="collection-option collection-option--new" href="#/collections?new=1&add=${encodeURIComponent(id)}">+ Create new collection</a>
      </div>
    </div>`;
  }

  function collectionEntries(coll) {
    return ((coll && coll.titleIds) || []).map((tid) => {
      if (typeof tid !== "string") return null;
      const t = byId.get(tid);
      if (t) return { kind: "local", t };
      const s = (prefs.liveSaved || {})[tid];
      return s ? { kind: "live", s } : null;
    }).filter(Boolean);
  }

  function collectionEntryCard(entry) {
    if (entry.kind === "local") return titleCard(entry.t);
    const s = entry.s;
    return `<a class="book-card book-card--live" href="#/book/${esc(s.key)}">
      <span class="book-card-cover"><span class="cover cover--photo" style="${malCoverStyle(s)}"><img class="cover-img" src="${esc(s.image || DEFAULT_IMAGE)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'"></span></span>
      <span class="book-card-body">
        <span class="book-card-kicker">Book${s.year ? ` · ${esc(s.year)}` : ""}</span>
        <span class="book-card-title">${esc(s.title)}</span>
      </span>
    </a>`;
  }

  function renderCollectionSearch(input) {
    const box = document.querySelector("[data-collection-search-results]");
    if (!box) return;
    const q = input.value.trim();
    if (q.length < 2) {
      box.innerHTML = "";
      return;
    }
    const list = TITLES.filter((t) => matchesQuery(t, q)).slice(0, 8);
    box.innerHTML = list.length
      ? `<div class="collection-results">${list.map((t) => `<div class="collection-result">
          <a class="collection-result-title" href="#/title/${t.id}">
            <span class="collection-result-cover">${miniArt(t)}</span>
            <span>${esc(t.title)}<small>${esc(typeLabel(t))}${t.year ? ` · ${t.year}` : ""}</small></span>
          </a>
          <button class="collection-result-add" type="button" data-action="add-to-collection" data-id="${t.id}" data-collection="${input.dataset.collection}" aria-label="Add ${esc(t.title)}">+</button>
        </div>`).join("")}</div>`
      : `<p class="fine" style="margin: 8px 0 16px">No stories match “${esc(q)}”.</p>`;
  }

  function pageTitlePage(id) {
    const item = byId.get(id);
    if (!item) return pageNotFound("We could not find that story in the catalogue.");
    const theme = coverTheme(item);
    const entry = library[id];
    const similar = similarTo(item);
    return `<div class="detail-page">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="#/">Home</a><span>/</span>
          <a href="#/discover">Discover</a><span>/</span>
          <span aria-current="page">${esc(item.title)}</span>
        </nav>

        <header class="detail-hero" style="--detail-accent:${theme.pal[2]}">
          ${(IMAGES[item.id]?.backdrop || IMAGES[item.id]?.poster) ? `<img class="detail-backdrop" src="${esc(IMAGES[item.id]?.backdrop || IMAGES[item.id]?.poster)}" alt="" aria-hidden="true">` : ""}
          <div class="detail-cover">${coverHTML(item, { large: true })}</div>
          <div class="detail-info">
            <div class="detail-kicker">
              <span class="badge">${typeLabel(item)}</span>
              ${item.language ? `<span class="badge">${esc(item.language)}</span>` : ""}
              ${item.bl ? '<span class="badge badge--bl">Boys\' Love</span>' : ""}
              ${item.book?.status ? `<span class="badge ${item.book.status === "Complete" ? "badge--done" : "badge--ongoing"}">${esc(item.book.status)}</span>` : ""}
            </div>
            <h1 class="detail-title">${esc(item.title)}</h1>
            ${item.originalTitle ? `<p class="detail-original">${esc(item.originalTitle)}</p>` : ""}
            <div class="detail-meta">${metaBadges(item)}</div>
            <p class="detail-synopsis ${(item.synopsis || "").length > 220 ? "is-clamped" : ""}" id="synopsis-${item.id}">${esc(item.synopsis)}</p>
            ${(item.synopsis || "").length > 220 ? `<button type="button" class="text-btn" data-action="expand-synopsis" data-id="${item.id}" aria-expanded="false" aria-controls="synopsis-${item.id}">Read full synopsis</button>` : ""}
            <div class="detail-actions">
              <button type="button" class="btn btn-solid" data-action="set-status" data-id="${item.id}" data-status="watching">${entry?.status === "watching" ? esc(shelfStatusLabel("watching", item)) : item.type === "book" ? "Start reading" : "Start watching"}</button>
              <button type="button" class="btn btn-ghost" data-action="set-status" data-id="${item.id}" data-status="plan">${item.type === "book" ? "Plan to read" : "Plan to watch"}</button>
              <button type="button" class="fav-btn ${entry?.favourite ? "is-active" : ""}" data-action="toggle-fav" data-id="${item.id}" aria-pressed="${!!entry?.favourite}">♥ Favourite</button>
            </div>
            ${collectionMenuHTML(item.id)}
          </div>
        </header>

        <div class="detail-layout">
          <div class="detail-col">
            ${availabilityPanel(item)}
            ${tmdbInfoPanelHTML(item)}
            ${sourceBookPanel(item)}
            ${adaptationPanel(item)}
            ${castPanel(item)}
            ${pairingsForTitle(item.id).length ? `<section class="panel" aria-labelledby="pairing-h">
              <div class="panel-head"><h2 class="panel-title" id="pairing-h">On-screen pairing</h2></div>
              <div class="pairing-rail">${pairingsForTitle(item.id).map(pairingCard).join("")}</div>
            </section>` : ""}
          </div>
          <div class="detail-col detail-col--side">
            ${bookPanel(item)}
            ${shelfPanel(item, entry)}
            ${glancePanel(item)}
          </div>
        </div>

        ${similar.length ? `<section class="detail-related" aria-labelledby="similar-h">
          <div class="section-head">
            <div class="section-head-copy">
              <p class="eyebrow">More like this</p>
              <h2 class="section-title" id="similar-h">If this one stays with you.</h2>
              <p class="section-sub">Matched on shared genre, language and mood - the reason is written under each card.</p>
            </div>
          </div>
          <div class="poster-grid">
            ${similar.map((x) => titleCard(x.t, { reason: x.reason })).join("")}
          </div>
        </section>` : ""}
      </div>
    </div>`;
  }

  /* -------------------------------------------------------
     Collections
     ------------------------------------------------------- */
  function userCollectionTile(c) {
    return `<a class="genre-tile" href="#/collection/${c.id}" style="${genreStyle(c.name)}">
      ${genreGlyph(c.name)}
      <span class="genre-tile-name">${esc(c.name)}</span>
      <span class="genre-tile-desc">${esc(c.description || "No description yet.")}</span>
      <span class="genre-tile-count">${c.titleIds.length} ${c.titleIds.length === 1 ? "story" : "stories"}</span>
    </a>`;
  }

  function collectionFormHTML(addId) {
    return `<form class="panel collection-form" data-collection-form data-add-id="${esc(addId || "")}" style="margin-bottom:22px">
      <div class="panel-head"><h2 class="panel-title">New collection</h2></div>
      <p class="panel-sub">${addId ? "The story you picked is added as soon as you create it." : "Give it a name and a short description."}</p>
      <div class="field" style="margin-bottom:12px"><label for="collection-name">Name</label><input class="input" id="collection-name" maxlength="60" required placeholder="Late-night comfort shows"></div>
      <div class="field" style="margin-bottom:14px"><label for="collection-desc">Description</label><textarea class="textarea" id="collection-desc" maxlength="240" placeholder="What belongs here?"></textarea></div>
      <div class="hero-actions">
        <button class="btn btn-solid btn-sm" type="submit">Create collection</button>
        <a class="btn btn-ghost btn-sm" href="#/collections">Cancel</a>
      </div>
    </form>`;
  }

  function pageCollections(params) {
    const creating = params.get("new") === "1";
    const addId = params.get("add") || "";
    const list = prefs.customCollections || [];
    return `<header class="page-head">
      <div class="container">
        <p class="eyebrow">Your collections</p>
        <h1>Gather the stories you keep.</h1>
        <p class="lede">Name a collection, describe it, and add any series, film or book to it.</p>
      </div>
    </header>
    <section class="section" style="padding-top:0" aria-label="Your collections">
      <div class="container">
        ${creating ? collectionFormHTML(addId) : ""}
        <div class="genre-grid">
          <button type="button" class="genre-tile genre-tile--add" data-action="new-collection" style="--genre-a:#2A2B38;--genre-b:#4A3A55;--genre-accent:#C49A78">
            <span class="genre-tile-glyph" aria-hidden="true">+</span>
            <span class="genre-tile-name">New collection</span>
            <span class="genre-tile-count">Name it, describe it, fill it</span>
          </button>
          ${list.map(userCollectionTile).join("")}
        </div>
        
      </div>
    </section>`;
  }

  function pageCollection(id) {
    const custom = (prefs.customCollections || []).find((c) => c.id === id);
    if (custom) {
      const entries = collectionEntries(custom);
      return `<header class="page-head" style="--uni-accent:#C49A78">
        <div class="container">
          <p class="eyebrow">Your collection</p>
          <h1>${esc(custom.name)}</h1>
          <p class="lede">${esc(custom.description || "No description yet.")}</p>
          <div class="hero-actions" style="margin-top:20px">
            <a class="btn btn-ghost btn-sm" href="#/collections">All collections</a>
            <button type="button" class="btn btn-ghost btn-sm" data-action="edit-collection" data-collection="${custom.id}">Rename / describe</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-collection" data-collection="${custom.id}"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg> Delete collection</button>
          </div>
          <div class="collection-edit" data-collection-edit hidden style="margin-top:16px;max-width:520px">
            <div class="field" style="margin-bottom:10px"><label for="edit-collection-name">Name</label><input class="input" id="edit-collection-name" maxlength="60" value="${esc(custom.name)}"></div>
            <div class="field" style="margin-bottom:12px"><label for="edit-collection-desc">Description</label><textarea class="textarea" id="edit-collection-desc" maxlength="240">${esc(custom.description || "")}</textarea></div>
            <button type="button" class="btn btn-solid btn-sm" data-action="save-collection-meta" data-collection="${custom.id}">Save changes</button>
          </div>
        </div>
      </header>
      <section class="section section--line" aria-label="${esc(custom.name)} titles">
        <div class="container">
          <div class="collection-search-row">
            <a class="btn btn-ghost btn-sm" href="#/discover?addTo=${custom.id}">+ Add stories</a>
          </div>
          <div class="results-head"><p class="results-count"><strong>${entries.length}</strong> ${entries.length === 1 ? "story" : "stories"} in this collection</p></div>
          ${entries.length
            ? `<div class="poster-grid">${entries.map(collectionEntryCard).join("")}</div>`
            : `<div class="empty-state"><div class="empty-moon"></div><h3>Nothing here yet.</h3><p>Search above, or open any story and use <strong>Add to collection</strong>.</p></div>`}
        </div>
      </section>`;
    }
    const c = COLLECTIONS.find((x) => x.id === id);
    if (!c) return pageNotFound("That collection does not exist.");
    const items = c.titleIds.map((tid) => byId.get(tid)).filter(Boolean);
    const saved = prefs.savedCollections.includes(c.id);
    return `<header class="page-head" style="--uni-accent:${c.accent}">
      <div class="container">
        <p class="eyebrow">${esc(c.eyebrow)}</p>
        <h1>${esc(c.title)}</h1>
        <p class="lede">${esc(c.description)}</p>
        ${c.note ? `<p class="about-note">${esc(c.note)}</p>` : ""}
        <div class="hero-actions" style="margin-top:20px">
          <button type="button" class="btn btn-ghost btn-sm" data-action="save-collection" data-collection="${c.id}">${saved ? "Saved ✓" : "Save collection"}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="share-collection" data-collection="${c.id}">Share</button>
        </div>
      </div>
    </header>
    <section class="section section--line" aria-label="${esc(c.title)} titles">
      <div class="container">
        <div class="results-head"><p class="results-count"><strong>${items.length}</strong> stories in this collection</p><a class="section-link" href="#/collections">All collections →</a></div>
        <div class="poster-grid">${items.map((t) => titleCard(t)).join("")}</div>
      </div>
    </section>`;
  }

  /* -------------------------------------------------------
     Moods
     ------------------------------------------------------- */
  function pageMoods(params) {
    const selected = (params.get("mood") || "").split(",").filter((m) => MOOD_BY_ID.has(m));
    const items = selected.length ? TITLES.filter((t) => t.moods.some((m) => selected.includes(m))) : [];
    const labels = selected.map((m) => MOOD_BY_ID.get(m).label);
    return `<header class="page-head">
      <div class="container">
        <p class="eyebrow">Mood finder</p>
        <h1>What are you in the mood for?</h1>
        <p class="lede">Choose one or more feelings. Recommendations come from the moods tagged on each story - simple, transparent rules, not an AI model.</p>
      </div>
    </header>
    <section class="section" style="padding-top:0" aria-label="Mood picker">
      <div class="container">
        <div class="mood-grid">
          ${MOODS.map((m) => moodCard(m, { active: selected.includes(m.id) })).join("")}
        </div>
        <div class="mood-results">
          ${selected.length ? `<div class="mood-selected-note">
            <span>Because you chose <strong>${esc(labels.join(" · "))}</strong></span>
            <span class="mood-explain">${items.length} ${items.length === 1 ? "story matches" : "stories match"} - showing any of your selected moods.</span>
            <button type="button" class="chip" data-action="go" data-href="#/moods">Reset</button>
          </div>
          ${items.length ? `<div class="poster-grid">${items.map((t) => titleCard(t, { reason: `Matches ${labels.join(" · ")}` })).join("")}</div>` : `<div class="empty-state"><div class="empty-moon"></div><h3>No stories match that combination.</h3><p>Try one mood at a time - the catalogue is small and honest, so empty is a real answer.</p></div>`}`
          : `<div class="empty-state"><div class="empty-moon"></div><h3>Pick a feeling to begin.</h3><p>Butterflies for romance, Comfort for something gentle, Addictive for one more episode…</p></div>`}
        </div>
      </div>
    </section>`;
  }

  /* -------------------------------------------------------
     Live catalogue search (local Express API from guide.md)
     ------------------------------------------------------- */
  const LIVE_SECTIONS = [["thai", "Thai"], ["chinese", "Chinese"], ["kdrama", "K-Drama"], ["bl", "BL"], ["books", "Graphic Novels"], ["fiction", "Books"]];
  // books.md: MAL handles the categories it supports; the rest stay on AniList or Open Library.
  const BOOK_CATEGORY_OPTIONS = [
    ["", "All books"], ["MANGA", "Manga"], ["MANHWA", "Manhwa"], ["MANHUA", "Manhua"],
    ["LIGHT_NOVEL", "Light novel"], ["DOUJINSHI", "Doujinshi"],
    ["WEBTOON", "Webtoon"], ["GRAPHIC_NOVEL", "Graphic novel"], ["COMIC", "Comic"]
  ];
  const MAL_CATEGORIES = new Set(["MANGA", "MANHWA", "MANHUA", "LIGHT_NOVEL", "DOUJINSHI", "DANMEI_NOVEL"]);
  const OPEN_LIBRARY_CATEGORIES = new Set();
  const MANGABAKA_CATEGORIES = new Set(["MANGA", "MANHWA", "MANHUA", "GRAPHIC_NOVEL", "COMIC"]);
  const bookCategorySource = (category) =>
    OPEN_LIBRARY_CATEGORIES.has(category) ? "openlibrary"
      : MANGABAKA_CATEGORIES.has(category) ? "mangabaka"
        : MAL_CATEGORIES.has(category) ? "mal" : "anilist";
  // books.md: All and the web categories come from AniList, MAL categories from
  // MAL, comics from Open Library. Page numbers for MAL/Open Library, a date
  // cursor for AniList.
  function bookRequest({ category = "", genre = "", q = "", page = 1, cursor = "", refresh = false }) {
    const source = bookCategorySource(category);
    const extra = refresh ? "&refresh=1" : "";
    if (source === "mangabaka") {
      return { source, url: `/api/mangabaka?category=${encodeURIComponent(category)}&q=${encodeURIComponent(q)}&page=${page}${extra}` };
    }
    if (source === "mal") {
      return { source, url: `/api/search?section=books&category=${encodeURIComponent(category)}&genre=${encodeURIComponent(genre)}&q=${encodeURIComponent(q)}&page=${page}${extra}` };
    }
    if (source === "openlibrary") {
      const base = q || (category === "COMIC" ? "comics" : "graphic novel");
      return { source, url: `/api/books?q=${encodeURIComponent(base)}&genre=${encodeURIComponent(genre)}&page=${page}${extra}` };
    }
    return { source, url: `/api/books?category=all&genre=${encodeURIComponent(genre)}&q=${encodeURIComponent(q)}&page=${encodeURIComponent(cursor)}${extra}` };
  }

  // Fetch a books page, falling back to MAL when MangaBaka has nothing.
  async function fetchBookPage(opts) {
    const { source, url } = bookRequest(opts);
    const res = await fetch(`${LIVE_API}${url}`, { signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (source === "mangabaka" && !(data.results || []).length) {
      const fallback = `/api/search?section=books&category=${encodeURIComponent(opts.category || "")}&genre=${encodeURIComponent(opts.genre || "")}&q=${encodeURIComponent(opts.q || "")}&page=${opts.page || 1}`;
      const res2 = await fetch(`${LIVE_API}${fallback}`, { signal: AbortSignal.timeout(60000) });
      if (res2.ok) return { source: "mal", data: await res2.json() };
    }
    return { source, data };
  }
  // Same origin when the Express server serves the app; localhost only for
  // file:// development. Set window.AFTERGLOW_API_BASE to use a separate API host.
  const LIVE_API = window.AFTERGLOW_API_BASE || (location.protocol === "file:" ? "http://localhost:4000" : "");

  /* One details popup for movies, shows and books (books.md section 4). */
  function detailsModalHTML() {
    return `<div class="search-overlay" id="live-modal" role="dialog" aria-modal="true" aria-label="Title details" hidden>
      <div class="search-panel live-modal-panel">
        <div class="modal-head">
          <div><h2 class="modal-title" id="live-modal-title">Title</h2><p class="modal-sub" id="live-modal-sub"></p></div>
          <button class="icon-btn" type="button" data-live-close aria-label="Close">×</button>
        </div>
        <div class="modal-body" id="live-modal-body"></div>
      </div>
    </div>`;
  }

  function closeDetailsModal() {
    const modal = document.getElementById("live-modal");
    if (modal) modal.hidden = true;
    document.body.style.overflow = "";
  }

  async function openDetailsModal(item) {
    const modal = document.getElementById("live-modal");
    const body = document.getElementById("live-modal-body");
    const title = document.getElementById("live-modal-title");
    const sub = document.getElementById("live-modal-sub");
    if (!modal || !body || !item) return;
    title.textContent = item.title || "Untitled";
    sub.textContent = "Loading…";
    body.innerHTML = `<div class="skeleton skeleton-line w-60"></div><div class="skeleton skeleton-line"></div>`;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    try {
      const [type, id] = String(item.key).split(":");
      const res = await fetch(`${LIVE_API}/api/details/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const full = await res.json();
      // Keep the card's values for fields the details request left empty.
      const filled = Object.fromEntries(Object.entries(full).filter(([, v]) => v && (!Array.isArray(v) || v.length)));
      const d = { ...item, ...filled };
      sub.textContent = [d.year, d.firstPublishDate, d.mediaType === "book" ? "Book" : ""].filter(Boolean).join(" · ");
      const people = d.cast ? d.cast.map((c) => c.name) : (d.creators || d.authors || []);
      const facts = [
        d.episodes && `${d.episodes} episodes`,
        d.chapters && `${d.chapters} chapters`,
        d.volumes && `${d.volumes} volumes`
      ].filter(Boolean).join(" · ");
      body.innerHTML = `
        ${d.backdrop ? `<img class="live-modal-backdrop" src="${esc(d.backdrop)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'">` : d.image ? `<img class="live-modal-poster" src="${esc(d.image)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'">` : `<img class="live-modal-poster" src="${DEFAULT_IMAGE}" alt="" loading="lazy">`}
        ${(d.genres || d.subjects || []).length ? `<p class="fine">${esc((d.genres || d.subjects || []).slice(0, 4).join(" · "))}</p>` : ""}
        <p class="live-overview">${esc(d.overview || "No description available.")}</p>
        ${facts ? `<p class="fine">${esc(facts)}</p>` : ""}
        ${people.length ? `<p class="fine">${d.mediaType === "book" ? "Creators" : "Cast"}: ${esc(people.join(", "))}</p>` : ""}
        ${d.trailer ? `<a class="section-link" href="${esc(d.trailer)}" target="_blank" rel="noopener noreferrer">Watch trailer ↗</a>` : ""}`;
    } catch (err) {
      sub.textContent = "";
      body.innerHTML = `<p class="notice">Could not load the details. Check your connection and try again.</p>`;
    }
  }

  /* Full page for a live book - the same layout as the title pages. */
  function pageBookDetail(key) {
    return `<div class="container" style="padding-top:34px;padding-bottom:70px" data-book-page="${esc(key)}">
      <a class="chip" href="#/reading-room">← Books</a>
      <div data-book-page-body>
        <div class="skeleton skeleton-line w-60" style="margin-top:26px"></div>
        <div class="skeleton skeleton-line"></div>
      </div>
      <div data-book-similar></div>
    </div>`;
  }

  async function initBookPage(key) {
    const root = document.querySelector("[data-book-page]");
    if (!root || !key) return;
    const body = root.querySelector("[data-book-page-body]");
    const similar = root.querySelector("[data-book-similar]");
    const [type, id] = String(key).split(":");
    try {
      const res = await fetch(`${LIVE_API}/api/details/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      const people = d.creators || d.authors || [];
      // Keep a small snapshot so collections can hold live books too.
      prefs.liveSaved = prefs.liveSaved || {};
      prefs.liveSaved[d.key] = { key: d.key, title: d.title, image: d.image || "", year: d.year || null, mediaType: "book" };
      save(LS.prefs, prefs);
      const facts = [
        d.year && `Published ${d.year}`,
        d.rating && `★ ${Number(d.rating).toFixed(1)}`,
        d.chapters && `${d.chapters} chapters`,
        d.volumes && `${d.volumes} volumes`
      ].filter(Boolean);
      body.innerHTML = `<header class="detail-hero" style="--detail-accent:#C49A78;margin-top:18px">
        ${d.image ? `<img class="detail-backdrop" src="${esc(d.image)}" alt="" aria-hidden="true" onerror="this.remove()">` : ""}
        <div class="detail-cover">
          <div class="cover cover--photo cover--lg" style="--c1:#211D16;--c2:#443A29;--ca:#B99A60">
            <img class="cover-img" src="${d.image ? esc(d.image) : DEFAULT_IMAGE}" alt="${esc(d.title)}" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'">
          </div>
        </div>
        <div class="detail-info">
          <div class="detail-kicker">
            <span class="badge">Book</span>
            ${(d.genres || []).slice(0, 2).map((g) => `<span class="badge">${esc(g)}</span>`).join("")}
          </div>
          <h1 class="detail-title">${esc(d.title)}</h1>
          ${d.originalTitle ? `<p class="detail-original">${esc(d.originalTitle)}</p>` : ""}
          ${facts.length ? `<div class="detail-meta">${facts.map((f) => `<span class="badge">${esc(f)}</span>`).join("")}</div>` : ""}
          <p class="detail-synopsis">${esc(d.overview || "No description available.")}</p>
          ${people.length ? `<p class="fine">Creators: ${esc(people.join(", "))}</p>` : ""}
          <div class="detail-actions">
            ${collectionMenuHTML(d.key)}
          </div>
        </div>
      </header>`;

      // Similar books from the same provider, matched on the first genre.
      const genre = (d.genres || [])[0] || "";
      const category = /^(mal|mangabaka)-/.test(id) ? "MANGA" : /^OL/.test(id) ? "COMIC" : "";
      if (genre) {
        try {
          const { data } = await fetchBookPage({ category, genre, page: 1 });
          const list = (data.results || []).filter((x) => x.key !== key).slice(0, 10);
          if (list.length) {
            similar.innerHTML = `<section class="section section--line" style="padding-left:0;padding-right:0">
              <div class="section-head"><div class="section-head-copy">
                <p class="eyebrow">More like this</p>
                <h2 class="section-title">Similar books.</h2>
                <p class="section-sub">Matched on ${esc(genre)}.</p>
              </div></div>
              <div class="book-grid">${list.map(malBookCard).join("")}</div>
            </section>`;
          }
        } catch (err) { /* the page itself already loaded */ }
      }
    } catch (err) {
      body.innerHTML = `<div class="empty-state" style="margin-top:26px">
        <div class="empty-moon"></div>
        <h3>That book could not be opened.</h3>
        <p>Check your connection, or go back to the shelf and try another one.</p>
        <a class="btn btn-ghost btn-sm" href="#/reading-room">Back to books</a>
      </div>`;
    }
  }

  function liveClientId() {
    const key = "afterglow.liveClientId";
    try {
      let id = localStorage.getItem(key);
      if (!id) {
        id = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : `client-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem(key, id);
      }
      return id;
    } catch (err) {
      return "local-demo";
    }
  }

  // The genre picker mirrors the hidden native select, so the search logic
  // stays the same while the UI gets a designed panel.
  function syncGenrePicker() {
    const sel = document.getElementById("live-genre");
    const panel = document.querySelector("[data-genre-picker-panel]");
    const label = document.querySelector("[data-genre-picker-label]");
    if (!sel || !panel) return;
    const current = sel.value;
    const options = [...sel.options].map((o) => ({ value: o.value, label: o.textContent }));
    panel.innerHTML = options.map((o) => `<button type="button" class="genre-picker-option ${o.value === current ? "is-active" : ""}" role="option" aria-selected="${o.value === current}" data-genre-value="${esc(o.value)}">${esc(o.label)}</button>`).join("");
    if (label) label.textContent = options.find((o) => o.value === current)?.label || "All genres";
  }

  // Adds a live search result to a collection: local ids directly, TMDB
  // records after merging, live books as a small snapshot.
  function addItemToCollection(collId, item) {
    const coll = (prefs.customCollections || []).find((c) => c.id === collId);
    if (!coll || !item) return false;
    let id = item.key;
    if (item.mediaType === "book") {
      prefs.liveSaved = prefs.liveSaved || {};
      prefs.liveSaved[item.key] = { key: item.key, title: item.title, image: item.image || "", year: item.year || null, mediaType: "book" };
    } else {
      // Stored-library rows only carry the key, so read the TMDB id from it.
      const [keyType, keyId] = String(item.key).split(":");
      if (/^\d+$/.test(keyId || "")) {
        const rec = { ...item, tmdbId: Number(item.tmdbId || keyId), mediaType: item.mediaType || keyType, poster: item.poster || item.image };
        rememberLiveRecords([rec]);
        const t = mergeLiveRecord(rec);
        if (t) id = t.id;
      }
    }
    if (!coll.titleIds.includes(id)) coll.titleIds.push(id);
    save(LS.prefs, prefs);
    toast(`Added to ${coll.name}`);
    return true;
  }

  function pageLiveSearch(params) {
    const requested = params.get("section");
    const initial = LIVE_SECTIONS.some(([id]) => id === requested) ? requested : "thai";
    const initialQuery = params.get("q") || "";
    const addTo = params.get("addTo") || "";
    const addColl = addTo ? (prefs.customCollections || []).find((c) => c.id === addTo) : null;
    return `<div class="page-head">
      <div class="container">
        <p class="eyebrow">LIVE CATALOGUE</p>
        <h1>Beyond the curated shelf.</h1>
        <p class="lede">Search the live catalogue across dramas, films and books.</p>
      </div>
    </div>
    <section class="section" style="padding-top:0">
      <div class="container" id="live-app" data-section="${initial}" data-add-to="${addColl ? esc(addColl.id) : ""}">
        ${addColl ? `<div class="live-addto">
          <span>Adding to <strong>${esc(addColl.name)}</strong> - tap + on any result.</span>
          <a class="section-link" href="#/collection/${addColl.id}">Done →</a>
        </div>` : ""}
        <div class="tabs" role="group" aria-label="Live sections">
          ${LIVE_SECTIONS.map(([id, label]) => `<button class="tab ${id === initial ? "is-active" : ""}" type="button" data-live-section="${id}" aria-pressed="${id === initial}">${label}</button>`).join("")}
        </div>
        <div class="live-search-row">
          <div class="scan-search" style="flex:1 1 380px">
            <input class="input" id="live-q" type="search" placeholder="Search a title..." aria-label="Search the live catalogue" autocomplete="off" value="${esc(initialQuery)}">
            <button class="btn btn-solid btn-sm" type="button" data-live-search>Search</button>
          </div>
          <div class="field" style="flex:0 1 220px">
            <label for="live-genre">Genre</label>
            <div class="genre-picker" data-genre-picker>
              <select class="genre-native" id="live-genre" tabindex="-1" aria-hidden="true"><option value="">All genres</option></select>
              <button type="button" class="genre-picker-btn" data-action="toggle-genre-picker" aria-haspopup="listbox" aria-expanded="false">
                <span data-genre-picker-label>All genres</span>
                <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 9 6 6 6-6"/></svg>
              </button>
              <div class="genre-picker-panel" data-genre-picker-panel role="listbox" aria-label="Genres" hidden></div>
            </div>
          </div>
          <div class="field" id="live-category-field" style="flex:0 1 200px" ${initial === "books" ? "" : "hidden"}>
            <label for="live-category">Category</label>
            <select class="select" id="live-category">${BOOK_CATEGORY_OPTIONS.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select>
          </div>
        </div>
        <p class="fine" id="live-status" role="status" aria-live="polite" style="margin-top:12px"></p>
        <div id="live-results"></div>
        <div class="pager" id="live-pager" hidden>
          <button class="btn btn-ghost btn-sm" type="button" data-live-more>Load more</button>
        </div>
      </div>
    </section>
    ${detailsModalHTML()}`;
  }

  function initLiveSearch() {
    const root = document.getElementById("live-app");
    if (!root) return;
    const state = { section: root.dataset.section || "thai", q: "", genre: "", category: "", page: 1, totalPages: 0, nextPage: null, bookCursor: null, visible: 100, results: [], saved: new Set(), added: new Set(), addTo: root.dataset.addTo || "", loading: false };
    const statusEl = document.getElementById("live-status");
    const resultsEl = document.getElementById("live-results");
    const pager = document.getElementById("live-pager");
    const qInput = document.getElementById("live-q");
    const genreEl = document.getElementById("live-genre");
    const categoryEl = document.getElementById("live-category");
    const categoryField = document.getElementById("live-category-field");
    state.q = qInput.value.trim();
    const clientId = liveClientId();
    const setStatus = (text) => { statusEl.textContent = text || ""; };
    const bookSource = () => bookCategorySource(state.category);

    async function api(path, opts) {
      const options = opts || {};
      const res = await fetch(`${LIVE_API}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          "x-client-id": clientId,
          ...(options.headers || {})
        }
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return res.status === 204 ? null : res.json();
    }

    async function loadSaved() {
      try {
        const list = await api("/api/saved");
        state.saved = new Set(list.map((x) => x.itemKey));
      } catch (err) { /* the search below reports an unreachable API */ }
    }

    async function loadGenres() {
      if (!genreEl) return;
      genreEl.innerHTML = `<option value="">All genres</option>`;
      try {
        let url;
        if (state.section === "fiction") {
          url = `${LIVE_API}/api/hardcover/genres`;
        } else if (state.section !== "books") {
          url = `${LIVE_API}/api/genres?section=${encodeURIComponent(state.section)}`;
        } else {
          url = bookSource() === "anilist" ? `${LIVE_API}/api/books/genres` : `${LIVE_API}/api/genres?section=books`;
        }
        const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.genres || [];
        genreEl.innerHTML += list.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("");
      } catch (err) { /* offline: keep "All genres" */ }
      syncGenrePicker();
    }

    function cardHTML(item, i) {
      const poster = `<img src="${item.image ? esc(item.image) : DEFAULT_IMAGE}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'">`;
      return `<article class="live-card" data-key="${esc(item.key)}">
        ${item.mediaType === "book"
          ? `<a class="live-poster" href="#/book/${esc(item.key)}" aria-label="Open ${esc(item.title)}">${poster}</a>`
          : `<button class="live-poster" type="button" data-live-open="${i}" aria-label="Open ${esc(item.title)}">${poster}</button>`}
        <div class="live-card-body">
          <h3 class="live-card-title">${esc(item.title)}</h3>
          <p class="live-card-meta">${esc(item.year || "")}${item.mediaType ? ` · ${esc(item.mediaType === "book" ? "Book" : item.mediaType === "tv" ? "Series" : "Film")}` : ""}</p>
          <button class="book-save${state.saved.has(item.key) ? " is-saved" : ""}" type="button" data-live-save="${i}" aria-pressed="${state.saved.has(item.key)}">${state.saved.has(item.key) ? "On your list" : "Save"}</button>
          ${state.addTo ? `<button class="live-add${state.added.has(item.key) ? " is-added" : ""}" type="button" data-live-add="${i}" aria-pressed="${state.added.has(item.key)}" aria-label="${state.added.has(item.key) ? "Added to collection" : "Add to collection"}">${state.added.has(item.key) ? "✓" : "+"}</button>` : ""}
        </div>
      </article>`;
    }

    function renderResults() {
      if (!state.results.length) { resultsEl.innerHTML = ""; return; }
      if (state.q) {
        resultsEl.innerHTML = `<div class="live-grid">${state.results.map(cardHTML).join("")}</div>`;
        return;
      }
      // Browsing: group by year, newest year first. Books show 100 at a time.
      const shown = state.section === "books" && !state.q ? state.results.slice(0, state.visible) : state.results;
      const groups = new Map();
      shown.forEach((item, i) => {
        const year = String(item.year || "Year not listed");
        if (!groups.has(year)) groups.set(year, []);
        groups.get(year).push({ item, i });
      });
      resultsEl.innerHTML = [...groups.entries()]
        .sort((a, b) => String(b[0]).localeCompare(String(a[0])))
        .map(([year, rows]) => `<section class="live-year">
          <h2 class="live-year-title">${esc(year)}</h2>
          <div class="live-grid">${rows
            // books.md: keep each year in release-date order as batches arrive
            .sort((a, b) => String(b.item.releaseDate || "").localeCompare(String(a.item.releaseDate || ""), undefined, { numeric: true }))
            .map(({ item, i }) => cardHTML(item, i)).join("")}</div>
        </section>`).join("");
    }

    async function search() {
      if (state.loading) return;
      state.loading = true;
      setStatus("Loading…");
      const append = state.page > 1;
      if (!append) resultsEl.innerHTML = `<div class="live-loading">${Array.from({ length: 6 }, () => '<div class="skeleton" style="aspect-ratio:2/3;border-radius:11px"></div>').join("")}</div>`;
      try {
        const isBooks = state.section === "books";
        const isFiction = state.section === "fiction";
        let source = isBooks ? bookSource() : "library";
        let data;
        if (isFiction) {
          const res = await fetch(`${LIVE_API}/api/hardcover?page=${state.page}&genre=${encodeURIComponent(state.genre)}`, { signal: AbortSignal.timeout(60000) });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          data = await res.json();
          source = "hardcover";
        } else if (isBooks) {
          const result = await fetchBookPage({ category: state.category, genre: state.genre, q: state.q, page: state.page, cursor: state.bookCursor });
          source = result.source;
          data = result.data;
        } else {
          data = await api(`/api/search?section=${encodeURIComponent(state.section)}&q=${encodeURIComponent(state.q)}&genre=${encodeURIComponent(state.genre)}&page=${state.page}`);
        }
        const list = data.results || [];
        // Make every show/film openable as a full title page.
        list.forEach((it) => {
          if (it.mediaType === "book" || it.tmdbId) return;
          const [keyType, keyId] = String(it.key || "").split(":");
          if (!/^\d+$/.test(keyId || "")) return;
          it.tmdbId = Number(keyId);
          it.mediaType = it.mediaType || keyType;
          it.poster = it.poster || it.image;
        });
        indexTmdbRecords(list);
        const all = append ? [...state.results, ...list] : list;
        state.results = [...new Map(all.map((i) => [i.key, i])).values()];
        state.totalPages = data.totalPages || 0;
        state.nextPage = data.nextPage || null;
        if (isBooks && source === "anilist") state.visible = append ? state.visible + 100 : 100;
        renderResults();
        setStatus(state.results.length ? "" : "No results on this page. Try another word or section.");
        if (isBooks && source === "anilist") {
          pager.hidden = !(state.visible < state.results.length) && !state.nextPage;
        } else {
          pager.hidden = state.page >= state.totalPages;
        }
      } catch (err) {
        if (!append) state.results = [];
        resultsEl.innerHTML = "";
        pager.hidden = true;
        setStatus("Couldn't load the live catalogue. Check your connection and try again.");
      } finally {
        state.loading = false;
      }
    }

    async function openDetails(index) {
      const item = state.results[index];
      if (item) openDetailsModal(item);
    }

    let debounceTimer = null;
    const resetPaging = () => { state.page = 1; state.nextPage = null; state.bookCursor = null; state.visible = 100; };
    qInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => { state.q = qInput.value.trim(); resetPaging(); state.results = []; search(); }, 200);
    });
    if (genreEl) {
      genreEl.addEventListener("change", () => {
        state.genre = genreEl.value;
        resetPaging();
        state.results = [];
        syncGenrePicker();
        search();
      });
    }
    if (categoryEl) {
      categoryEl.addEventListener("change", () => {
        state.category = categoryEl.value;
        state.genre = "";
        if (genreEl) genreEl.value = "";
        syncGenrePicker();
        resetPaging();
        state.results = [];
        loadGenres();
        search();
      });
    }
    root.addEventListener("click", async (e) => {
      const genreOption = e.target.closest("[data-genre-value]");
      if (genreOption) {
        genreEl.value = genreOption.dataset.genreValue;
        genreEl.dispatchEvent(new Event("change", { bubbles: true }));
        const panel = $("[data-genre-picker-panel]");
        if (panel) panel.hidden = true;
        $('[data-action="toggle-genre-picker"]')?.setAttribute("aria-expanded", "false");
        return;
      }
      if (e.target.closest('[data-action="toggle-genre-picker"]')) {
        const panel = $("[data-genre-picker-panel]");
        if (panel) panel.hidden = !panel.hidden;
        e.target.closest("[data-action]")?.setAttribute("aria-expanded", String(panel ? !panel.hidden : false));
        return;
      }
      if (!e.target.closest("[data-genre-picker]")) {
        const panel = $("[data-genre-picker-panel]");
        if (panel && !panel.hidden) {
          panel.hidden = true;
          $('[data-action="toggle-genre-picker"]')?.setAttribute("aria-expanded", "false");
        }
      }
      const sec = e.target.closest("[data-live-section]");
      if (sec) {
        state.section = sec.dataset.liveSection;
        resetPaging();
        state.q = "";
        state.genre = "";
        state.category = "";
        state.results = [];
        qInput.value = "";
        if (genreEl) genreEl.value = "";
        syncGenrePicker();
        if (categoryEl) categoryEl.value = "";
        if (categoryField) categoryField.hidden = state.section !== "books";
        root.querySelectorAll("[data-live-section]").forEach((b) => {
          b.classList.toggle("is-active", b === sec);
          b.setAttribute("aria-pressed", String(b === sec));
        });
        loadGenres();
        search();
        return;
      }
      if (e.target.closest("[data-live-search]")) { state.q = qInput.value.trim(); resetPaging(); state.results = []; search(); return; }
      if (e.target.closest("[data-live-more]")) {
        if (state.section === "books" && bookSource() === "anilist") {
          if (!state.q && state.visible < state.results.length) {
            state.visible += 100;
            renderResults();
            pager.hidden = !(state.visible < state.results.length) && !state.nextPage;
            return;
          }
          if (!state.nextPage) return;
          state.bookCursor = state.nextPage;
        }
        state.page += 1;
        search();
        return;
      }
      const open = e.target.closest("[data-live-open]");
      if (open) {
        const item = state.results[Number(open.dataset.liveOpen)];
        // Shows and films open the full title page, like the K-drama section.
        if (item) openTmdbRecord(item.key);
        return;
      }
      const addBtn = e.target.closest("[data-live-add]");
      if (addBtn) {
        const item = state.results[Number(addBtn.dataset.liveAdd)];
        if (item && addItemToCollection(state.addTo, item)) {
          state.added.add(item.key);
          renderResults();
        }
        return;
      }
      const saveBtn = e.target.closest("[data-live-save]");
      if (saveBtn) {
        const item = state.results[Number(saveBtn.dataset.liveSave)];
        if (!item) return;
        try {
          if (state.saved.has(item.key)) {
            await api(`/api/saved/${encodeURIComponent(item.key)}`, { method: "DELETE" });
            state.saved.delete(item.key);
          } else {
            await api("/api/saved", { method: "POST", body: JSON.stringify({ itemKey: item.key, title: item.title, image: item.image, section: state.section }) });
            state.saved.add(item.key);
          }
          renderResults();
        } catch (err) { setStatus("Could not reach the local API to save that title."); }
        return;
      }
    });

    const modalEl = document.getElementById("live-modal");
    if (modalEl) {
      modalEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-live-close]") || e.target === modalEl) {
          modalEl.hidden = true;
          document.body.style.overflow = "";
        }
      });
    }
    loadSaved().then(() => { loadGenres(); search(); });
  }

  /* -------------------------------------------------------
     Self-updating TMDB catalogue, live search and show info
     ------------------------------------------------------- */
  const TMDB_LIVE_KEY = "afterglow.tmdbCatalogue.v1";
  const TMDB_SYNC_TTL = 6 * 60 * 60 * 1000;

  let tmdbLiveRecords = [];
  let tmdbSyncAt = 0;
  let tmdbSyncLoading = false;
  const tmdbRecordIndex = new Map();
  const tmdbDetailsCache = new Map();
  const tmdbDetailsInflight = new Map();

  let searchRemoteItems = new Map();
  let searchRemoteSeq = 0;
  let searchRemoteTimer = null;
  let searchAbort = null;
  let searchRemotePending = false;
  const searchRemoteCache = new Map();

  function mapTmdbRecord(rec) {
    const country = (rec.countries || []).map((c) => COUNTRY_NAMES[c] || c).find(Boolean) || "";
    return {
      id: `tmdb-${rec.mediaType}-${rec.tmdbId}`,
      type: rec.mediaType === "tv" ? "show" : "movie",
      title: rec.title,
      originalTitle: rec.originalTitle || "",
      country,
      language: LANGUAGE_NAMES[rec.language] || rec.language || "",
      year: rec.year || undefined,
      firstAirDate: rec.firstAirDate || undefined,
      lastAirDate: rec.lastAirDate || undefined,
      episodes: rec.episodes || undefined,
      genres: Array.isArray(rec.genres) ? rec.genres : [],
      bl: (rec.sections || []).includes("bl"),
      moods: [],
      synopsis: rec.overview || "",
      cast: rec.cast || [],
      availability: [],
      live: true,
      tmdbId: rec.tmdbId,
      tmdbType: rec.mediaType,
      tmdbPopularity: rec.popularity || 0,
      tmdbRating: rec.voteAverage || 0,
      tmdbVotes: rec.voteCount || 0,
      sections: rec.sections || []
    };
  }

  function findByTmdbId(tmdbId) {
    if (tmdbId == null) return null;
    const target = String(tmdbId);
    for (const t of TITLES) {
      if (t.tmdbId != null && String(t.tmdbId) === target) return t;
    }
    for (const [id, img] of Object.entries(IMAGES)) {
      if (img && img.tmdbId != null && String(img.tmdbId) === target && byId.has(id)) return byId.get(id);
    }
    return null;
  }

  function mergeLiveRecord(rec) {
    if (!rec || !rec.tmdbId) return null;
    const existing = findByTmdbId(rec.tmdbId);
    if (existing) {
      if ((rec.poster || rec.backdrop) && !IMAGES[existing.id]) {
        IMAGES[existing.id] = { poster: rec.poster, backdrop: rec.backdrop, source: "tmdb", tmdbId: rec.tmdbId };
      }
      return existing;
    }
    const t = mapTmdbRecord(rec);
    const near = TITLES.find((x) => x.type === t.type && norm(x.title) === norm(t.title) && String(x.year || "") === String(t.year || ""));
    if (near) return near;
    TITLES.push(t);
    byId.set(t.id, t);
    if (rec.poster || rec.backdrop) {
      IMAGES[t.id] = { poster: rec.poster, backdrop: rec.backdrop, source: "tmdb", tmdbId: rec.tmdbId };
    }
    return t;
  }

  function rememberLiveRecords(records) {
    if (!records || !records.length) return;
    const seen = new Set(tmdbLiveRecords.map((r) => `${r.mediaType}:${r.tmdbId}`));
    let changed = false;
    records.forEach((r) => {
      if (!r || !r.tmdbId) return;
      const key = `${r.mediaType}:${r.tmdbId}`;
      if (seen.has(key)) return;
      seen.add(key);
      tmdbLiveRecords.push({
        tmdbId: r.tmdbId,
        mediaType: r.mediaType,
        title: r.title,
        originalTitle: r.originalTitle || "",
        overview: r.overview || "",
        poster: r.poster || r.image || "",
        backdrop: r.backdrop || "",
        year: r.year || null,
        firstAirDate: r.firstAirDate || null,
        lastAirDate: r.lastAirDate || null,
        countries: r.countries || [],
        language: r.language || "",
        genres: r.genres || [],
        popularity: r.popularity || 0,
        voteAverage: r.voteAverage || r.rating || 0,
        voteCount: r.voteCount || 0,
        sections: r.sections || []
      });
      changed = true;
    });
    if (!changed) return;
    if (tmdbLiveRecords.length > 400) tmdbLiveRecords = tmdbLiveRecords.slice(-400);
    save(TMDB_LIVE_KEY, { at: tmdbSyncAt, items: tmdbLiveRecords });
  }

  function loadStoredLive() {
    const stored = load(TMDB_LIVE_KEY, null);
    if (!stored || !Array.isArray(stored.items)) return;
    tmdbLiveRecords = stored.items;
    tmdbSyncAt = stored.at || 0;
    tmdbLiveRecords.forEach((r) => mergeLiveRecord(r));
  }

  function canRefreshAfterSync() {
    const root = (location.hash.replace(/^#\/?/, "").split("/")[0] || "");
    if (!["", "discover", "collections", "genre"].includes(root)) return false;
    const active = document.activeElement;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return false;
    if (!$("#search-overlay")?.hidden) return false;
    return true;
  }

  async function syncTmdbCatalogue(force = false) {
    if (tmdbSyncLoading) return;
    if (!force && Date.now() - tmdbSyncAt < TMDB_SYNC_TTL) return;
    tmdbSyncLoading = true;
    try {
      const res = await fetch(`${LIVE_API}/api/catalogue${force ? "?refresh=1" : ""}`, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const records = Array.isArray(data.items) ? data.items : [];
      const before = TITLES.length;
      rememberLiveRecords(records);
      records.forEach((r) => mergeLiveRecord(r));
      tmdbSyncAt = Date.now();
      save(TMDB_LIVE_KEY, { at: tmdbSyncAt, items: tmdbLiveRecords });
      const added = TITLES.length - before;
      const note = document.querySelector("[data-tmdb-sync-note]");
      if (note) note.textContent = `Catalogue updated · ${new Date(tmdbSyncAt).toLocaleTimeString()}`;
      if (added > 0) {
        toast(`${added} new ${added === 1 ? "story" : "stories"} added`);
        if (canRefreshAfterSync()) rerenderKeepScroll();
      }
    } catch (err) {
      const note = document.querySelector("[data-tmdb-sync-note]");
      if (note) note.textContent = "Catalogue refresh is unavailable right now.";
    } finally {
      tmdbSyncLoading = false;
    }
  }

  function searchQueryText() {
    return document.getElementById("global-search")?.value || "";
  }

  function remoteSearchItemHTML(r) {
    const meta = [
      r.mediaType === "tv" ? "Series" : r.mediaType === "movie" ? "Film" : "Book",
      r.year,
      (r.countries || []).map((c) => COUNTRY_NAMES[c] || c).filter(Boolean).slice(0, 2).join(", ")
    ].filter(Boolean).join(" · ");
    return `<button type="button" class="search-item" data-action="open-tmdb-record" data-key="${esc(r.key)}">
      ${r.image ? `<span class="mini-art mini-art--photo"><img src="${esc(r.image)}" alt="" loading="lazy"></span>` : `<span class="mini-art">${esc(initials(r.title))}</span>`}
      <span class="search-item-info"><strong>${esc(r.title)}</strong><small>${esc(meta)}</small></span>
    </button>`;
  }

  function scheduleRemoteSearch(query) {
    const term = String(query || "").trim();
    clearTimeout(searchRemoteTimer);
    if (searchAbort) searchAbort.abort();
    if (term.length < 2) {
      searchRemotePending = false;
      return;
    }
    const seq = ++searchRemoteSeq;
    const cachedItems = searchRemoteCache.get(term.toLowerCase());
    if (cachedItems) {
      searchRemotePending = false;
      renderSearchResults(term, cachedItems);
      return;
    }
    searchRemotePending = true;
    searchRemoteTimer = setTimeout(async () => {
      searchAbort = new AbortController();
      try {
        const res = await fetch(`${LIVE_API}/api/search?section=all&q=${encodeURIComponent(term)}&page=1`, { signal: searchAbort.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const items = (data.results || []).slice(0, 10);
        searchRemoteCache.set(term.toLowerCase(), items);
        if (seq === searchRemoteSeq) {
          searchRemotePending = false;
          renderSearchResults(searchQueryText(), items);
        }
      } catch (err) {
        if (seq === searchRemoteSeq) {
          searchRemotePending = false;
          renderSearchResults(searchQueryText());
        }
      }
    }, 180);
  }

  function indexTmdbRecords(records) {
    (records || []).forEach((r) => {
      if (r && r.tmdbId) tmdbRecordIndex.set(`${r.mediaType}:${r.tmdbId}`, r);
    });
  }

  function openTmdbRecord(key) {
    const rec = tmdbRecordIndex.get(key) || tmdbLiveRecords.find((r) => `${r.mediaType}:${r.tmdbId}` === key);
    if (!rec) return;
    rememberLiveRecords([rec]);
    const t = mergeLiveRecord(rec);
    if (!t) return;
    closeSearch();
    location.hash = `#/title/${t.id}`;
  }

  function formatAirDate(value) {
    if (!value) return "date not listed";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function loadTmdbDetails(type, id) {
    const key = `${type}:${id}`;
    if (tmdbDetailsCache.has(key)) return Promise.resolve(tmdbDetailsCache.get(key));
    if (tmdbDetailsInflight.has(key)) return tmdbDetailsInflight.get(key);
    const p = fetch(`${LIVE_API}/api/details/${type}/${id}`, { signal: AbortSignal.timeout(30000) })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        tmdbDetailsCache.set(key, data);
        return data;
      })
      .finally(() => tmdbDetailsInflight.delete(key));
    tmdbDetailsInflight.set(key, p);
    return p;
  }

  function tmdbInfoPanelHTML(item) {
    const tmdbId = item.tmdbId || (IMAGES[item.id] && IMAGES[item.id].tmdbId);
    if (!tmdbId) return "";
    const type = item.tmdbType || (item.type === "movie" ? "movie" : "tv");
    return `<section class="panel" data-tmdb-info data-tmdb-id="${esc(tmdbId)}" data-tmdb-type="${esc(type)}" aria-labelledby="tmdb-h">
      <div class="panel-head"><h2 class="panel-title" id="tmdb-h">Release &amp; status</h2><span class="badge badge--soft">Live</span></div>
      <p class="panel-sub">Season, episode and status information.</p>
      <div class="tmdb-info-body"><p class="fine">Loading the latest release information…</p></div>
    </section>`;
  }

  function tmdbInfoHTML(d, item) {
    const status = d.status || "Status not listed";
    const ended = /ended|canceled|released/i.test(status);
    const tone = /returning|production/i.test(status) ? "is-ongoing" : ended ? "is-complete" : "is-neutral";
    const next = d.nextEpisode;
    const last = d.lastEpisode;
    const showOverview = d.overview && (!item || !item.live || norm(d.overview) !== norm(item.synopsis || ""));
    const nextLine = next
      ? `<strong>Next ${next.season > 1 ? `episode · season ${next.season}` : "episode"}:</strong> S${next.season} E${next.episode} · ${esc(formatAirDate(next.airDate))}${next.name ? ` · ${esc(next.name)}` : ""}`
      : ended
        ? "This show has ended. No upcoming episode is listed."
        : "No upcoming episode is listed yet.";
    return `<div class="tmdb-facts">
        <span class="status-pill ${tone}">${esc(status)}</span>
        ${d.numberOfSeasons ? `<span class="badge badge--soft">${d.numberOfSeasons} ${d.numberOfSeasons === 1 ? "season" : "seasons"}</span>` : ""}
        ${d.numberOfEpisodes ? `<span class="badge badge--soft">${d.numberOfEpisodes} episodes</span>` : ""}
        ${d.networks && d.networks.length ? `<span class="badge badge--soft">${esc(d.networks.slice(0, 2).join(" · "))}</span>` : ""}
      </div>
      <p class="tmdb-next">${nextLine}</p>
      ${last ? `<p class="fine">Last aired: S${last.season} E${last.episode} · ${esc(formatAirDate(last.airDate))}${last.name ? ` · ${esc(last.name)}` : ""}</p>` : d.lastAirDate ? `<p class="fine">Last aired: ${esc(formatAirDate(d.lastAirDate))}</p>` : ""}
      ${showOverview ? `<p class="tmdb-overview"><span class="fine">About this show</span> ${esc(d.overview)}</p>` : ""}
      ${d.voteAverage ? `<p class="fine">Audience rating: ${Number(d.voteAverage).toFixed(1)}/10${d.voteCount ? ` from ${Number(d.voteCount).toLocaleString()} votes` : ""}</p>` : ""}
      <div class="availability-foot">
        <a class="section-link" href="https://www.themoviedb.org/${d.mediaType === "movie" ? "movie" : "tv"}/${esc(String(d.tmdbId))}" target="_blank" rel="noopener noreferrer">View source ↗</a>
        ${d.trailer ? `<a class="section-link" href="${esc(d.trailer)}" target="_blank" rel="noopener noreferrer">Watch trailer ↗</a>` : ""}
      </div>`;
  }

  function initTitlePage(id) {
    const box = document.querySelector("[data-tmdb-info]");
    if (!box) return;
    const item = byId.get(id);
    if (!item) return;
    const type = box.dataset.tmdbType;
    const tmdbId = box.dataset.tmdbId;
    const body = box.querySelector(".tmdb-info-body");
    loadTmdbDetails(type, tmdbId)
      .then((d) => {
        if (!d || !box.isConnected || !body) return;
        body.innerHTML = tmdbInfoHTML(d, item);
        if (d.genres && d.genres.length && (!item.genres || !item.genres.length)) item.genres = d.genres;
        if (d.numberOfEpisodes && !item.episodes) item.episodes = d.numberOfEpisodes;
        if (d.overview && !item.synopsis) item.synopsis = d.overview;
      })
      .catch(() => {
        if (body) body.innerHTML = `<p class="fine">Release information is unavailable right now. The local API server and an internet connection are required.</p>`;
      });
  }

  function liveTmdbCardHTML(rec) {
    return `<article class="live-card">
      <button class="live-poster" type="button" data-action="open-tmdb-record" data-key="${esc(`${rec.mediaType}:${rec.tmdbId}`)}" aria-label="Open ${esc(rec.title)}">
        <img src="${rec.poster ? esc(rec.poster) : DEFAULT_IMAGE}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'">
      </button>
      <div class="live-card-body">
        <h3 class="live-card-title">${esc(rec.title)}</h3>
        <p class="live-card-meta">${esc([rec.mediaType === "tv" ? "Series" : "Film", rec.year, (rec.genres || []).slice(0, 2).join(", ")].filter(Boolean).join(" · "))}</p>
      </div>
    </article>`;
  }

  function pageGenre(name) {
    const genre = String(name || "").trim();
    if (!genre) return pageNotFound("That genre does not exist.");
    const local = TITLES.filter((t) => (t.genres || []).some((g) => g.toLowerCase() === genre.toLowerCase()));
    return `<div class="page-head page-head--universe" style="--uni-accent:#C49A78">
      <div class="container">
        <p class="eyebrow">GENRE · ${esc(genre.toUpperCase())}</p>
        <h1>${esc(genre)} stories, from the catalogue and beyond.</h1>
        <p class="lede">Matching titles in Show Stopper come first. Below them, the live catalogue adds every other ${esc(genre)} show it can find, on demand.</p>
        <div class="active-filters" style="margin-top:20px;margin-bottom:0">
          <a class="chip" href="#/discover?genre=${enc(genre)}">Filter the local catalogue</a>
          <a class="chip" href="#/live">Open live search</a>
        </div>
      </div>
    </div>
    <section class="section" aria-labelledby="genre-local">
      <div class="container">
        <div class="section-head"><div class="section-head-copy"><p class="eyebrow">In Show Stopper</p><h2 class="section-title" id="genre-local">${local.length ? `${local.length} ${local.length === 1 ? "story" : "stories"} in the catalogue` : "Nothing in the catalogue yet"}</h2><p class="section-sub">Curated entries with full detail pages.</p></div></div>
        ${local.length ? `<div class="poster-grid">${local.map((t) => titleCard(t)).join("")}</div>` : `<p class="fine">No local titles carry the ${esc(genre)} genre yet. The live shelf below may have more.</p>`}
      </div>
    </section>
    <section class="section section--line" data-genre-live data-genre="${esc(genre)}">
      <div class="container">
        <div class="section-head"><div class="section-head-copy"><p class="eyebrow">From the live catalogue</p><h2 class="section-title">More ${esc(genre)} on the live catalogue</h2><p class="section-sub">Loaded on demand. Open a card to add it to Show Stopper and see its release status.</p></div></div>
        <p class="fine" data-genre-status>The live shelf needs the local API server.</p>
        <div class="live-grid" data-genre-results></div>
        <div class="pager" data-genre-pager hidden><button class="btn btn-ghost btn-sm" type="button" data-genre-more>Load more →</button></div>
      </div>
    </section>`;
  }

  function initGenrePage(name) {
    const root = document.querySelector("[data-genre-live]");
    if (!root) return;
    const results = root.querySelector("[data-genre-results]");
    const status = root.querySelector("[data-genre-status]");
    const pager = root.querySelector("[data-genre-pager]");
    let page = 1;
    let totalPages = 0;
    let loading = false;
    const load = async (reset = false) => {
      if (loading) return;
      loading = true;
      status.textContent = "Loading stories…";
      try {
        const res = await fetch(`${LIVE_API}/api/genre?name=${encodeURIComponent(name)}&page=${page}`, { signal: AbortSignal.timeout(30000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        totalPages = data.totalPages || 0;
        rememberLiveRecords(data.results || []);
        const items = (data.results || []).filter((r) => !findByTmdbId(r.tmdbId));
        if (reset) results.innerHTML = "";
        results.insertAdjacentHTML("beforeend", items.map(liveTmdbCardHTML).join(""));
        const count = results.children.length;
        status.textContent = data.note
          ? `${data.note} Showing ${count} ${count === 1 ? "story" : "stories"}.`
          : `${count} ${count === 1 ? "story" : "stories"} in the live catalogue${data.genre && data.genre.toLowerCase() !== name.toLowerCase() ? ` · matched as ${data.genre}` : ""}${!data.totalPages ? " · no live matches" : ""}.`;
        pager.hidden = page >= totalPages;
      } catch (err) {
        status.textContent = "Couldn't load the live catalogue. Check your connection and try again.";
        pager.hidden = true;
      } finally {
        loading = false;
      }
    };
    pager.querySelector("[data-genre-more]")?.addEventListener("click", () => {
      page += 1;
      load(false);
    });
    load(true);
  }

  function dateOfTitle(t) {
    if (t.firstAirDate) return t.firstAirDate;
    if (t.year) return `${t.year}-01-01`;
    return "";
  }

  function mergeUniverseRecords(key, records) {
    const u = UNIVERSES[key];
    const local = u ? TITLES.filter(u.match) : [];
    const seenTmdb = new Set();
    const seenName = new Set();
    const entries = [];
    local.forEach((t) => {
      const img = IMAGES[t.id] || {};
      if (img.tmdbId != null) seenTmdb.add(String(img.tmdbId));
      seenName.add(`${norm(t.title)}|${t.year || ""}`);
      entries.push({ kind: "local", t, date: dateOfTitle(t) });
    });
    (records || []).forEach((r) => {
      const id = String(r.tmdbId);
      if (seenTmdb.has(id)) return;
      const nameKey = `${norm(r.title)}|${r.year || ""}`;
      if (seenName.has(nameKey)) return;
      seenTmdb.add(id);
      seenName.add(nameKey);
      entries.push({ kind: "tmdb", rec: r, date: r.firstAirDate || (r.year ? `${r.year}-01-01` : "") });
    });
    entries.sort((a, b) => {
      if (a.date && b.date) return b.date.localeCompare(a.date);
      if (a.date) return -1;
      if (b.date) return 1;
      return a.kind === "local" ? -1 : 1;
    });
    return entries;
  }

  function tmdbPosterCardHTML(rec) {
    const key = `${rec.mediaType}:${rec.tmdbId}`;
    const country = (rec.countries || []).map((c) => COUNTRY_NAMES[c] || c).filter(Boolean)[0] || "";
    const date = rec.firstAirDate ? formatAirDate(rec.firstAirDate) : rec.year ? String(rec.year) : "";
    const upcoming = rec.firstAirDate ? new Date(rec.firstAirDate) > new Date() : false;
    const meta = [date, (rec.genres || [])[0]].filter(Boolean).join(" · ");
    const title = rec.title || (rec.genres || [])[0] || "Untitled";
    const fallback = genreDefaultImage(rec.genres);
    return `<button class="title-card title-card--button" type="button" data-action="open-tmdb-record" data-key="${esc(key)}">
      <div class="cover cover--photo" style="--c1:#1D1E28;--c2:#171820;--ca:#C49A78">
        <img class="cover-img" src="${rec.poster ? esc(rec.poster) : fallback}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${fallback}'">
        <div class="cover-top"><span class="cover-type">${rec.mediaType === "tv" ? "Series" : "Film"}</span>${(rec.sections || []).includes("bl") ? `<span class="cover-mark cover-mark--bl">BL</span>` : ""}</div>
        <div class="cover-bottom"><p class="cover-title">${esc(title)}</p><p class="cover-meta">${esc([rec.year, (rec.genres || [])[0]].filter(Boolean).join(" · "))}</p></div>
      </div>
      <div class="title-card-body">
        <p class="title-card-kicker">${esc([country, upcoming ? "Upcoming" : ""].filter(Boolean).join(" · ") || "Live")}</p>
        <h3 class="title-card-title">${esc(title)}</h3>
        <p class="title-card-meta">${esc(meta || "Live")}</p>
      </div>
    </button>`;
  }

  // Each genre gets its own colour family, derived from its name.
  const GENRE_PALETTES = [
    ["#3B2A4D", "#8E5F86", "#E7B9D6"],
    ["#1F3440", "#3E7C8C", "#A9E0E7"],
    ["#3D2A22", "#9A5F3E", "#F3CBA6"],
    ["#22351F", "#5F8C46", "#CBE7A9"],
    ["#2A2A3D", "#5A5F9A", "#C7CBF3"],
    ["#3D2229", "#9A3E5A", "#F3B9C6"],
    ["#33291D", "#8C6F3E", "#E7D3A9"],
    ["#1D2F33", "#3E7C73", "#A9E7D9"]
  ];
  function genreStyle(name) {
    const [a, b, c] = GENRE_PALETTES[hash(name || "stories") % GENRE_PALETTES.length];
    return `--genre-a:${a};--genre-b:${b};--genre-accent:${c}`;
  }
  const genreGlyph = (name) => `<span class="genre-tile-glyph" aria-hidden="true">${esc(String(name || "·").trim().charAt(0).toUpperCase())}</span>`;

  function keywordTermsFor(key) {
    const all = window.AFTERGLOW_KEYWORDS || {};
    let terms;
    if (key === "kdrama") terms = all.korean || [];
    else if (key === "cdrama") terms = all.chinese || [];
    else if (key === "thai") terms = all.thai || [];
    else if (key === "bl") terms = all.bl || [];
    else if (key === "japanese") {
      terms = (all.korean || []).map((term) => term.replace(/Korean/g, "Japanese").replace(/South Korea/g, "Japan").replace(/K-Drama/g, "J-Drama"));
    } else terms = [];
    if (key === "bl") terms = terms.filter((term) => !/novel|fiction|manhwa|manhua|webtoon|manga|comic/i.test(term));
    return terms;
  }

  async function initUniverseLive(key, force = false) {
    const root = document.querySelector("[data-universe-live]");
    if (!root) return;
    const sectionsEl = root.querySelector("[data-universe-sections]");
    const genresEl = root.querySelector("[data-universe-genres]");
    const status = root.querySelector("[data-universe-status]");
    const count = root.querySelector("[data-universe-count]");
    const refresh = root.querySelector("[data-universe-refresh]");
    const filteredEl = root.querySelector("[data-universe-filtered]");
    if (refresh) {
      refresh.disabled = true;
      if (!refresh.dataset.bound) {
        refresh.dataset.bound = "1";
        refresh.addEventListener("click", () => initUniverseLive(key, true));
      }
    }
    let observer = null;
    let genreLists = [];
    let activeTerm = "";
    let activeGenre = "";

    const entryGenres = (entry) => (entry.kind === "local" ? entry.t.genres : entry.rec.genres) || [];
    const renderEntry = (entry) => (entry.kind === "local" ? titleCard(entry.t) : tmdbPosterCardHTML(entry.rec));

    const renderFiltered = (term, entries, meta) => {
      if (!filteredEl) return;
      filteredEl.hidden = false;
      filteredEl.innerHTML = `<div class="results-head">
          <p class="results-count">Filtered by <strong>${esc(term)}</strong></p>
          <button class="text-btn" type="button" data-clear-keyword>Clear filter</button>
        </div>
        <p class="fine">${esc(meta || "")}</p>
        ${entries.length
          ? `<div class="poster-grid">${entries.map(renderEntry).join("")}</div>`
          : `<div class="empty-state"><div class="empty-moon"></div><h3>No matches in this filter.</h3><p>Try another keyword or clear the filter to see the full shelf.</p></div>`}`;
    };

    const applyTermFilter = async (term) => {
      activeTerm = term;
      if (genresEl) genresEl.hidden = true;
      sectionsEl.hidden = true;
      root.querySelectorAll("[data-keyword-term]").forEach((chip) => chip.classList.toggle("is-active", chip.dataset.keywordTerm === term));
      if (filteredEl) {
        filteredEl.hidden = false;
        filteredEl.innerHTML = `<div class="results-head"><p class="results-count">Filtered by <strong>${esc(term)}</strong></p><button class="text-btn" type="button" data-clear-keyword>Clear filter</button></div><p class="fine">Searching…</p>`;
      }
      try {
        const res = await fetch(`${LIVE_API}/api/universe/${encodeURIComponent(key)}/filter?term=${encodeURIComponent(term)}&limit=600`, { signal: AbortSignal.timeout(180000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        indexTmdbRecords(data.items || []);
        const entries = [];
        const seen = new Set();
        (data.items || []).forEach((rec) => {
          const k = `${rec.mediaType}:${rec.tmdbId}`;
          if (seen.has(k)) return;
          seen.add(k);
          const local = findByTmdbId(rec.tmdbId);
          if (local) entries.push({ kind: "local", t: local, date: dateOfTitle(local) });
          else entries.push({ kind: "tmdb", rec, date: rec.firstAirDate || (rec.year ? `${rec.year}-01-01` : "") });
        });
        entries.sort((a, b) => (a.date && b.date ? b.date.localeCompare(a.date) : a.date ? -1 : b.date ? 1 : 0));
        const bits = [];
        if (data.resolved && data.resolved.genres && data.resolved.genres.length) bits.push(data.resolved.genres.join(" · "));
        if (data.resolved && data.resolved.mediaType) bits.push(data.resolved.mediaType === "movie" ? "films" : "series");
        if (data.resolved && data.resolved.bl) bits.push("BL");
        renderFiltered(term, entries, `${entries.length} matching ${entries.length === 1 ? "story" : "stories"}${bits.length ? ` · matched as ${bits.join(" · ")}` : ""} · newest first`);
      } catch (err) {
        renderFiltered(term, [], "Couldn't load the live catalogue. Check your connection and try again.");
      }
    };

    const clearTermFilter = () => {
      activeTerm = "";
      activeGenre = "";
      if (filteredEl) {
        filteredEl.hidden = true;
        filteredEl.innerHTML = "";
      }
      root.querySelectorAll("[data-keyword-term]").forEach((chip) => chip.classList.remove("is-active"));
      genresEl?.querySelectorAll("[data-genre-jump]").forEach((tile) => tile.classList.remove("is-active"));
      if (genresEl) genresEl.hidden = false;
      sectionsEl.hidden = false;
    };

    if (!root.dataset.tagsBound) {
      root.dataset.tagsBound = "1";
      root.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-keyword-term]");
        if (chip) {
          root._applyTermFilter?.(chip.dataset.keywordTerm);
          return;
        }
        if (e.target.closest("[data-clear-keyword]")) root._clearTermFilter?.();
      });
    }
    root._applyTermFilter = applyTermFilter;
    root._clearTermFilter = clearTermFilter;

    const fillRail = (index, full = false) => {
      const section = sectionsEl.querySelector(`[data-genre-section="${index}"]`);
      if (!section || (!full && section.dataset.filled)) return;
      const rail = section.querySelector("[data-genre-rail]");
      const list = genreLists[index] ? genreLists[index].items : [];
      const cap = 120;
      rail.innerHTML = (full ? list : list.slice(0, cap)).map(renderEntry).join("") +
        (!full && list.length > cap ? `<button class="grid-more" type="button">Show all ${list.length} →</button>` : "");
      rail.querySelector(".grid-more")?.addEventListener("click", () => {
        rail.innerHTML = list.map(renderEntry).join("");
      });
      section.dataset.filled = "1";
    };

    const renderSections = (entries) => {
      if (observer) { observer.disconnect(); observer = null; }
      const byGenre = new Map();
      entries.forEach((entry) => {
        const names = entryGenres(entry).filter(Boolean);
        (names.length ? names : ["More stories"]).forEach((name) => {
          if (!byGenre.has(name)) byGenre.set(name, []);
          byGenre.get(name).push(entry);
        });
      });
      genreLists = [...byGenre.entries()]
        .sort((a, b) => b[1].length - a[1].length)
        .map(([genre, items]) => ({ genre, items }));
      if (genresEl) {
        genresEl.hidden = !!activeTerm || !genreLists.length;
        genresEl.innerHTML = genreLists.map((g, i) => `<button class="genre-tile" type="button" data-genre-jump="${i}" style="${genreStyle(g.genre)}">
          ${genreGlyph(g.genre)}
          <span class="genre-tile-name">${esc(g.genre)}</span>
          <span class="genre-tile-count">${g.items.length} ${g.items.length === 1 ? "story" : "stories"}</span>
        </button>`).join("");
      }
      // Re-apply the chosen genre after new data or a re-render.
      const activeIndex = activeGenre ? genreLists.findIndex((g) => g.genre === activeGenre) : -1;
      if (activeGenre && activeIndex < 0) {
        activeGenre = "";
        if (filteredEl) { filteredEl.hidden = true; filteredEl.innerHTML = ""; }
      }
      sectionsEl.hidden = !!activeTerm || activeIndex >= 0;
      if (activeIndex >= 0) {
        genresEl?.querySelector(`[data-genre-jump="${activeIndex}"]`)?.classList.add("is-active");
        renderFiltered(genreLists[activeIndex].genre, genreLists[activeIndex].items, `${genreLists[activeIndex].items.length} ${genreLists[activeIndex].items.length === 1 ? "story" : "stories"} · newest first`);
      }
      sectionsEl.innerHTML = genreLists.map((g, i) => `<section class="universe-genre" data-genre-section="${i}">
        <div class="universe-genre-head">
          <h2 class="section-title">${esc(g.genre)}</h2>
          <span class="fine">${g.items.length} ${g.items.length === 1 ? "story" : "stories"} · newest first</span>
        </div>
        <div class="poster-grid" data-genre-rail aria-label="${esc(g.genre)} stories"></div>
      </section>`).join("");
      genresEl?.querySelectorAll("[data-genre-jump]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const index = Number(btn.dataset.genreJump);
          const g = genreLists[index];
          if (!g) return;
          if (activeGenre === g.genre) { clearTermFilter(); return; }
          activeGenre = g.genre;
          genresEl?.querySelectorAll("[data-genre-jump]").forEach((b) => b.classList.toggle("is-active", b === btn));
          sectionsEl.hidden = true;
          renderFiltered(g.genre, g.items, `${g.items.length} ${g.items.length === 1 ? "story" : "stories"} · newest first`);
        });
      });
      if (sectionsEl.children.length) fillRail(0);
      observer = new IntersectionObserver((rows) => {
        rows.forEach((row) => {
          if (!row.isIntersecting) return;
          observer.unobserve(row.target);
          fillRail(Number(row.target.dataset.genreSection));
        });
      }, { rootMargin: "700px 0px" });
      [...sectionsEl.children].forEach((el, i) => { if (i > 0) observer.observe(el); });
    };

    renderSections(mergeUniverseRecords(key, []));
    status.textContent = "Loading the newest stories…";
    try {
      const res = await fetch(`${LIVE_API}/api/universe/${encodeURIComponent(key)}?limit=1200${force ? "&refresh=1" : ""}`, { signal: AbortSignal.timeout(240000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const records = data.items || [];
      indexTmdbRecords(records);
      const merged = mergeUniverseRecords(key, records);
      renderSections(merged);
      count.innerHTML = `<strong>${merged.length}</strong> ${merged.length === 1 ? "story" : "stories"} · ${genreLists.length} genres · newest first`;
      status.textContent = `${records.length} stories (${(data.languages || []).join(", ")}) · updated ${formatAirDate(data.updatedAt)} · TV and film grouped by genre`;
    } catch (err) {
      status.textContent = "The full shelf isn't available right now. Showing the curated catalogue grouped by genre.";
    } finally {
      if (refresh) refresh.disabled = false;
    }
  }


  /* -------------------------------------------------------
     The Reading Room
     ------------------------------------------------------- */
  let readingTitles = [];

  function hasAdaptation(t) {
    return ((t.book && t.book.adaptationIds) || []).length > 0;
  }

  function bookFormat(t) {
    return (t.book && t.book.format) || "Book";
  }

  const BOOK_CATEGORIES = {
    all: {
      label: "All books", accent: "#C6A66B", blurb: "The whole library",
      title: "Every story on the shelf.",
      desc: "Novels, web novels, webtoons and non-fiction from across the Show Stopper catalogue.",
      match: () => true
    },
    kdrama: {
      label: "K-Drama Reads", accent: "#C58E9B", blurb: "From webtoon to screen",
      title: "Korean stories, on screen and on the page.",
      desc: "Web novels, webtoons and fiction from Korea - plus the non-fiction shelf for understanding the industry.",
      match: (t) => t.country === "South Korea"
    },
    cdrama: {
      label: "C-Drama Reads", accent: "#7EAA9A", blurb: "Immortal realms and palace intrigue",
      title: "From palaces to printed pages.",
      desc: "Danmei, wuxia, xianxia and historical fiction from China.",
      match: (t) => t.country === "China"
    },
    thai: {
      label: "Thai Drama Reads", accent: "#D5A36A", blurb: "Romance, BL and GL",
      title: "Thai novels and the series they became.",
      desc: "Thai romance, BL and GL source novels, with official English translations where they exist.",
      match: (t) => t.country === "Thailand"
    },
    bl: {
      label: "BL & Danmei", accent: "#A99ACB", blurb: "The queer romance shelf",
      title: "Boy's Love.",
      desc: "Boys' Love and Chinese danmei across countries, formats and tones. GL stays distinct from BL.",
      match: (t) => t.bl || (t.genres || []).includes("Danmei")
    },
    adapted: {
      label: "Adapted for the Screen", accent: "#C6A66B", blurb: "Page to screen",
      title: "Read the original first.",
      desc: "Books with a verified screen relationship in this catalogue.",
      match: (t) => hasAdaptation(t)
    },
    gl: {
      label: "GL", accent: "#E7B9A6", blurb: "Stories of women loving women",
      title: "Girls' love, on the page.",
      desc: "GL is kept distinct from BL while sharing the wider queer-fiction shelf.",
      match: (t) => (t.genres || []).includes("GL")
    },
    mal: {
      label: "Live Books", accent: "#C6A66B", blurb: "Popular books, live",
      title: "Popular books, live.",
      desc: "Manga, manhwa, manhua, light novels, doujinshi and danmei with their covers, genres and synopses, loaded on demand.",
      live: "mal",
      match: () => false
    }
  };

  function bookCard(t) {
    const entry = library[t.id];
    const saved = !!entry && ["plan", "watching", "completed", "on-hold"].includes(entry.status);
    return `<article class="book-card">
      <a class="book-card-cover" href="#/title/${t.id}" aria-label="${esc(t.title)}">${coverHTML(t)}</a>
      <div class="book-card-body">
        <p class="book-card-kicker">${esc(t.country || "")}${t.country ? " · " : ""}${esc(bookFormat(t))}</p>
        <h3 class="book-card-title"><a href="#/title/${t.id}">${esc(t.title)}</a></h3>
        <p class="book-card-author">${esc(t.author || "Author not listed")}</p>
        <div class="book-card-tags">
          ${(t.genres || []).slice(0, 2).map((g) => `<span class="book-tag">${esc(g)}</span>`).join("")}
          ${hasAdaptation(t) ? `<span class="book-tag book-tag--adapt">Drama adaptation</span>` : ""}
        </div>
        <button class="book-save${saved ? " is-saved" : ""}" type="button" data-action="toggle-book-save" data-id="${t.id}" aria-pressed="${saved}">${saved ? "On your shelf" : "Save to shelf"}</button>
      </div>
    </article>`;
  }

  function bookFilterTest(t, key, value) {
    switch (key) {
      case "q": return matchesQuery(t, value);
      case "country": return t.country === value;
      case "format": return bookFormat(t) === value;
      case "language": return t.language === value;
      case "genre": return (t.genres || []).includes(value);
      case "adapted": return value === "yes" ? hasAdaptation(t) : !hasAdaptation(t);
      default: return true;
    }
  }

  function bookFilterLabel(key, value) {
    if (key === "q") return `“${value}”`;
    if (key === "adapted") return value === "yes" ? "Adapted for screen" : "No screen link";
    return `${key}: ${value}`;
  }

  function bookFilterBar(titles) {
    const countries = unique(titles.map((t) => t.country).filter(Boolean)).sort();
    const formats = unique(titles.map((t) => bookFormat(t)).filter(Boolean)).sort();
    const languages = unique(titles.map((t) => t.language).filter(Boolean)).sort();
    const genres = unique(titles.flatMap((t) => t.genres || [])).sort();
    const field = (key, label, options) => `<div class="field">
      <label for="bf-${key}">${label}</label>
      <select class="select" id="bf-${key}" data-book-filter="${key}">
        <option value="">All</option>
        ${options.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("")}
      </select>
    </div>`;
    return `<div class="filter-bar">
      <div class="field filter-search"><label for="bf-q">Search</label><input class="input" id="bf-q" type="search" data-book-filter="q" placeholder="Title, author, drama…"></div>
      ${countries.length ? field("country", "Country", countries) : ""}
      ${formats.length ? field("format", "Format", formats) : ""}
      ${languages.length ? field("language", "Language", languages) : ""}
      ${genres.length ? field("genre", "Genre", genres) : ""}
      <div class="field"><label for="bf-adapted">Adaptation</label>
        <select class="select" id="bf-adapted" data-book-filter="adapted">
          <option value="">All</option>
          <option value="yes">Adapted for the screen</option>
          <option value="no">No screen link</option>
        </select>
      </div>
    </div>`;
  }

  function applyBookFilters(root) {
    if (!root) return;
    const filters = {};
    root.querySelectorAll("[data-book-filter]").forEach((el) => {
      const v = el.value.trim();
      if (v) filters[el.dataset.bookFilter] = v;
    });
    const results = root.querySelector("[data-book-results]");
    const countEl = root.querySelector("[data-book-count]");
    const chips = root.querySelector("[data-book-active]");
    const list = readingTitles
      .filter((t) => Object.entries(filters).every(([k, v]) => bookFilterTest(t, k, v)))
      .sort((a, b) => a.title.localeCompare(b.title));
    results.innerHTML = list.length
      ? list.map(bookCard).join("")
      : `<div class="empty-state" style="grid-column:1/-1"><div class="empty-moon"></div><h3>No books match those filters.</h3><p>Try another country, format or a shorter search.</p></div>`;
    countEl.innerHTML = `<strong>${list.length}</strong> ${list.length === 1 ? "book" : "books"}`;
    chips.innerHTML = Object.entries(filters)
      .map(([k, v]) => `<button class="chip is-active" type="button" data-action="remove-book-filter" data-key="${k}">${esc(bookFilterLabel(k, v))} <span class="chip-x" aria-hidden="true">×</span></button>`)
      .join("") + (Object.keys(filters).length ? `<button class="clear-all" type="button" data-action="clear-book-filters">Clear all</button>` : "");
  }

  function readingCategoryTile(key) {
    const c = BOOK_CATEGORIES[key];
    const n = c.live ? null : TITLES.filter((t) => t.type === "book" && c.match(t)).length;
    return `<a class="genre-tile" href="#/reading-room/${key}" style="${genreStyle(c.label)}">
      ${genreGlyph(c.label)}
      <span class="genre-tile-name">${esc(c.label)}</span>
      <span class="genre-tile-desc">${esc(c.blurb)}</span>
      <span class="genre-tile-count">${c.live ? "Live from MAL" : `${n} ${n === 1 ? "book" : "books"}`}</span>
    </a>`;
  }

  function readingCategoryGrid() {
    return `<section class="section" aria-labelledby="reading-cats">
      <div class="container">
        <div class="section-head"><div class="section-head-copy">
          <p class="eyebrow">Browse the Reading Room</p>
          <h2 class="section-title" id="reading-cats">Pick a country, a format or a feeling.</h2>
          <p class="section-sub">The same book can live on several shelves. BL is a cross-cutting shelf, not a country.</p>
        </div></div>
        <div class="genre-grid">${["kdrama", "cdrama", "thai", "bl", "adapted", "gl", "mal"].map(readingCategoryTile).join("")}</div>
      </div>
    </section>`;
  }

  /* -------------------------------------------------------
     MyAnimeList reading shelf (live, on demand)
     ------------------------------------------------------- */
  function malCoverStyle(item) {
    const pal = COVER_PALETTES.books[hash(item.key) % 3];
    return `--c1:${pal[0]};--c2:${pal[1]};--ca:${pal[2]};--cb:${pal[3]}`;
  }

  function malBookCard(item) {
    const photo = item.image || DEFAULT_IMAGE;
    const year = item.year ? String(item.year) : "";
    const genres = (item.genres || []).slice(0, 3);
    const synopsis = String(item.overview || "").trim();
    const creators = (item.creators || item.authors || []).join(", ");
    return `<article class="book-card book-card--live" data-key="${esc(item.key)}">
      <a class="book-card-cover" href="#/book/${esc(item.key)}" aria-label="Open ${esc(item.title)}">
        <div class="cover cover--photo" style="${malCoverStyle(item)}">
          <img class="cover-img" src="${esc(photo)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${DEFAULT_IMAGE}'">
          <div class="cover-top">
            <span class="cover-type">Book</span>
            <span class="cover-mark">${esc(year)}</span>
          </div>
          <div class="cover-bottom">
            <p class="cover-title">${esc(item.title)}</p>
            <p class="cover-meta">${esc(genres[0] || "Book")}</p>
          </div>
        </div>
      </button>
      <div class="book-card-body">
        <p class="book-card-kicker">Book${year ? ` · ${esc(year)}` : ""}</p>
        <h3 class="book-card-title"><a href="#/book/${esc(item.key)}">${esc(item.title)}</a></h3>
        <p class="book-card-author">${esc(creators || "Author not listed")}</p>
        ${genres.length ? `<div class="book-card-tags">${genres.map((g) => `<span class="book-tag">${esc(g)}</span>`).join("")}</div>` : ""}
        <p class="book-card-desc">${esc(synopsis || "No synopsis yet.")}</p>
      </div>
    </article>`;
  }

  function malShelfSection(opts = {}) {
    const chips = opts.chips !== false;
    return `<section class="section section--line" data-mal-shelf aria-labelledby="mal-shelf-heading">
      <div class="container">
        <div class="section-head">
          <div class="section-head-copy">
            <p class="eyebrow" style="color:#C6A66B">Live bookshelf</p>
            <h2 class="section-title" id="mal-shelf-heading">The shelf keeps growing.</h2>
            <p class="section-sub">Popular manga, manhwa, manhua, light novels, doujinshi and danmei, loaded on demand - covers, genres and synopses included.</p>
          </div>
          <div class="results-actions">
            <button class="text-btn" type="button" data-mal-refresh>Refresh the shelf</button>
          </div>
        </div>
        ${chips ? `<div class="tabs mal-cats" role="group" aria-label="Book categories">
          ${BOOK_CATEGORY_OPTIONS.map(([value, label]) => `<button class="tab ${value === "" ? "is-active" : ""}" type="button" data-mal-cat="${value}" aria-pressed="${value === ""}">${label}</button>`).join("")}
        </div>` : ""}
        <p class="fine" data-mal-status role="status" aria-live="polite"></p>
        <div class="genre-grid" data-mal-genres hidden style="margin-bottom:18px"></div>
        <div class="genre-active-label" data-mal-genre-label hidden></div>
        <div class="book-grid" data-mal-grid></div>
        <div class="pager" data-mal-pager hidden><button class="btn btn-ghost btn-sm" type="button" data-mal-more>Load more</button></div>
        
      </div>
    </section>`;
  }

  function readingMalPage() {
    const c = BOOK_CATEGORIES.mal;
    return `<div class="page-head page-head--universe" style="--uni-accent:${c.accent}">
      <div class="container">
        <p class="eyebrow">THE READING ROOM · LIVE BOOKS</p>
        <h1>${esc(c.title)}</h1>
        <p class="lede">${esc(c.desc)}</p>
        <div class="active-filters" style="margin-top:20px;margin-bottom:0">
          <a class="chip" href="#/reading-room">← All books</a>
        </div>
      </div>
    </div>
    ${malShelfSection({ chips: true })}
    ${detailsModalHTML()}`;
  }

  function initReadingRoomMal() {
    $$("[data-mal-shelf]").forEach((root) => {
      const grid = root.querySelector("[data-mal-grid]");
      const genresEl = root.querySelector("[data-mal-genres]");
      const genreLabelEl = root.querySelector("[data-mal-genre-label]");
      const status = root.querySelector("[data-mal-status]");
      const pager = root.querySelector("[data-mal-pager]");
      const state = { category: "", cursor: null, page: 1, totalPages: 0, source: "anilist", results: [], visible: 100, activeGenre: "", refresh: false, loading: false };

      const setChips = () => root.querySelectorAll("[data-mal-cat]").forEach((btn) => {
        const on = btn.dataset.malCat === state.category;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", String(on));
      });

      const compareNewestFirst = (a, b) => {
        const yearA = Number.isFinite(Number(a.year)) ? Number(a.year) : -Infinity;
        const yearB = Number.isFinite(Number(b.year)) ? Number(b.year) : -Infinity;
        if (yearA !== yearB) return yearB - yearA;
        const dateA = a.releaseDate || "";
        const dateB = b.releaseDate || "";
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return String(a.title || "").localeCompare(String(b.title || ""), undefined, { sensitivity: "base" }) || String(a.key || "").localeCompare(String(b.key || ""));
      };

      function render() {
        const base = state.source === "anilist" ? state.results.slice(0, state.visible) : state.results;
        const shown = state.activeGenre ? base.filter((b) => (b.genres || []).includes(state.activeGenre)) : base;
        grid.innerHTML = shown.map(malBookCard).join("");
        renderGenres();
        if (genreLabelEl) {
          genreLabelEl.hidden = !state.activeGenre;
          genreLabelEl.innerHTML = state.activeGenre
            ? `<h2>${esc(state.activeGenre)}</h2><span class="fine">${shown.length} ${shown.length === 1 ? "book" : "books"}</span><button class="text-btn" type="button" data-mal-clear-genre>Clear genre</button>`
            : "";
        }
      }

      // Genre tiles in the same format as the K-drama universe page.
      function renderGenres() {
        if (!genresEl) return;
        const counts = new Map();
        state.results.forEach((b) => (b.genres || []).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1)));
        const list = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
        genresEl.hidden = list.length < 2;
        genresEl.innerHTML = list.map(([g, n]) => `<button class="genre-tile ${state.activeGenre === g ? "is-active" : ""}" type="button" data-mal-genre="${esc(g)}" style="${genreStyle(g)}">
          ${genreGlyph(g)}
          <span class="genre-tile-name">${esc(g)}</span>
          <span class="genre-tile-count">${n} ${n === 1 ? "book" : "books"}</span>
        </button>`).join("");
      }

      function updatePager() {
        pager.hidden = state.source === "anilist"
          ? state.visible >= state.results.length && !state.cursor
          : state.page >= state.totalPages;
      }

      async function load(append) {
        if (state.loading) return;
        state.loading = true;
        if (!append) grid.innerHTML = `<div class="live-loading">${Array.from({ length: 4 }, () => '<div class="skeleton" style="aspect-ratio:2/3;border-radius:11px"></div>').join("")}</div>`;
        status.textContent = "Loading books…";
        try {
          const { source, data } = await fetchBookPage({ category: state.category, page: state.page, cursor: append ? state.cursor || "" : "", refresh: state.refresh });
          state.source = source;
          state.refresh = false;
          const list = data.results || [];
          const all = append ? [...state.results, ...list] : list;
          state.results = [...new Map(all.map((i) => [i.key, i])).values()].sort(compareNewestFirst);
          state.cursor = data.nextPage || null;
          state.totalPages = data.totalPages || 0;
          if (source === "anilist") state.visible = append ? state.visible + 100 : 100;
          render();
          status.textContent = state.results.length
            ? `${state.source === "anilist" ? Math.min(state.visible, state.results.length) : state.results.length} books loaded`
            : "No books on this shelf yet.";
          updatePager();
        } catch (err) {
          if (!append) { state.results = []; grid.innerHTML = ""; }
          status.textContent = "Books can't load right now. Check your connection and try again.";
          pager.hidden = true;
        } finally {
          state.loading = false;
        }
      }

      root.addEventListener("click", (e) => {
        if (e.target.closest("[data-mal-refresh]")) {
          state.refresh = true;
          state.cursor = null;
          state.page = 1;
          state.results = [];
          state.visible = 100;
          load(false);
          return;
        }
        if (e.target.closest("[data-mal-clear-genre]")) {
          state.activeGenre = "";
          render();
          return;
        }
        const genreTile = e.target.closest("[data-mal-genre]");
        if (genreTile) {
          state.activeGenre = state.activeGenre === genreTile.dataset.malGenre ? "" : genreTile.dataset.malGenre;
          render();
          return;
        }
        const chip = e.target.closest("[data-mal-cat]");
        if (chip) {
          if (chip.dataset.malCat === state.category) return;
          state.category = chip.dataset.malCat;
          state.cursor = null;
          state.page = 1;
          state.totalPages = 0;
          state.results = [];
          state.visible = 100;
          state.activeGenre = "";
          setChips();
          load(false);
          return;
        }
        if (e.target.closest("[data-mal-more]")) {
          if (state.source === "anilist") {
            if (state.visible < state.results.length) {
              state.visible += 100;
              render();
              updatePager();
            } else if (state.cursor) {
              load(true);
            }
          } else if (state.page < state.totalPages) {
            state.page += 1;
            load(true);
          }
        }
      });

      setChips();
      load(false);
    });
  }

  /* -------------------------------------------------------
     Fiction Books (Hardcover)
     ------------------------------------------------------- */
  function pageFictionBooks() {
    return `<header class="page-head">
      <div class="container">
        <p class="eyebrow">BOOKS</p>
        <h1>Fiction, from every corner.</h1>
      </div>
    </header>
    <section class="section" style="padding-top:0" aria-label="Fiction books">
      <div class="container">
        <div class="genre-grid" data-fiction-genres hidden style="margin-bottom:22px"></div>
        <div class="genre-active-label" data-fiction-label hidden></div>
        <div class="results-actions" style="margin-bottom:8px"><button class="text-btn" type="button" data-fiction-refresh>Refresh the shelf</button></div>
        <p class="fine" data-fiction-status role="status" aria-live="polite"></p>
        <div class="book-grid" data-fiction-grid></div>
        <div class="pager" data-fiction-pager hidden><button class="btn btn-ghost btn-sm" type="button" data-fiction-more>Load more</button></div>
      </div>
    </section>`;
  }

  function initFictionBooks() {
    const grid = document.querySelector("[data-fiction-grid]");
    if (!grid) return;
    const status = document.querySelector("[data-fiction-status]");
    const pager = document.querySelector("[data-fiction-pager]");
    const genresEl = document.querySelector("[data-fiction-genres]");
    const labelEl = document.querySelector("[data-fiction-label]");
    const state = { page: 1, totalPages: 0, results: [], loading: false, genre: "", refresh: false };

    document.querySelector("[data-fiction-refresh]")?.addEventListener("click", () => {
      state.refresh = true;
      state.page = 1;
      state.results = [];
      load(false);
    });

    function renderLabel() {
      if (!labelEl) return;
      labelEl.hidden = !state.genre;
      labelEl.innerHTML = state.genre
        ? `<h2>${esc(state.genre)}</h2><span class="fine">All ${esc(state.genre)} books, newest first</span><button class="text-btn" type="button" data-fiction-clear>Clear genre</button>`
        : "";
    }

    labelEl?.addEventListener("click", (e) => {
      if (!e.target.closest("[data-fiction-clear]")) return;
      state.genre = "";
      state.page = 1;
      state.results = [];
      renderLabel();
      loadGenres();
      load(false);
    });

    async function loadGenres() {
      if (!genresEl) return;
      try {
        const res = await fetch(`${LIVE_API}/api/hardcover/genres`, { signal: AbortSignal.timeout(30000) });
        if (!res.ok) return;
        const list = await res.json();
        if (!Array.isArray(list) || !list.length) return;
        genresEl.hidden = false;
        genresEl.innerHTML = list.map((g) => `<button class="genre-tile ${state.genre === g ? "is-active" : ""}" type="button" data-fiction-genre="${esc(g)}" style="${genreStyle(g)}">
          ${genreGlyph(g)}
          <span class="genre-tile-name">${esc(g)}</span>
          <span class="genre-tile-count">${state.genre === g ? "Showing this genre" : "Browse genre"}</span>
        </button>`).join("");
      } catch (err) { /* the shelf below still loads */ }
    }

    genresEl?.addEventListener("click", (e) => {
      const tile = e.target.closest("[data-fiction-genre]");
      if (!tile) return;
      state.genre = state.genre === tile.dataset.fictionGenre ? "" : tile.dataset.fictionGenre;
      state.page = 1;
      state.results = [];
      renderLabel();
      loadGenres();
      load(false);
    });

    async function load(append) {
      if (state.loading) return;
      state.loading = true;
      status.textContent = "Loading books…";
      try {
        const res = await fetch(`${LIVE_API}/api/hardcover?page=${state.page}&genre=${encodeURIComponent(state.genre)}${state.refresh ? "&refresh=1" : ""}`, { signal: AbortSignal.timeout(60000) });
        state.refresh = false;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list = data.results || [];
        const all = append ? [...state.results, ...list] : list;
        state.results = [...new Map(all.map((i) => [i.key, i])).values()];
        state.totalPages = data.totalPages || 0;
        grid.innerHTML = state.results.map(malBookCard).join("");
        status.textContent = state.results.length
          ? `${state.results.length} books loaded${state.genre ? ` · ${state.genre}` : ""}`
          : "No books yet.";
        pager.hidden = state.page >= state.totalPages;
      } catch (err) {
        if (!append) { state.results = []; grid.innerHTML = ""; }
        status.textContent = "Books can't load right now. Check your connection and try again.";
        pager.hidden = true;
      } finally {
        state.loading = false;
      }
    }

    pager.querySelector("[data-fiction-more]")?.addEventListener("click", () => {
      state.page += 1;
      load(true);
    });
    loadGenres();
    load(false);
  }

  function readingHeadLanding() {
    return `<div class="page-head reading-head">
      <div class="container">
        <p class="eyebrow">GRAPHIC NOVELS</p>
        <h1>Every screen story begins somewhere.</h1>
        <p class="lede">Discover the novels, web stories and worlds behind your favourite dramas - and the books that have nothing to do with a screen at all.</p>
        
        <p class="fine" style="margin-top:14px">Find the original story, its editions, and where to read it.</p>
      </div>
    </div>`;
  }

  function readingCategoryHead(key) {
    const c = BOOK_CATEGORIES[key];
    return `<div class="page-head page-head--universe" style="--uni-accent:${c.accent}">
      <div class="container">
        <p class="eyebrow">GRAPHIC NOVELS</p>
        <h1>${esc(c.title)}</h1>
        <p class="lede">${esc(c.desc)}</p>
        <div class="active-filters" style="margin-top:20px;margin-bottom:0">
          <a class="chip" href="#/reading-room">← All books</a>
          ${Object.entries(BOOK_CATEGORIES).filter(([k]) => k !== "all").map(([k, cat]) => `<a class="chip ${k === key ? "is-active" : ""}" href="#/reading-room/${k}">${esc(cat.label)}</a>`).join("")}
        </div>
      </div>
    </div>`;
  }

  function bookLibrarySection(title, sub, items) {
    return `<section class="section section--line" id="reading-library" data-book-library>
      <div class="container">
        <div class="section-head"><div class="section-head-copy">
          <p class="eyebrow">The library</p>
          <h2 class="section-title">${esc(title)}</h2>
          <p class="section-sub">${esc(sub)}</p>
        </div></div>
        ${bookFilterBar(items)}
        <div class="active-filters" data-book-active></div>
        <div class="results-head"><p class="results-count" data-book-count></p></div>
        <div class="book-grid" data-book-results></div>
      </div>
    </section>`;
  }

  function readingTagCloud() {
    const tags = (window.AFTERGLOW_KEYWORDS || {}).books || [];
    if (!tags.length) return "";
    return `<section class="section" aria-labelledby="reading-tags">
      <div class="container">
        <div class="section-head"><div class="section-head-copy">
          <p class="eyebrow">Related reading tags</p>
          <h2 class="section-title" id="reading-tags">Find the book behind the story.</h2>
          <p class="section-sub">Each tag opens a live book search; the library above stays local.</p>
        </div></div>
        <details class="tag-drawer">
          <summary class="text-btn">Browse ${tags.length} reading tags</summary>
          <div class="tag-cloud">${tags.map((tag) => `<a class="chip" href="#/live?section=books&q=${enc(tag)}">${esc(tag)}</a>`).join("")}</div>
        </details>
      </div>
    </section>`;
  }

  function readingListsSection() {
    const saved = (prefs.savedCollections || []).map((id) => COLLECTION_MAP.get(id)).filter(Boolean);
    const custom = prefs.customCollections || [];
    return `<section class="section section--line" aria-labelledby="reading-lists">
      <div class="container">
        <div class="section-head">
          <div class="section-head-copy">
            <p class="eyebrow">Reading lists</p>
            <h2 class="section-title" id="reading-lists">Your own shelves.</h2>
            <p class="section-sub">${saved.length || custom.length ? "Saved editorial collections and personal lists from My Universe." : "Save a collection or create a personal list in My Universe and it will appear here."}</p>
          </div>
          <a class="section-link" href="#/my">Open My Universe →</a>
        </div>
        ${saved.length || custom.length
          ? `<div class="saved-collections">
              ${saved.map((c) => `<a class="chip" href="#/collection/${c.id}">${esc(c.title)} →</a>`).join("")}
              ${custom.map((c) => `<a class="chip" href="#/my">${esc(c.name)} · ${c.titleIds.length} →</a>`).join("")}
            </div>`
          : `<p class="fine">No saved lists yet. Save a collection or create a list and it will appear here.</p>`}
      </div>
    </section>`;
  }

  function readingRecommendationsSection() {
    const shelf = Object.keys(library);
    if (!shelf.length) return "";
    const picks = new Map();
    shelf.forEach((id) => {
      adaptedBooksFor(id).forEach((b) => {
        if (!picks.has(b.id)) picks.set(b.id, { t: b, reason: `Adapted from ${(byId.get(id) || {}).title || "a story you saved"}` });
      });
      const savedTitle = byId.get(id);
      if (savedTitle && savedTitle.type === "book") {
        TITLES
          .filter((x) => x.type === "book" && x.id !== id && (x.author === savedTitle.author || (x.genres || []).some((g) => (savedTitle.genres || []).includes(g))))
          .slice(0, 2)
          .forEach((x) => { if (!picks.has(x.id)) picks.set(x.id, { t: x, reason: `More like ${savedTitle.title}` }); });
      }
    });
    const list = [...picks.values()].slice(0, 8);
    if (!list.length) return "";
    return `<section class="section section--line" aria-labelledby="reading-recs">
      <div class="container">
        <div class="section-head">
          <div class="section-head-copy">
            <p class="eyebrow">Because you watched</p>
            <h2 class="section-title" id="reading-recs">Read what you watched.</h2>
            <p class="section-sub">Original books and similar reads from the stories on your shelf. Rule-based matches, not AI.</p>
          </div>
        </div>
        <div class="book-grid">${list.map(({ t, reason }) => `<div class="book-rec"><p class="title-card-reason">${esc(reason)}</p>${bookCard(t)}</div>`).join("")}</div>
      </div>
    </section>`;
  }

  function pageReadingRoom(params, rest) {
    const parts = rest || [];
    if (parts[0] === "shelf" && parts[1]) {
      const shelf = BOOK_SHELVES.find((s) => s.id === parts[1]);
      if (!shelf) return pageNotFound("That reading shelf does not exist.");
      const items = shelf.titleIds.map((id) => byId.get(id)).filter(Boolean);
      return `<div class="page-head page-head--universe" style="--uni-accent:${shelf.accent}">
        <div class="container">
          <p class="eyebrow">THE READING ROOM · READING SHELF</p>
          <h1>${esc(shelf.title)}</h1>
          <p class="lede">${esc(shelf.description)}</p>
          <div class="active-filters" style="margin-top:20px;margin-bottom:0"><a class="chip" href="#/reading-room">← All books</a></div>
        </div>
      </div>
      <section class="section"><div class="container"><div class="book-grid">${items.map(bookCard).join("")}</div></div></section>`;
    }
    const key = BOOK_CATEGORIES[parts[0]] ? parts[0] : "all";
    const category = BOOK_CATEGORIES[key];
    if (category.live === "mal") return readingMalPage();
    const items = TITLES.filter((t) => t.type === "book" && category.match(t));
    readingTitles = items;
    const landing = key === "all";
    if (landing) {
      return `${readingHeadLanding()}
        ${malShelfSection({ chips: true })}
        ${readingRecommendationsSection()}
        ${readingListsSection()}
        ${detailsModalHTML()}`;
    }
    return `${readingCategoryHead(key)}
      ${bookLibrarySection(category.label, category.desc, items)}`;
  }


  /* -------------------------------------------------------
     My Universe
     ------------------------------------------------------- */
  function statsHTML(entries) {
    const count = (status) => entries.filter((e) => e.entry.status === status).length;
    const stats = [
      ["Watching / reading", count("watching")],
      ["Completed", count("completed")],
      ["Plan", count("plan")],
      ["On hold", count("on-hold")],
      ["Favourites", entries.filter((e) => e.entry.favourite).length],
      ["Dropped", count("dropped")],
      ["Memories", memories.length]
    ];
    return `<div class="stats-grid">
      ${stats.map(([label, value]) => `<div class="stat-card"><p class="stat-value">${value}</p><p class="stat-label">${esc(label)}</p></div>`).join("")}
    </div>`;
  }

  function libraryRow(item, entry) {
    const total = progressTotal(item);
    const done = entry.progress || 0;
    return `<article class="library-row">
      <a href="#/title/${item.id}" aria-hidden="true" tabindex="-1">${coverHTML(item, { small: true })}</a>
      <div class="library-info">
        <h3><a href="#/title/${item.id}">${esc(item.title)}</a></h3>
        <p class="library-meta">${esc([typeLabel(item), item.language, item.year || "Year not listed", item.book ? item.book.status : ""].filter(Boolean).join(" · "))}${entry.startedAt ? ` · Started ${esc(shortDate(entry.startedAt))}` : ""}${entry.completedAt ? ` · Finished ${esc(shortDate(entry.completedAt))}` : ""}</p>
        <div class="library-controls">
          <select class="select" data-lib-status data-id="${item.id}" aria-label="Update status for ${esc(item.title)}">
            ${STATUSES.map((s) => `<option value="${s.id}" ${entry.status === s.id ? "selected" : ""}>${esc(shelfStatusLabel(s.id, item))}</option>`).join("")}
          </select>
          ${total ? `<div class="library-progress">
            <div class="progress-label"><span>${progressUnit(item)} ${done} / ${total}</span><span>${pct(done, total)}%</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct(done, total)}%"></div></div>
          </div>` : ""}
        </div>
      </div>
      <div class="library-actions">
        <span class="library-rating" aria-label="${entry.rating ? `Your rating: ${entry.rating} of 5` : "Not rated"}">${entry.rating ? starsRow(entry.rating) : `<button class="text-btn" type="button" data-action="open-rate" data-id="${item.id}">Rate</button>`}</span>
        <a class="btn btn-quiet btn-sm" href="#/title/${item.id}">Open →</a>
        <button type="button" class="btn btn-quiet btn-sm" data-action="remove-entry" data-id="${item.id}">Remove</button>
      </div>
    </article>`;
  }

  function pageMy(params) {
    const entries = libraryEntries();
    const tab = params.get("tab") || "all";
    const filtered = entries.filter((e) => {
      if (tab === "all") return true;
      if (tab === "favourites") return e.entry.favourite;
      return e.entry.status === tab;
    });
    const counts = {
      all: entries.length,
      plan: entries.filter((e) => e.entry.status === "plan").length,
      watching: entries.filter((e) => e.entry.status === "watching").length,
      completed: entries.filter((e) => e.entry.status === "completed").length,
      "on-hold": entries.filter((e) => e.entry.status === "on-hold").length,
      dropped: entries.filter((e) => e.entry.status === "dropped").length,
      favourites: entries.filter((e) => e.entry.favourite).length
    };
    const tabs = [
      ["all", "All"], ["plan", "Plan"], ["watching", "Watching / reading"],
      ["completed", "Completed"], ["on-hold", "On hold"], ["dropped", "Dropped"], ["favourites", "Favourites"]
    ];
    const savedCollections = prefs.savedCollections.map((id) => COLLECTIONS.find((c) => c.id === id)).filter(Boolean);

    return `<header class="my-head">
      <div class="container">
        <p class="eyebrow">Your universe</p>
        <h1 class="display">The stories you keep.</h1>
        <p class="lede">Your shelf, progress, ratings, notes and memory wall - stored privately in this browser. Nothing is sent anywhere.</p>
        ${statsHTML(entries)}
      </div>
    </header>

    <section class="section" style="padding-top:0" aria-label="Your library">
      <div class="container">
        <div class="my-section" style="margin-top:0">
          <h2 class="my-section-title">Memory Wall <a href="#/memory">Open the wall →</a></h2>
          ${memories.length ? `<div class="memory-preview">${memories.slice(0, 4).map(polaroid).join("")}</div>` : `<p class="fine">No memories pinned yet. Save a scene, a line or a feeling on the <a href="#/memory" style="color:var(--champagne)">Memory Wall</a>.</p>`}
        </div>

        <div class="tabs" role="group" aria-label="Filter your shelf">
          ${tabs.map(([id, label]) => `<button type="button" class="tab ${tab === id ? "is-active" : ""}" data-action="my-tab" data-tab="${id}" aria-pressed="${tab === id}">${esc(label)}${counts[id] ? ` · ${counts[id]}` : ""}</button>`).join("")}
        </div>

        ${entries.length === 0 ? `<div class="empty-state">
          <div class="empty-moon"></div>
          <h3>Your shelf is quiet.</h3>
          <p>Add a series, film or book you love - or one you want to start. It will live here with your progress and notes.</p>
          <a class="btn btn-ghost btn-sm" href="#/discover">Browse the catalogue</a>
        </div>` : filtered.length === 0 ? `<div class="empty-state">
          <div class="empty-moon"></div>
          <h3>Nothing in this tab yet.</h3>
          <p>Stories you save with this status will appear here.</p>
        </div>` : `<div class="library-list">${filtered.map(({ item, entry }) => libraryRow(item, entry)).join("")}</div>`}

        ${savedCollections.length ? `<div class="my-section">
          <h2 class="my-section-title">Saved collections</h2>
          <div class="saved-collections">${savedCollections.map((c) => `<a class="chip" href="#/collection/${c.id}">${esc(c.title)} →</a>`).join("")}</div>
        </div>` : ""}

        <div class="my-section">
          <h2 class="my-section-title">Your collections</h2>
          ${prefs.customCollections.length
            ? prefs.customCollections.map((c) => `<details class="panel" style="margin-bottom:10px">
                <summary class="text-btn" style="cursor:pointer">${esc(c.name)} · ${c.titleIds.length} ${c.titleIds.length === 1 ? "story" : "stories"}</summary>
                ${c.description ? `<p class="fine" style="margin-top:8px">${esc(c.description)}</p>` : ""}
                ${c.titleIds.length
                  ? `<div class="poster-grid" style="margin-top:12px;grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${collectionEntries(c).map(collectionEntryCard).join("")}</div>`
                  : `<p class="shelf-empty" style="margin-top:10px">Empty for now - add a story from its detail page.</p>`}
                <button type="button" class="btn btn-danger btn-sm" data-action="delete-collection" data-collection="${c.id}"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg> Delete collection</button>
              </details>`).join("")
            : `<p class="shelf-empty">No collections of your own yet - make one to group a mood, a pairing or a rewatch list.</p>`}
          <div class="hero-actions" style="margin-top:12px">
            <a class="btn btn-ghost btn-sm" href="#/collections?new=1">+ New collection</a>
            <a class="btn btn-ghost btn-sm" href="#/collections">View collections →</a>
          </div>
        </div>
      </div>
    </section>`;
  }

  /* -------------------------------------------------------
     Memory Wall
     ------------------------------------------------------- */
  let editingMemoryId = null;
  let memoryCalendar = null;

  function initMemoryCalendar() {
    const root = document.querySelector("[data-calendar]");
    if (!root) return;
    const input = document.getElementById("mem-date");
    const grid = root.querySelector("[data-calendar-grid]");
    const title = root.querySelector("[data-calendar-title]");
    const label = root.querySelector("[data-calendar-label]");
    if (!input || !grid) return;
    const parse = (isoValue) => {
      const m = String(isoValue || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
    };
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    let view = (() => { const d = parse(input.value); return new Date(d.getFullYear(), d.getMonth(), 1); })();

    // Round year picker: rotate the dial to change the year.
    const dial = root.querySelector("[data-year-dial]");
    const ring = root.querySelector("[data-year-dial-ring]");
    const ticks = root.querySelector("[data-year-dial-ticks]");
    const dialYearEl = root.querySelector("[data-year-dial-year]");
    let dialYear = view.getFullYear();

    function setDialYear(year) {
      dialYear = Math.min(2100, Math.max(1900, Math.round(year)));
      if (dialYearEl) dialYearEl.textContent = dialYear;
      if (ring) ring.setAttribute("aria-valuenow", dialYear);
      if (ticks) ticks.style.transform = `rotate(${dialYear * 30}deg)`;
      view = new Date(dialYear, view.getMonth(), 1);
      render();
    }

    const angleAt = (e) => {
      const rect = ring.getBoundingClientRect();
      return Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2)) * 180 / Math.PI;
    };
    let drag = null;
    ring?.addEventListener("pointerdown", (e) => {
      drag = { angle: angleAt(e), year: dialYear };
      try { ring.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      if (ticks) ticks.style.transition = "none";
    });
    ring?.addEventListener("pointermove", (e) => {
      if (!drag) return;
      let delta = angleAt(e) - drag.angle;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      setDialYear(drag.year + Math.round(delta / 30));
    });
    const endDrag = () => {
      if (!drag) return;
      drag = null;
      if (ticks) ticks.style.transition = "";
    };
    ring?.addEventListener("pointerup", endDrag);
    ring?.addEventListener("pointercancel", endDrag);
    ring?.addEventListener("wheel", (e) => {
      e.preventDefault();
      setDialYear(dialYear + (e.deltaY > 0 ? -1 : 1));
    }, { passive: false });
    ring?.addEventListener("keydown", (e) => {
      const delta = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
      if (!delta) return;
      e.preventDefault();
      setDialYear(dialYear + delta);
    });

    function render() {
      const selected = parse(input.value);
      const today = new Date();
      const first = new Date(view.getFullYear(), view.getMonth(), 1);
      const offset = (first.getDay() + 6) % 7; // Monday first
      const total = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      const cells = [];
      for (let i = 0; i < offset; i++) cells.push(`<span class="calendar-day is-out" aria-hidden="true"></span>`);
      for (let day = 1; day <= total; day++) {
        const date = new Date(view.getFullYear(), view.getMonth(), day);
        const isSelected = date.toDateString() === selected.toDateString();
        const isToday = date.toDateString() === today.toDateString();
        cells.push(`<button class="calendar-day${isSelected ? " is-selected" : ""}${isToday ? " is-today" : ""}" type="button" data-calendar-day="${iso(date)}" aria-pressed="${isSelected}" aria-label="${date.toDateString()}">${day}</button>`);
      }
      grid.innerHTML = cells.join("");
      if (title) title.textContent = view.toLocaleDateString(undefined, { month: "long", year: "numeric" });
      if (label) label.textContent = selected.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    }

    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-calendar-title]")) {
        const picking = root.classList.toggle("is-picking-year");
        if (dial) dial.hidden = !picking;
        if (picking) {
          dialYear = view.getFullYear();
          setDialYear(dialYear);
          ring?.focus();
        }
        return;
      }
      const step = e.target.closest("[data-year-step]");
      if (step) {
        setDialYear(dialYear + Number(step.dataset.yearStep));
        return;
      }
      const nav = e.target.closest("[data-calendar-nav]");
      if (nav) {
        view = new Date(view.getFullYear(), view.getMonth() + Number(nav.dataset.calendarNav), 1);
        render();
        return;
      }
      if (e.target.closest("[data-calendar-today]")) {
        const now = new Date();
        input.value = iso(now);
        view = new Date(now.getFullYear(), now.getMonth(), 1);
        render();
        return;
      }
      const day = e.target.closest("[data-calendar-day]");
      if (day) {
        input.value = day.dataset.calendarDay;
        render();
      }
    });

    root.addEventListener("keydown", (e) => {
      const day = e.target.closest("[data-calendar-day]");
      if (!day) return;
      const delta = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" ? -7 : e.key === "ArrowDown" ? 7 : 0;
      if (!delta) return;
      e.preventDefault();
      const days = [...grid.querySelectorAll("[data-calendar-day]")];
      days[days.indexOf(day) + delta]?.focus();
    });

    memoryCalendar = {
      render,
      setDate(value) {
        input.value = value;
        const d = parse(value);
        view = new Date(d.getFullYear(), d.getMonth(), 1);
        render();
      }
    };
    render();
  }

  function polaroid(m) {
    const item = byId.get(m.titleId);
    if (!item) return "";
    const theme = coverTheme(item);
    const img = IMAGES[item.id] || {};
    const photo = img.poster || img.cover;
    return `<figure class="polaroid" style="--pol-accent:${theme.pal[2]};--pol-bg:${theme.pal[1]}">
      <button type="button" class="polaroid-edit" data-action="edit-memory" data-mem="${esc(m.id)}" aria-label="Edit memory">✎</button>
      <button type="button" class="polaroid-delete" data-action="delete-memory" data-mem="${esc(m.id)}" aria-label="Delete memory">×</button>
      <div class="polaroid-art" style="--pol-accent:${theme.pal[2]}">
        ${photo ? `<img class="polaroid-img" src="${esc(photo)}" alt="" loading="lazy">` : ""}
        <span class="polaroid-type">${typeLabel(item)}${item.bl ? " · BL" : ""}</span>
        <span class="polaroid-drama">${esc(item.title)}</span>
      </div>
      <blockquote class="polaroid-note">“${esc(m.note)}”</blockquote>
      <figcaption class="polaroid-foot">
        <span>
          <span class="polaroid-title">${esc(item.title)}</span>
          ${m.tag ? `<span class="polaroid-tag">${esc(m.tag)}</span>` : ""}
        </span>
        <span class="polaroid-date">${esc(m.date)}</span>
      </figcaption>
    </figure>`;
  }

  function pageMemory() {
    const today = new Date().toISOString().slice(0, 10);
    return `<header class="memory-head">
      <div class="container">
        <p class="eyebrow">The Memory Wall</p>
        <h1 class="display">The stories that stayed.</h1>
        <p class="lede">A scrapbook for scenes, lines and feelings you do not want to forget. Everything stays in this browser.</p>
      </div>
    </header>
    <div class="container memory-layout">
      <section aria-label="Pinned memories">
        ${memories.length ? `<div class="memory-wall">${memories.map(polaroid).join("")}</div>` : `<div class="empty-state">
          <div class="empty-moon"></div>
          <h3>The wall is empty - for now.</h3>
          <p>Pin your first memory: a scene that wrecked you, a line you keep repeating, or the comfort show you return to.</p>
        </div>`}
      </section>
      <aside class="memory-form" aria-labelledby="mem-form-h">
        <h2 id="mem-form-h">Add a memory</h2>
        <p>One story, one line, one little keepsake.</p>
        <div class="form-stack">
          <div class="field">
            <label for="mem-title">Story</label>
            <select id="mem-title" class="select">
              <option value="">Choose a story…</option>
              ${TITLES.map((t) => `<option value="${t.id}">${esc(t.title)} · ${typeLabel(t)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="mem-note">What stayed with you?</label>
            <textarea id="mem-note" class="textarea" rows="4" maxlength="220" placeholder="A scene, a line, a feeling…"></textarea>
          </div>
          <div class="field">
            <label for="mem-tag">Tag (optional)</label>
            <input id="mem-tag" class="input" maxlength="24" placeholder="comfort, rewatch, OST…">
          </div>
          <div class="field">
            <label for="mem-date">Date</label>
            <input id="mem-date" type="hidden" value="${today}">
            <div class="calendar" data-calendar>
              <div class="calendar-head">
                <button class="calendar-nav" type="button" data-calendar-nav="-1" aria-label="Previous month">‹</button>
                <button class="calendar-title" type="button" data-calendar-title aria-live="polite" aria-label="Choose a year"></button>
                <button class="calendar-nav" type="button" data-calendar-nav="1" aria-label="Next month">›</button>
              </div>
              <div class="year-dial" data-year-dial hidden>
                <div class="year-dial-ring" data-year-dial-ring tabindex="0" role="slider" aria-label="Year" aria-valuemin="1900" aria-valuemax="2100" aria-valuenow="2026">
                  <div class="year-dial-ticks" data-year-dial-ticks></div>
                  <div class="year-dial-center">
                    <button class="year-dial-step" type="button" data-year-step="-1" aria-label="Previous year">−</button>
                    <span class="year-dial-year" data-year-dial-year>2026</span>
                    <button class="year-dial-step" type="button" data-year-step="1" aria-label="Next year">+</button>
                  </div>
                </div>
                <p class="fine" style="text-align:center;margin:0">Drag around the circle, scroll, or use the arrows.</p>
              </div>
              <div class="calendar-weekdays" aria-hidden="true">
                ${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => `<span>${d}</span>`).join("")}
              </div>
              <div class="calendar-grid" data-calendar-grid role="grid" aria-label="Choose a date"></div>
              <div class="calendar-foot">
                <button class="text-btn" type="button" data-calendar-today>Today</button>
                <span class="fine" data-calendar-label></span>
              </div>
            </div>
          </div>
          <button type="button" class="btn btn-solid" data-action="add-memory">Pin it to the wall</button>
          <button type="button" class="btn btn-ghost" data-action="cancel-memory-edit" id="mem-cancel" hidden>Cancel edit</button>
        </div>
      </aside>
    </div>`;
  }

  /* -------------------------------------------------------
     Scan / search
     ------------------------------------------------------- */
  let scanSession = null;

  function stopScan() {
    if (scanSession) {
      scanSession.active = false;
      try { scanSession.stream.getTracks().forEach((t) => t.stop()); } catch (err) { /* ignore */ }
      const video = document.getElementById("scan-video");
      if (video) video.srcObject = null;
      scanSession = null;
    }
    const frame = document.getElementById("camera-frame");
    if (frame) frame.classList.remove("is-scanning");
    const hint = document.getElementById("camera-hint");
    if (hint) hint.hidden = true;
    const start = $('[data-action="start-scan"]');
    const stop = $('[data-action="stop-scan"]');
    if (start) start.hidden = false;
    if (stop) stop.hidden = true;
  }

  async function startScan() {
    if (!("BarcodeDetector" in window)) {
      toast("This browser cannot scan barcodes. Type the ISBN instead.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast("Camera access is not available here. Type the ISBN instead.");
      return;
    }
    const video = document.getElementById("scan-video");
    if (!video) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      video.srcObject = stream;
      await video.play();
      scanSession = { stream, active: true };
      const frame = document.getElementById("camera-frame");
      if (frame) frame.classList.add("is-scanning");
      const hint = document.getElementById("camera-hint");
      if (hint) hint.hidden = false;
      const start = $('[data-action="start-scan"]');
      const stop = $('[data-action="stop-scan"]');
      if (start) start.hidden = true;
      if (stop) stop.hidden = false;
      const detector = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
      const loop = async () => {
        if (!scanSession || !scanSession.active) return;
        try {
          const codes = await detector.detect(video);
          if (codes.length) {
            const values = codes.map((c) => c.rawValue);
            const isbn = values.find((v) => /^97[89]\d{10}$/.test(v)) || values[0];
            stopScan();
            const input = document.getElementById("isbn-input");
            if (input) input.value = isbn;
            lookupIsbn(isbn);
            return;
          }
        } catch (err) { /* keep scanning */ }
        setTimeout(loop, 450);
      };
      loop();
    } catch (err) {
      toast("Camera access was refused or is unavailable.");
      stopScan();
    }
  }

  async function lookupIsbn(raw) {
    const isbn = String(raw || "").replace(/[^0-9Xx]/g, "");
    const out = document.getElementById("scan-result");
    if (!out) return;
    if (!/^(?:\d{9}[\dXx]|\d{13})$/.test(isbn)) {
      out.innerHTML = `<p class="notice">That does not look like an ISBN-10 or ISBN-13. Check the number printed with the barcode.</p>`;
      return;
    }
    out.innerHTML = `<div class="scan-result-card">
      <div class="skeleton" style="width:62px;aspect-ratio:2/3"></div>
      <div style="flex:1">
        <div class="skeleton skeleton-line w-60"></div>
        <div class="skeleton skeleton-line w-40"></div>
        <div class="skeleton skeleton-line"></div>
      </div>
    </div>`;
    try {
      const res = await fetch(`https://openlibrary.org/search.json?isbn=${enc(isbn)}&limit=1&fields=title,author_name,first_publish_year,key,cover_i`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const doc = (data.docs || [])[0];
      if (!out.isConnected) return;
      if (!doc) {
        out.innerHTML = `<p class="notice notice--muted">No book was found for ISBN ${esc(isbn)}. Try searching the title in the catalogue instead.</p>`;
        return;
      }
      const cover = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : "";
      out.innerHTML = `<article class="scan-result-card">
        ${cover ? `<img src="${cover}" alt="Cover of ${esc(doc.title)}" loading="lazy">` : ""}
        <div style="min-width:0">
          <h3>${esc(doc.title)}</h3>
          <p class="fine">${esc((doc.author_name || []).slice(0, 2).join(", ") || "Author not listed")}${doc.first_publish_year ? ` · ${doc.first_publish_year}` : ""} · ISBN ${esc(isbn)}</p>
          <div class="scan-result-links">
            <a href="https://openlibrary.org/isbn/${enc(isbn)}" target="_blank" rel="noopener noreferrer">Open the edition ↗</a>
            <a href="https://www.goodreads.com/search?q=${enc(doc.title)}" target="_blank" rel="noopener noreferrer">Goodreads ↗</a>
            <button type="button" class="chip" data-action="search-catalogue" data-query="${esc(doc.title)}">Search in Show Stopper</button>
          </div>
        </div>
      </article>`;
      const img = out.querySelector("img");
      if (img) img.addEventListener("error", () => img.remove());
    } catch (err) {
      if (!out.isConnected) return;
      out.innerHTML = `<p class="notice">Could not look up that ISBN. Check your internet connection, or search the title in the catalogue.</p>`;
    }
  }

  function scanRow(t) {
    return `<a class="scan-result-row" href="#/title/${t.id}">
      ${miniArt(t)}
      <span class="scan-result-info"><strong>${esc(t.title)}</strong><small>${typeLabel(t)} · ${esc(t.country)}${t.year ? ` · ${t.year}` : ""}${t.bl ? " · BL" : ""}${t.book ? ` · ${esc(t.book.status)}` : ""}</small></span>
      <span class="scan-result-arrow">→</span>
    </a>`;
  }

  function renderScanSearch(q) {
    const box = document.getElementById("scan-search-results");
    if (!box) return;
    const term = q.trim();
    if (!term) {
      box.innerHTML = `<p class="fine">Type a title, actor, author or genre. Results appear instantly from the catalogue.</p>`;
      return;
    }
    const matches = TITLES.filter((t) => matchesQuery(t, term)).slice(0, 8);
    box.innerHTML = matches.length
      ? matches.map(scanRow).join("")
      : `<p class="fine">Nothing matches “${esc(term)}” in this demo catalogue. Try a shorter title, or a genre like Romance.</p>`;
  }

  function pageScan() {
    return ;
  }

  /* -------------------------------------------------------
     Actor, pairing and profile pages
     ------------------------------------------------------- */
  function pageActor(name) {
    const actor = ACTORS.get(name);
    if (!actor) return pageNotFound("That performer is not in this catalogue yet.");
    const works = actor.works.map((w) => ({ item: byId.get(w.titleId), role: w.role })).filter((w) => w.item);
    const pairs = pairingsForActor(name);
    return `<header class="page-head">
      <div class="container">
        <p class="eyebrow">Performer</p>
        <div class="actor-head">
          <span class="avatar" style="${avatarVars(name)}" aria-hidden="true">${esc(initials(name))}</span>
          <div>
            <h1>${esc(name)}</h1>
            <p class="lede">${works.length} ${works.length === 1 ? "credit" : "credits"} in this catalogue${actor.countries.size ? ` · ${esc([...actor.countries].join(", "))}` : ""}. Only on-screen roles are listed; no private information is included.</p>
          </div>
        </div>
      </div>
    </header>
    <section class="section" style="padding-top:0" aria-label="Filmography">
      <div class="container">
        <div class="library-list">
          ${works.map(({ item, role }) => `<article class="library-row">
            <a href="#/title/${item.id}" aria-hidden="true" tabindex="-1">${coverHTML(item, { small: true })}</a>
            <div class="library-info">
              <h3><a href="#/title/${item.id}">${esc(item.title)}</a></h3>
              <p class="library-meta">as ${esc(role)} · ${typeLabel(item)} · ${esc(item.country)}${item.year ? ` · ${item.year}` : ""}${item.bl ? " · BL" : ""}</p>
            </div>
            <div class="library-actions"><a class="btn btn-quiet btn-sm" href="#/title/${item.id}">Open →</a></div>
          </article>`).join("")}
        </div>
        ${pairs.length ? `<div class="my-section"><h2 class="my-section-title">On-screen pairings</h2><div class="pairing-rail">${pairs.map(pairingCard).join("")}</div></div>` : ""}
      </div>
    </section>`;
  }

  function pagePairing(id) {
    const pair = PAIRING_BY_ID.get(id);
    if (!pair) return pageNotFound("That pairing is not in this catalogue.");
    const entries = pair.entries.map((e) => ({ item: byId.get(e.titleId), characters: e.characters })).filter((e) => e.item);
    const related = [...new Set(pair.actors.flatMap((name) => (ACTORS.get(name)?.works || []).map((w) => w.titleId)))];
    return `<header class="page-head">
      <div class="container">
        <p class="eyebrow">On-screen pairing</p>
        <div class="pairing-hero" aria-hidden="true">
          ${pairingAvatar(pair, 0)}${pairingAvatar(pair, 1)}
        </div>
        <h1>${esc(pair.actors[0])} &amp; ${esc(pair.actors[1])}</h1>
        <p class="lede">Fictional characters and the performers who played them. This page does not describe the actors' private lives or imply a real relationship.</p>
      </div>
    </header>
    <section class="section" style="padding-top:0"><div class="container">
      ${entries.map(({ item, characters }) => `<div class="detail-hero" style="--detail-accent:${coverTheme(item).pal[2]};margin-bottom:18px">
        <div class="detail-cover">${coverHTML(item, { large: true })}</div>
        <div class="detail-info">
          <h2 class="detail-title" style="font-size:clamp(2rem,1.6rem+2vw,3.2rem)"><a href="#/title/${item.id}">${esc(item.title)}</a></h2>
          <p class="detail-original">${esc(characters.join(" & "))}</p>
          <p class="detail-synopsis">${esc(item.synopsis || "")}</p>
          <a class="btn btn-ghost btn-sm" href="#/title/${item.id}">Open the story</a>
        </div>
      </div>`).join("")}
      <section class="my-section" aria-labelledby="pair-related">
        <h2 class="my-section-title" id="pair-related">Other work featuring either performer</h2>
        <div class="poster-grid">${related.map((tid) => byId.get(tid)).filter(Boolean).map((t) => titleCard(t)).join("")}</div>
      </section>
    </div></section>`;
  }

  function pageProfile() {
    const user = currentUser || { username: "Guest", email: "" };
    return `<header class="page-head"><div class="container">
      <p class="eyebrow">Profile</p>
      <h1>Your account.</h1>
      <p class="lede">Signed in to Show Stopper.</p>
    </div></header>
    <div class="container profile-grid" style="padding-bottom:70px">
      <section class="profile-card" aria-labelledby="profile-account">
        <h2 id="profile-account">Account</h2>
        <div class="profile-head">
          <span class="avatar avatar--lg" style="${avatarVars(user.username)}" aria-hidden="true">${esc(initials(user.username))}</span>
          <div>
            <strong style="display:block;font-size:19px">${esc(user.username)}</strong>
            <span class="fine">${esc(user.email || "")}</span>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" type="button" data-action="logout" style="margin-top:18px">Sign out</button>
      </section>
      <section class="profile-card" aria-labelledby="profile-space">
        <h2 id="profile-space">Your space</h2>
        <p class="fine">Everything you have gathered, in one place.</p>
        <div class="hero-actions" style="margin-top:6px">
          <a class="btn btn-ghost btn-sm" href="#/my">My Universe</a>
          <a class="btn btn-ghost btn-sm" href="#/memory">Memory Wall</a>
          <a class="btn btn-ghost btn-sm" href="#/collections">Collections</a>
        </div>
      </section>
    </div>`;
  }

  function pageContact() {
    return `<div class="container notice-page">
      <p class="eyebrow">Contact</p>
      <h1>Say hello.</h1>
      <p class="lede">Show Stopper doesn't run a support inbox. If you're working on this project, add your contact details here or in the deployment configuration.</p>
      <a class="btn btn-ghost" href="#/about">About Show Stopper</a>
    </div>`;
  }

  function pagePrivacy() {
    return `<div class="container notice-page">
      <p class="eyebrow">Privacy</p>
      <h1>Your shelf stays yours.</h1>
      <p class="lede">Show Stopper keeps your watchlist, progress, ratings, notes, memories and saved collections on this device. There is no analytics or third-party tracking.</p>
      <div class="about-note">Clearing your browser data, using a private window, or pressing <strong>Reset local data</strong> on the profile page removes what you have saved. Nothing can be recovered from us because we never receive it.</div>
      <p class="muted" style="font-size:13px">External links - such as streaming-platform searches - are governed by those sites' own privacy policies once you follow them.</p>
      <a class="btn btn-ghost" href="#/profile">Open profile settings</a>
    </div>`;
  }

  function pageTerms() {
    return `<div class="container notice-page">
      <p class="eyebrow">Terms</p>
      <h1>A demo, offered as-is.</h1>
      <p class="lede">Show Stopper is a demonstration project. Catalogue metadata is curated for illustration; streaming availability is indicative and changes by region and licence.</p>
      <div class="about-note">No warranty is made about accuracy or availability. Always verify a title, platform or book status with the official source before relying on it.</div>
      <p class="muted" style="font-size:13px">Titles, names and trademarks belong to their respective owners.</p>
      <a class="btn btn-ghost" href="#/about">Read about the data</a>
    </div>`;
  }

  /* -------------------------------------------------------
     About / data sources
     ------------------------------------------------------- */
  function pageAbout() {
    return `<div class="container notice-page">
      <p class="eyebrow">About</p>
      <h1>Stories worth stopping for.</h1>
      <p class="lede">Show Stopper is a discovery space for K-dramas, C-dramas, Thai dramas, Japanese dramas, Boys' Love and the books beside them.</p>

      <p style="margin-top:22px"><a class="btn btn-ghost" href="#/discover">Back to discovering</a></p>
    </div>`;
  }

  /* -------------------------------------------------------
     404
     ------------------------------------------------------- */
  function pageNotFound(message) {
    return `<div class="container notice-page">
      <p class="error-code">404</p>
      <h1>This page slipped out of the frame.</h1>
      <p class="lede">${esc(message || "The link may be old, or the story may not be in this catalogue yet.")}</p>
      <div class="hero-actions" style="margin-top:22px">
        <a class="btn btn-solid" href="#/">Back home</a>
        <a class="btn btn-ghost" href="#/discover">Discover stories</a>
      </div>
    </div>`;
  }

  /* -------------------------------------------------------
     Search overlay
     ------------------------------------------------------- */
  const searchOverlay = () => document.getElementById("search-overlay");
  const searchInput = () => document.getElementById("global-search");

  function openSearch() {
    const overlay = searchOverlay();
    const input = searchInput();
    if (!overlay || !input) return;
    closeMenu(false);
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    input.value = "";
    searchRemoteSeq += 1;
    searchRemotePending = false;
    searchRemoteItems = new Map();
    if (searchAbort) searchAbort.abort();
    renderSearchResults("");
    setTimeout(() => input.focus(), 20);
  }

  function closeSearch(restoreFocus = true) {
    const overlay = searchOverlay();
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.style.overflow = "";
    if (restoreFocus) $('[data-action="open-search"]')?.focus();
  }

  function searchGroup(label, items) {
    if (!items.length) return "";
    return `<div class="search-group"><h3>${esc(label)}</h3>${items.map(searchItem).join("")}</div>`;
  }

  function searchItem(t) {
    const meta = [typeLabel(t), t.country, t.year, t.bl ? "BL" : "", (t.book && t.book.status) || ""].filter(Boolean).join(" · ");
    return `<button type="button" class="search-item" data-action="go" data-href="#/title/${t.id}">
      ${miniArt(t)}
      <span class="search-item-info">
        <strong>${esc(t.title)}</strong>
        <small>${esc(meta)}</small>
      </span>
    </button>`;
  }

  function renderSearchResults(query, remoteItems) {
    const box = document.getElementById("search-results");
    if (!box) return;
    const term = String(query || "").trim();
    if (remoteItems) {
      searchRemoteItems = new Map(remoteItems.map((r) => [r.key, r]));
      rememberLiveRecords(remoteItems.map((r) => ({ ...r, poster: r.image })));
    }
    if (!term) {
      const quick = [
        ["K-Dramas", "#/universe/kdrama"],
        ["C-Dramas", "#/universe/cdrama"],
        ["Thai", "#/universe/thai"],
        ["BL", "#/universe/bl"],
        ["Books", "#/reading-room"],
        ["Romance", "#/genre/Romance"],
        ["Comfort", "#/moods?mood=comfort"]
      ];
      box.innerHTML = `<div class="search-quick">
          ${quick.map(([label, href]) => `<button type="button" class="chip" data-action="go" data-href="${href}">${esc(label)}</button>`).join("")}
        </div>
        ${searchGroup("Trending now", TITLES.filter((t) => t.trending).slice(0, 4))}`;
      return;
    }
    const matches = TITLES.filter((t) => matchesQuery(t, term));
    const shows = matches.filter((t) => t.type !== "book").slice(0, 5);
    const books = matches.filter((t) => t.type === "book").slice(0, 5);
    const actors = [...ACTORS.values()].filter((a) => norm(a.name).includes(norm(term))).slice(0, 4);
    const collections = COLLECTIONS.filter((c) => norm(`${c.title} ${c.description}`).includes(norm(term))).slice(0, 3);
    const remote = [...searchRemoteItems.values()];
    if (!matches.length && !collections.length && !actors.length && !remote.length) {
      box.innerHTML = `<div class="search-empty">
        <span class="serif">Nothing found for “${esc(term)}”.</span>
        ${searchRemotePending ? "Searching for more matches…" : "Try a shorter title, an actor, an author or a genre."}
      </div>`;
      return;
    }
    box.innerHTML = `
      ${searchGroup("Series & films", shows)}
      ${searchGroup("Books", books)}
      ${actors.length ? `<div class="search-group"><h3>Performers</h3>${actors.map((a) => `<button type="button" class="search-item" data-action="go" data-href="#/actor/${enc(a.name)}">
        <span class="mini-art" style="--m1:#4A3A55;--m2:#23232F">${esc(initials(a.name))}</span>
        <span class="search-item-info"><strong>${esc(a.name)}</strong><small>Performer · ${a.works.length} ${a.works.length === 1 ? "credit" : "credits"}</small></span>
      </button>`).join("")}</div>` : ""}
      ${collections.length ? `<div class="search-group"><h3>Collections</h3>${collections.map((c) => `<button type="button" class="search-item" data-action="go" data-href="#/collection/${c.id}">
        <span class="mini-art" style="--m1:${c.accent};--m2:#23232F">C</span>
        <span class="search-item-info"><strong>${esc(c.title)}</strong><small>Collection · ${c.titleIds.length} stories</small></span>
      </button>`).join("")}</div>` : ""}
      ${remote.length
        ? `<div class="search-group"><h3>More matches</h3>${remote.slice(0, 8).map(remoteSearchItemHTML).join("")}</div>`
        : searchRemotePending
          ? `<div class="search-group"><h3>More matches</h3><p class="fine" style="padding:2px 12px">Searching…</p></div>`
          : ""}`;
  }

  /* -------------------------------------------------------
     Mobile menu
     ------------------------------------------------------- */
  function openMenu() {
    const menu = document.getElementById("mobile-menu");
    const btn = $(".menu-btn");
    if (!menu || !btn) return;
    closeSearch(false);
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeMenu(restoreFocus = true) {
    const menu = document.getElementById("mobile-menu");
    const btn = $(".menu-btn");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      if (restoreFocus) btn.focus();
    }
    document.body.style.overflow = "";
  }

  /* -------------------------------------------------------
     Router
     ------------------------------------------------------- */
  function getRoute() {
    const raw = location.hash.replace(/^#/, "");
    const [path, query = ""] = raw.split("?");
    return {
      segments: path.split("/").filter(Boolean).map((segment) => {
        try { return decodeURIComponent(segment); } catch (err) { return segment; }
      }),
      params: new URLSearchParams(query)
    };
  }

  let currentIsHome = true;

  function updateHeaderState() {
    const header = document.getElementById("site-header");
    if (!header) return;
    header.classList.toggle("is-scrolled", !currentIsHome || window.scrollY > 30);
  }

  function setActiveChrome(navKey, dockKey = navKey) {
    $$("[data-nav]").forEach((a) => a.classList.toggle("is-active", a.dataset.nav === navKey));
    $$("[data-dock]").forEach((a) => a.classList.toggle("is-active", a.dataset.dock === dockKey));
  }

  function render(opts = {}) {
    const keepScroll = opts.keepScroll;
    const y = window.scrollY;

    stopScan();
    closeSearch(false);
    closeMenu(false);
    document.querySelector(".nav-dropdown")?.removeAttribute("open");

    const { segments, params } = getRoute();
    const [first, second] = segments;
    const app = document.getElementById("app");
    if (!app) return;

    let html = "";
    let title = "Show Stopper · Where every story leaves something behind";
    let navKey = "home";
    currentIsHome = !first;

    if (!first) {
      html = pageHome();
      navKey = "home";
    } else if (first === "discover") {
      // Discover is the live search page: thin search bar, movies below.
      html = pageLiveSearch(params);
      title = "Live catalogue · Show Stopper";
      navKey = "discover";
    } else if (first === "universe") {
      html = pageUniverse(second);
      title = `${UNIVERSES[second]?.cardTitle || "Universe"} · Show Stopper`;
      navKey = UNIVERSES[second] ? second : "discover";
    } else if (first === "book") {
      html = pageBookDetail(second || "");
      title = "Book details · Show Stopper";
      navKey = "books";
    } else if (first === "title") {
      const item = byId.get(second);
      html = item ? pageTitlePage(second) : pageNotFound();
      title = item ? `${item.title} · Show Stopper` : "Not found · Show Stopper";
      navKey = "discover";
    } else if (first === "collections") {
      html = pageCollections(params);
      title = "Collections · Show Stopper";
      navKey = "collections";
    } else if (first === "reading-room") {
      html = pageReadingRoom(params, segments.slice(1));
      title = "Graphic Novels · Show Stopper";
      navKey = "books";
    } else if (first === "fiction") {
      html = pageFictionBooks();
      title = "Books · Show Stopper";
      navKey = "fiction";
    } else if (first === "genre") {
      html = pageGenre(second);
      title = `${second || "Genre"} · Show Stopper`;
      navKey = "discover";
    } else if (first === "live") {
      html = pageLiveSearch(params);
      title = "Live catalogue · Show Stopper";
      navKey = "discover";
    } else if (first === "collection") {
      const c = COLLECTIONS.find((x) => x.id === second) || (prefs.customCollections || []).find((x) => x.id === second);
      html = c ? pageCollection(second) : pageNotFound();
      title = c ? `${c.title || c.name} · Show Stopper` : "Not found · Show Stopper";
      navKey = "collections";
    } else if (first === "moods") {
      html = pageMoods(params);
      title = "Mood finder · Show Stopper";
      navKey = "discover";
    } else if (first === "my") {
      html = pageMy(params);
      title = "My Universe · Show Stopper";
      navKey = "my";
    } else if (first === "memory") {
      html = pageMemory();
      title = "Memory Wall · Show Stopper";
      navKey = "my";
    } else if (first === "actor") {
      html = pageActor(second);
      title = second ? `${second} · Show Stopper` : "Performer · Show Stopper";
      navKey = "discover";
    } else if (first === "pairing") {
      html = pagePairing(second);
      title = "On-screen pairing · Show Stopper";
      navKey = "bl";
    } else if (first === "profile") {
      html = pageProfile();
      title = "Profile & settings · Show Stopper";
      navKey = "my";
    } else if (first === "contact") {
      html = pageContact();
      title = "Contact · Show Stopper";
      navKey = "";
    } else if (first === "privacy") {
      html = pagePrivacy();
      title = "Privacy · Show Stopper";
      navKey = "";
    } else if (first === "terms") {
      html = pageTerms();
      title = "Terms · Show Stopper";
      navKey = "";
    } else if (first === "scan") {
      html = pageScan();
      title = "Scan / search · Show Stopper";
      navKey = "scan";
    } else if (first === "about") {
      html = pageAbout();
      title = "About · Show Stopper";
      navKey = "";
    } else {
      html = pageNotFound();
      title = "Not found · Show Stopper";
      navKey = "";
    }

    app.innerHTML = html;
    if (first === "discover" || first === "live") initLiveSearch();
    initRails();
    if (first === "reading-room") applyBookFilters(document.querySelector("[data-book-library]"));
    if (first === "reading-room") initReadingRoomMal();
    if (first === "fiction") initFictionBooks();
    if (first === "genre") initGenrePage(second);
    if (first === "title") initTitlePage(second);
    if (first === "memory") initMemoryCalendar();
    if (first === "book") initBookPage(second);
    if (first === "universe") initUniverseLive(second);
    document.title = title;
    const dockKey = first === "my" && params.get("tab") === "plan" ? "watchlist" : navKey;
    setActiveChrome(navKey, dockKey);
    updateHeaderState();
    if (keepScroll) window.scrollTo(0, y);
    else window.scrollTo(0, 0);
  }

  function rerenderKeepScroll() {
    render({ keepScroll: true });
  }

  function navigate(href) {
    const target = href.startsWith("#") ? href : `#${href}`;
    closeSearch(false);
    closeMenu(false);
    if (location.hash === target) render();
    else location.hash = target;
  }

  /* -------------------------------------------------------
     Event handling
     ------------------------------------------------------- */
  document.addEventListener("click", async (e) => {
    const trigger = e.target.closest("[data-action]");
    if (!trigger) return;
    const action = trigger.dataset.action;

    switch (action) {
      case "hero-dot":
        updateHero(Number(trigger.dataset.index));
        break;
      case "go":
        navigate(trigger.dataset.href);
        break;
      case "open-tmdb-record":
        openTmdbRecord(trigger.dataset.key);
        break;
      case "open-search":
        openSearch();
        break;
      case "close-search":
        closeSearch();
        break;
      case "open-menu":
        openMenu();
        break;
      case "close-menu":
        closeMenu();
        break;
      case "rail": {
        const rail = document.getElementById(trigger.dataset.target);
        if (rail) rail.scrollBy({ left: Number(trigger.dataset.dir) * Math.min(520, rail.clientWidth * 0.85), behavior: "smooth" });
        break;
      }
      case "toggle-mood": {
        const id = trigger.dataset.mood;
        const params = new URLSearchParams(location.hash.split("?")[1] || "");
        const set = new Set((params.get("mood") || "").split(",").filter(Boolean));
        if (set.has(id)) set.delete(id); else set.add(id);
        if (set.size) params.set("mood", [...set].join(",")); else params.delete("mood");
        const qs = params.toString();
        location.hash = `/moods${qs ? `?${qs}` : ""}`;
        break;
      }
      case "toggle-bl":
        discoverState.bl = !discoverState.bl;
        syncDiscoverUrl();
        trigger.classList.toggle("is-active", discoverState.bl);
        trigger.setAttribute("aria-pressed", String(discoverState.bl));
        renderDiscoverResults();
        break;
      case "remove-book-filter": {
        const root = trigger.closest("[data-book-library]");
        const input = root ? root.querySelector(`[data-book-filter="${trigger.dataset.key}"]`) : null;
        if (input) input.value = "";
        applyBookFilters(root);
        break;
      }
      case "clear-book-filters": {
        const root = trigger.closest("[data-book-library]");
        if (root) root.querySelectorAll("[data-book-filter]").forEach((el) => { el.value = ""; });
        applyBookFilters(root);
        break;
      }
      case "toggle-book-save": {
        const id = trigger.dataset.id;
        const entry = library[id];
        const saved = !!entry && ["plan", "watching", "completed", "on-hold"].includes(entry.status);
        if (saved) { removeLibraryEntry(id); toast("Removed from your shelf"); }
        else { setLibraryEntry(id, { status: "plan" }); toast("Saved to your shelf"); }
        trigger.textContent = saved ? "Save to shelf" : "On your shelf";
        trigger.classList.toggle("is-saved", !saved);
        trigger.setAttribute("aria-pressed", String(!saved));
        break;
      }
      case "remove-filter": {
        const key = trigger.dataset.key;
        if (key === "bl") discoverState.bl = false;
        else if (key === "q") discoverState.q = "";
        else if (key === "type") discoverState.type = "all";
        else if (key === "universe") discoverState.universe = "all";
        else if (key === "country") discoverState.country = "all";
        else if (key === "lang") discoverState.lang = "all";
        else if (key === "genre") discoverState.genre = "all";
        else if (key === "mood") discoverState.mood = "all";
        else if (key === "episodes") discoverState.episodes = "all";
        else if (key === "status") discoverState.status = "all";
        syncDiscoverUrl();
        syncDiscoverControls();
        renderDiscoverResults();
        break;
      }
      case "clear-filters":
        discoverState = defaultFilters();
        syncDiscoverUrl();
        syncDiscoverControls();
        renderDiscoverResults();
        break;
      case "set-status":
        markStatus(trigger.dataset.id, trigger.dataset.status);
        toast(`Marked as ${shelfStatusLabel(trigger.dataset.status, byId.get(trigger.dataset.id))}`);
        rerenderKeepScroll();
        break;
      case "toggle-fav": {
        const id = trigger.dataset.id;
        const active = !!library[id]?.favourite;
        setLibraryEntry(id, { favourite: !active });
        toast(active ? "Removed from favourites" : "Added to favourites");
        rerenderKeepScroll();
        break;
      }
      case "open-rate": {
        const holder = trigger.closest(".library-rating");
        const target = byId.get(trigger.dataset.id);
        if (holder && target) {
          holder.innerHTML = starButtons(target, 0);
          holder.querySelector(".star-btn")?.focus();
        }
        break;
      }
      case "rate":
        setLibraryEntry(trigger.dataset.id, { rating: Number(trigger.dataset.value) });
        toast("Rating saved");
        rerenderKeepScroll();
        break;
      case "save-note": {
        const id = trigger.dataset.id;
        const noteEl = document.getElementById(`note-${id}`);
        setLibraryEntry(id, { note: noteEl ? noteEl.value.trim() : "" });
        toast("Note saved");
        rerenderKeepScroll();
        break;
      }
      case "remove-entry":
        if (!(await askConfirm({ title: "Remove this story?", message: "Its progress, rating and note will be deleted from your shelf.", confirmLabel: "Remove" }))) break;
        removeLibraryEntry(trigger.dataset.id);
        toast("Removed from your shelf");
        rerenderKeepScroll();
        break;
      case "my-tab": {
        const tab = trigger.dataset.tab;
        const target = tab === "all" ? "#/my" : `#/my?tab=${tab}`;
        navigate(target);
        break;
      }
      case "add-memory": {
        const titleId = document.getElementById("mem-title")?.value;
        const note = (document.getElementById("mem-note")?.value || "").trim();
        const tag = (document.getElementById("mem-tag")?.value || "").trim();
        const date = document.getElementById("mem-date")?.value || new Date().toISOString().slice(0, 10);
        if (!titleId || !note) { toast("Choose a story and write a line first."); return; }
        if (editingMemoryId) {
          const m = memories.find((x) => x.id === editingMemoryId);
          if (m) Object.assign(m, { titleId, note: note.slice(0, 220), tag: tag.slice(0, 24), date });
          save(LS.memories, memories);
          editingMemoryId = null;
          toast("Memory updated");
        } else {
          memories.unshift({
            id: `mem-${Date.now()}`,
            titleId,
            note: note.slice(0, 220),
            tag: tag.slice(0, 24),
            date,
            createdAt: Date.now()
          });
          save(LS.memories, memories);
          toast("Pinned to the Memory Wall");
        }
        rerenderKeepScroll();
        break;
      }
      case "delete-memory":
        if (!(await askConfirm({ title: "Delete this memory?", message: "This cannot be undone.", confirmLabel: "Delete" }))) break;
        memories = memories.filter((m) => m.id !== trigger.dataset.mem);
        save(LS.memories, memories);
        toast("Memory removed");
        rerenderKeepScroll();
        break;
      case "save-collection": {
        const id = trigger.dataset.collection;
        const idx = prefs.savedCollections.indexOf(id);
        if (idx >= 0) { prefs.savedCollections.splice(idx, 1); toast("Collection removed"); }
        else { prefs.savedCollections.push(id); toast("Collection saved to My Universe"); }
        save(LS.prefs, prefs);
        rerenderKeepScroll();
        break;
      }
      case "rail-scroll": {
        const shell = trigger.closest("[data-rail-shell]");
        const rail = shell?.querySelector("[data-rail]");
        if (!rail) break;
        const card = rail.firstElementChild;
        const step = card ? card.getBoundingClientRect().width + 14 : Math.round(rail.clientWidth * 0.8);
        rail.scrollBy({ left: Number(trigger.dataset.railDir || 1) * step, behavior: "smooth" });
        break;
      }
      case "focus-collection-search": {
        const input = document.querySelector("[data-collection-search]");
        input?.scrollIntoView({ behavior: "smooth", block: "center" });
        input?.focus();
        break;
      }
      case "edit-collection": {
        const panel = document.querySelector("[data-collection-edit]");
        if (panel) panel.hidden = !panel.hidden;
        break;
      }
      case "save-collection-meta": {
        const coll = prefs.customCollections.find((c) => c.id === trigger.dataset.collection);
        if (!coll) break;
        const name = (document.getElementById("edit-collection-name")?.value || "").trim();
        if (!name) { toast("Name the collection first."); break; }
        coll.name = name.slice(0, 60);
        coll.description = (document.getElementById("edit-collection-desc")?.value || "").trim().slice(0, 240);
        save(LS.prefs, prefs);
        toast("Collection updated");
        rerenderKeepScroll();
        break;
      }
      case "new-collection":
        location.hash = "#/collections?new=1";
        break;
      case "toggle-collection-menu": {
        const menu = document.querySelector(`[data-collection-menu="${trigger.dataset.id}"]`);
        if (!menu) break;
        menu.hidden = !menu.hidden;
        trigger.setAttribute("aria-expanded", String(!menu.hidden));
        break;
      }
      case "delete-collection": {
        const doomed = prefs.customCollections.find((c) => c.id === trigger.dataset.collection);
        if (!(await askConfirm({ title: "Delete this collection?", message: `“${doomed ? doomed.name : "This collection"}” will be removed. The stories inside stay in the catalogue.`, confirmLabel: "Confirm" }))) break;
        prefs.customCollections = prefs.customCollections.filter((c) => c.id !== trigger.dataset.collection);
        save(LS.prefs, prefs);
        toast("Collection removed");
        if (location.hash.startsWith("#/collection/")) location.hash = "#/collections";
        else rerenderKeepScroll();
        break;
      }
      case "add-to-collection": {
        const coll = prefs.customCollections.find((c) => c.id === trigger.dataset.collection);
        if (!coll) { toast("That collection no longer exists."); break; }
        if (!coll.titleIds.includes(trigger.dataset.id)) coll.titleIds.push(trigger.dataset.id);
        save(LS.prefs, prefs);
        toast(`Added to ${coll.name}`);
        rerenderKeepScroll();
        break;
      }
      case "share-collection": {
        const c = COLLECTIONS.find((x) => x.id === trigger.dataset.collection);
        if (!c) break;
        if (navigator.share) {
          navigator.share({ title: c.title, text: c.description, url: location.href }).catch(() => {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(location.href).then(() => toast("Link copied"), () => toast("Copy the address bar link to share"));
        } else {
          toast("Copy the address bar link to share");
        }
        break;
      }
      case "start-scan":
        startScan();
        break;
      case "stop-scan":
        stopScan();
        break;
      case "lookup-isbn": {
        const value = document.getElementById("isbn-input")?.value || "";
        lookupIsbn(value);
        break;
      }
      case "search-catalogue": {
        const q = trigger.dataset.query || "";
        const input = document.getElementById("scan-search-input");
        if (input) {
          input.value = q;
          renderScanSearch(q);
          input.focus();
          input.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        break;
      }
      case "expand-synopsis": {
        const el = document.getElementById(`synopsis-${trigger.dataset.id}`);
        if (!el) break;
        const clamped = el.classList.toggle("is-clamped");
        trigger.textContent = clamped ? "Read full synopsis" : "Show less";
        trigger.setAttribute("aria-expanded", String(!clamped));
        break;
      }
      case "save-profile": {
        const nameInput = document.getElementById("profile-name");
        prefs.profile = {
          name: nameInput ? nameInput.value.trim().slice(0, 40) : (prefs.profile.name || ""),
          favouriteUniverses: $$("[data-fav-universe]:checked").map((input) => input.value),
          watchlistPrivacy: $('[data-profile-privacy="watchlist"]')?.checked ? "private" : "visible",
          notesPrivacy: $('[data-profile-privacy="notes"]')?.checked ? "private" : "visible"
        };
        save(LS.prefs, prefs);
        toast("Preferences saved");
        rerenderKeepScroll();
        break;
      }
      case "logout": {
        if (!(await askConfirm({ title: "Sign out?", message: "You'll need your email or username to sign back in.", confirmLabel: "Sign out" }))) break;
        try { localStorage.removeItem(AUTH_STORE); } catch (err) { /* storage may be blocked */ }
        location.hash = "#/";
        location.reload();
        break;
      }
      case "export-data": {
        const payload = { exportedAt: new Date().toISOString(), library, memories, prefs };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "show-stopper-export.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast("Export downloaded");
        break;
      }
      case "reset-data": {
        if (!(await askConfirm({ title: "Reset your data?", message: "Your shelf, notes, memories and saved collections will be deleted from this browser.", confirmLabel: "Reset" }))) break;
        library = {};
        memories = [];
        prefs = { savedCollections: [], customCollections: [], profile: { name: "", favouriteUniverses: [], watchlistPrivacy: "private", notesPrivacy: "private" } };
        Object.values(LS).forEach((key) => { try { localStorage.removeItem(key); } catch (err) { /* ignore */ } });
        toast("Local data reset");
        rerenderKeepScroll();
        break;
      }
      case "edit-memory": {
        const m = memories.find((x) => x.id === trigger.dataset.mem);
        if (!m) break;
        editingMemoryId = m.id;
        const set = (id, value) => { const el = document.getElementById(id); if (el) el.value = value; };
        set("mem-title", m.titleId);
        set("mem-note", m.note);
        set("mem-tag", m.tag || "");
        set("mem-date", m.date);
        memoryCalendar?.setDate(m.date);
        const pin = $('[data-action="add-memory"]');
        if (pin) pin.textContent = "Save changes";
        const cancel = document.getElementById("mem-cancel");
        if (cancel) cancel.hidden = false;
        document.querySelector(".memory-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
        break;
      }
      case "cancel-memory-edit": {
        editingMemoryId = null;
        ["mem-title", "mem-note", "mem-tag"].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ""; });
        const pin = $('[data-action="add-memory"]');
        if (pin) pin.textContent = "Pin it to the wall";
        const cancel = document.getElementById("mem-cancel");
        if (cancel) cancel.hidden = true;
        break;
      }
      default:
        break;
    }
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-live-close]") || e.target.id === "live-modal") closeDetailsModal();
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-collection-form]");
    if (!form) return;
    e.preventDefault();
    const name = (form.querySelector("#collection-name")?.value || "").trim();
    if (!name) { toast("Name the collection first."); return; }
    const description = (form.querySelector("#collection-desc")?.value || "").trim().slice(0, 240);
    const addId = form.dataset.addId || "";
    const coll = { id: `col-${Date.now()}`, name: name.slice(0, 60), description, titleIds: [], createdAt: Date.now() };
    if (addId) coll.titleIds.push(addId);
    prefs.customCollections.push(coll);
    save(LS.prefs, prefs);
    toast(addId ? `Added to ${coll.name}` : "Collection created");
    location.hash = `#/collection/${coll.id}`;
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "fd-q") {
      discoverState.q = t.value;
      syncDiscoverUrl();
      renderDiscoverResults();
    } else if (t.id === "global-search") {
      searchRemoteItems = new Map();
      renderSearchResults(t.value);
      scheduleRemoteSearch(t.value);
    } else if (t.id === "scan-search-input") {
      renderScanSearch(t.value);
    } else if (t.matches("[data-collection-search]")) {
      renderCollectionSearch(t);
    } else if (t.matches("[data-book-filter]")) {
      applyBookFilters(t.closest("[data-book-library]"));
    } else if (t.matches("[data-progress]")) {
      const id = t.dataset.id;
      const item = byId.get(id);
      const total = progressTotal(item);
      const value = Number(t.value);
      const label = document.getElementById(`progress-label-${id}`);
      if (label) label.textContent = `${progressUnit(item)} ${value} of ${total}`;
      const fill = document.getElementById(`progress-fill-${id}`);
      if (fill) fill.style.width = `${pct(value, total)}%`;
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-filter]")) {
      discoverState[t.dataset.filter] = t.value;
      syncDiscoverUrl();
      renderDiscoverResults();
    } else if (t.id === "fd-sort") {
      discoverState.sort = t.value;
      syncDiscoverUrl();
      renderDiscoverResults();
    } else if (t.matches("[data-lib-status]")) {
      markStatus(t.dataset.id, t.value);
      toast(`Marked as ${shelfStatusLabel(t.value, byId.get(t.dataset.id))}`);
      rerenderKeepScroll();
    } else if (t.matches("[data-episode]")) {
      const boxes = $$(`[data-episode][data-id="${t.dataset.id}"]`);
      const max = boxes.filter((b) => b.checked).reduce((m, b) => Math.max(m, Number(b.value)), 0);
      setLibraryEntry(t.dataset.id, { progress: max });
      toast("Progress saved");
      rerenderKeepScroll();
    } else if (t.matches("[data-progress]")) {
      setLibraryEntry(t.dataset.id, { progress: Number(t.value) });
      toast("Progress saved");
    } else if (t.matches("[data-book-filter]")) {
      applyBookFilters(t.closest("[data-book-library]"));
    }
  });

  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
    } else if (e.key === "Escape") {
      const liveModal = document.getElementById("live-modal");
      if (liveModal && !liveModal.hidden) {
        liveModal.hidden = true;
        document.body.style.overflow = "";
      } else if (!searchOverlay()?.hidden) closeSearch();
      else if (!document.getElementById("mobile-menu")?.hidden) closeMenu();
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !searchOverlay()?.hidden) {
      const items = $$("#search-results .search-item");
      if (!items.length) return;
      e.preventDefault();
      const current = items.indexOf(document.activeElement);
      const next = e.key === "ArrowDown"
        ? (current < 0 ? 0 : Math.min(items.length - 1, current + 1))
        : (current <= 0 ? items.length - 1 : current - 1);
      items[next].focus();
    } else if (e.key === "/" && !typing) {
      e.preventDefault();
      openSearch();
    } else if (e.key === "Enter" && document.activeElement?.id === "global-search") {
      const first = document.querySelector("#search-results .search-item");
      if (first) first.click();
    }
  });

  document.addEventListener("click", (e) => {
    const overlay = searchOverlay();
    if (overlay && !overlay.hidden && e.target === overlay) closeSearch();
  });

  window.addEventListener("scroll", updateHeaderState, { passive: true });
  window.addEventListener("hashchange", () => render());

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("footer-year").textContent = new Date().getFullYear();
  });

  /* -------------------------------------------------------
     Sign-in gate
     ------------------------------------------------------- */
  function setupAuthGate() {
    const gate = document.getElementById("auth-gate");
    if (!gate) return;
    if (currentUser) {
      gate.hidden = true;
      return;
    }
    gate.hidden = false;
    let mode = "login";
    const form = gate.querySelector("[data-auth-form]");
    const nameField = gate.querySelector("[data-auth-name]");
    const nameInput = gate.querySelector("#auth-name");
    const emailInput = gate.querySelector("#auth-email");
    const emailLabel = gate.querySelector("[data-auth-email-label]");
    const passwordInput = gate.querySelector("#auth-password");
    const passwordToggle = gate.querySelector("[data-auth-password-toggle]");
    const errorEl = gate.querySelector("[data-auth-error]");
    const submit = gate.querySelector("[data-auth-submit]");
    const title = gate.querySelector("#auth-title");
    const modes = [...gate.querySelectorAll("[data-auth-mode]")];

    const setMode = (next) => {
      mode = next;
      modes.forEach((btn) => {
        const on = btn.dataset.authMode === next;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", String(on));
      });
      nameField.hidden = next !== "register";
      if (nameInput) nameInput.required = next === "register";
      if (emailLabel) emailLabel.textContent = next === "register" ? "Email" : "Email or username";
      if (emailInput) emailInput.autocomplete = next === "register" ? "email" : "username";
      if (passwordInput) passwordInput.autocomplete = next === "register" ? "new-password" : "current-password";
      if (passwordInput) passwordInput.type = "password";
      if (passwordToggle) {
        passwordToggle.setAttribute("aria-pressed", "false");
        passwordToggle.setAttribute("aria-label", "Show password");
      }
      submit.textContent = next === "register" ? "Create account" : "Sign in";
      title.textContent = next === "register" ? "Make this universe yours." : "Sign in to your stories.";
      errorEl.hidden = true;
      (next === "register" ? nameInput : emailInput)?.focus();
    };
    modes.forEach((btn) => btn.addEventListener("click", () => setMode(btn.dataset.authMode)));
    passwordToggle?.addEventListener("click", () => {
      const show = passwordInput.type === "password";
      passwordInput.type = show ? "text" : "password";
      passwordToggle.setAttribute("aria-pressed", String(show));
      passwordToggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errorEl.hidden = true;
      submit.disabled = true;
      try {
        const payload = mode === "register"
          ? { username: nameInput ? nameInput.value.trim() : "", email: emailInput.value.trim(), password: passwordInput.value }
          : { login: emailInput.value.trim(), password: passwordInput.value };
        const res = await fetch(`${LIVE_API}/api/auth/${mode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
        adoptGuestData(data.user.id);
        const stored = { ...data, at: Date.now() };
        localStorage.setItem(AUTH_STORE, JSON.stringify(stored));
        try { localStorage.setItem(AUTH_SEEN, String(stored.at)); } catch (err) { /* storage may be blocked */ }
        location.reload();
      } catch (err) {
        errorEl.textContent = /Failed to fetch|NetworkError/i.test(err.message)
          ? "Can't reach Show Stopper right now. Check your connection and try again."
          : err.message;
        errorEl.hidden = false;
        submit.disabled = false;
      }
    });
    emailInput.focus();
  }

  /* -------------------------------------------------------
     Boot
     ------------------------------------------------------- */
  document.querySelector(".skip-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    const main = document.getElementById("app");
    if (main) {
      main.focus({ preventScroll: true });
      main.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
  document.getElementById("footer-year").textContent = new Date().getFullYear();
  setupAuthGate();
  if (currentUser) {
    loadStoredLive();
    render();
    setTimeout(() => syncTmdbCatalogue(false), 400);
    // Keep the home page current: re-sync and re-render as time passes.
    setInterval(() => {
      const first = location.hash.replace(/^#\/?/, "").split("/")[0] || "";
      if (first !== "") return;
      syncTmdbCatalogue(false);
      if (canRefreshAfterSync()) rerenderKeepScroll();
    }, 10 * 60 * 1000);
    if (authToken) {
      fetch(`${LIVE_API}/api/auth/me`, { headers: { Authorization: `Bearer ${authToken}` } })
        .then((res) => {
          if (res.status === 401) {
            try { localStorage.removeItem(AUTH_STORE); } catch (err) { /* ignore */ }
            location.reload();
          }
        })
        .catch(() => { /* offline: cached account still works for local browsing */ });
    }
  }
})();
