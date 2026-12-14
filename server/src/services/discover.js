/* AFTERGLOW - TMDB catalogue, ranked search and genre discovery.
   Everything is cached with a TTL and de-duplicated in-flight, so repeated
   searches are effectively free and the catalogue refreshes on its own. */
import { tmdb, image } from "./tmdb.js";
import { isBLKeyword } from "../sections.js";

const SIX_HOURS = 6 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const TEN_MINUTES = 10 * 60 * 1000;

const cache = new Map();
const inflight = new Map();

function cached(key, ttl, build) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return Promise.resolve(hit.value);
  if (inflight.has(key)) return inflight.get(key);
  const promise = build()
    .then((value) => {
      cache.set(key, { value, at: Date.now() });
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = curr;
  }
  return prev[b.length];
}

/* ---------------------------------------------------------
   Genres
   --------------------------------------------------------- */
function genreIndex() {
  return cached("genre-index", DAY, async () => {
    const [tv, movie] = await Promise.all([tmdb("/genre/tv/list"), tmdb("/genre/movie/list")]);
    const byId = {};
    tv.genres.forEach((g) => { byId[g.id] = g.name; });
    movie.genres.forEach((g) => { byId[g.id] = g.name; });
    const byName = new Map();
    const add = (name, patch) => {
      const key = norm(name);
      byName.set(key, { name, ...(byName.get(key) || {}), ...patch });
    };
    tv.genres.forEach((g) => add(g.name, { tvId: g.id }));
    movie.genres.forEach((g) => add(g.name, { movieId: g.id }));
    return { byId, byName };
  });
}

export async function listGenres() {
  const idx = await genreIndex();
  return [...idx.byName.values()].map((g) => g.name).sort((a, b) => a.localeCompare(b));
}

function keywordIdsFor(name) {
  return cached(`keyword:${norm(name)}`, DAY, async () => {
    const data = await tmdb("/search/keyword", { query: name });
    const target = norm(name);
    const all = data.results || [];
    const exact = all.filter((k) => norm(k.name) === target);
    const pool = exact.length
      ? exact
      : all.filter((k) => norm(k.name).includes(target) || target.includes(norm(k.name)));
    return pool.slice(0, 3).map((k) => k.id).join("|");
  });
}

/* ---------------------------------------------------------
   Shared mapping
   --------------------------------------------------------- */
function mapItem(item, mediaType, sections = []) {
  const date = item.first_air_date || item.release_date || "";
  const countries = mediaType === "tv"
    ? item.origin_country || []
    : (item.production_countries || []).map((c) => c.iso_3166_1);
  return {
    key: `${mediaType}:${item.id}`,
    tmdbId: item.id,
    mediaType,
    title: item.title || item.name || "",
    originalTitle: item.original_title || item.original_name || "",
    overview: item.overview || "",
    poster: image(item.poster_path, "w500"),
    backdrop: image(item.backdrop_path, "w1280"),
    year: date ? Number(date.slice(0, 4)) : null,
    firstAirDate: date || null,
    lastAirDate: item.last_air_date || item.release_date || null,
    countries,
    language: item.original_language || "",
    genreIds: item.genre_ids || [],
    popularity: item.popularity || 0,
    voteAverage: item.vote_average || 0,
    voteCount: item.vote_count || 0,
    sections
  };
}

async function withGenres(records) {
  const idx = await genreIndex();
  return records.map((r) => ({ ...r, genres: (r.genreIds || []).map((id) => idx.byId[id]).filter(Boolean) }));
}

/* ---------------------------------------------------------
   Catalogue sync
   --------------------------------------------------------- */
const EXCLUDED_TV = new Set([16, 10764, 10767, 10763, 10762]); // animation, reality, talk, news, kids

function isLifestyle(item) {
  return (item.genre_ids || []).some((id) => EXCLUDED_TV.has(id));
}

function blKeywordIds() {
  return cached("bl-keywords", DAY, async () => {
    const terms = ["boys' love", "boys love", "boy love", "yaoi", "shounen ai", "danmei", "male male romance", "gay romance", "queer romance", "bl"];
    const found = await Promise.all(terms.map((query) => tmdb("/search/keyword", { query })));
    const ids = found
      .flatMap((d, i) => (d.results || []).filter((k) => norm(k.name) === norm(terms[i]) || isBLKeyword(k.name)))
      .map((k) => k.id);
    return [...new Set(ids)].join("|");
  });
}

async function buildCatalogue() {
  const blIds = await blKeywordIds().catch(() => "");
  const country = (code, section) =>
    tmdb("/discover/tv", { with_origin_country: code, sort_by: "popularity.desc", page: 1, include_adult: false })
      .then((d) => ({ d, section }));
  const requests = [
    tmdb("/trending/tv/week").then((d) => ({ d, section: null })),
    tmdb("/tv/popular", { page: 1 }).then((d) => ({ d, section: null })),
    tmdb("/tv/popular", { page: 2 }).then((d) => ({ d, section: null })),
    tmdb("/tv/top_rated").then((d) => ({ d, section: null })),
    country("KR", "kdrama"),
    country("CN", "cdrama"),
    country("TH", "thai"),
    country("JP", null),
    blIds ? tmdb("/discover/tv", { with_keywords: blIds, sort_by: "popularity.desc", page: 1, include_adult: false }).then((d) => ({ d, section: "bl" })) : Promise.resolve(null)
  ];
  const lists = (await Promise.all(requests)).filter(Boolean);
  const map = new Map();
  lists.forEach(({ d, section }) => {
    (d.results || []).forEach((r) => {
      if (isLifestyle(r)) return;
      const key = `tv:${r.id}`;
      if (!map.has(key)) map.set(key, { r, sections: new Set() });
      if (section) map.get(key).sections.add(section);
    });
  });
  let items = [...map.values()]
    .map(({ r, sections }) => mapItem(r, "tv", [...sections]))
    .filter((x) => x.title);
  items = await withGenres(items);
  items.sort((a, b) => b.popularity - a.popularity);
  return { updatedAt: new Date().toISOString(), count: items.length, items: items.slice(0, 240) };
}

export async function getCatalogue(force = false) {
  if (force) cache.delete("catalogue");
  return cached("catalogue", SIX_HOURS, buildCatalogue);
}

/* ---------------------------------------------------------
   Large language shelves (500-1200 newest shows and films)
   --------------------------------------------------------- */
const UNIVERSE_LANGUAGES = {
  kdrama: ["ko"],
  cdrama: ["zh", "cn"],
  thai: ["th"],
  japanese: ["ja"]
};

export async function getUniverse(key, limit = 1200, force = false) {
  const languages = UNIVERSE_LANGUAGES[key];
  if (!languages && key !== "bl") return null;
  const safeLimit = Math.min(Math.max(Number(limit) || 1200, 20), 1200);
  const cacheKey = `universe:${key}:${safeLimit}`;
  if (force) cache.delete(cacheKey);
  return cached(cacheKey, SIX_HOURS, async () => {
    let streams = [];
    if (key === "bl") {
      const ids = await blKeywordIds();
      if (!ids) return { universe: key, languages: ["bl"], updatedAt: new Date().toISOString(), count: 0, items: [] };
      streams = [
        { mediaType: "tv", params: { with_keywords: ids }, section: "bl" },
        { mediaType: "movie", params: { with_keywords: ids }, section: "bl" }
      ];
    } else {
      languages.forEach((lang) => {
        streams.push({ mediaType: "tv", params: { with_original_language: lang }, section: key });
        streams.push({ mediaType: "movie", params: { with_original_language: lang }, section: key });
      });
    }
    // Balance TV and film (and each Chinese language) instead of letting one fill the page.
    const perStream = Math.ceil(safeLimit / streams.length);
    const pagesPerStream = Math.ceil(perStream / 20) + 1;
    const requests = [];
    streams.forEach((s) => {
      for (let p = 1; p <= pagesPerStream; p++) requests.push({ s, p });
    });
    const collected = [];
    for (let i = 0; i < requests.length; i += 10) {
      const batch = requests.slice(i, i + 10);
      const data = await Promise.all(batch.map(({ s, p }) =>
        tmdb(`/discover/${s.mediaType}`, {
          ...s.params,
          sort_by: s.mediaType === "tv" ? "first_air_date.desc" : "primary_release_date.desc",
          page: p,
          include_adult: false
        }).catch(() => ({ results: [] }))
      ));
      data.forEach((d, j) => {
        const { s } = batch[j];
        (d.results || []).forEach((r) => collected.push(mapItem(r, s.mediaType, [s.section])));
      });
    }
    const seen = new Set();
    let items = collected.filter((r) => {
      if (!r.title || !r.firstAirDate) return false;
      const k = `${r.mediaType}:${r.tmdbId}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    items = await withGenres(items);
    items.sort((a, b) => String(b.firstAirDate).localeCompare(String(a.firstAirDate)));
    return {
      universe: key,
      languages: languages || ["bl"],
      updatedAt: new Date().toISOString(),
      count: items.length,
      items: items.slice(0, safeLimit)
    };
  });
}

/* ---------------------------------------------------------
   Ranked show search
   --------------------------------------------------------- */
function scoreResult(record, query) {
  const q = norm(query);
  const title = norm(record.title);
  const original = norm(record.originalTitle);
  let score = 0;
  if (title === q || original === q) score += 100;
  else if (title.startsWith(q) || original.startsWith(q)) score += 60;
  else if (title.split(" ").some((w) => w.startsWith(q)) || original.split(" ").some((w) => w.startsWith(q))) score += 45;
  else if (title.includes(q) || original.includes(q)) score += 30;
  else {
    const tokens = `${title} ${original}`.split(" ").filter(Boolean);
    const distance = Math.min(...tokens.map((tok) => levenshtein(q, tok)));
    if (distance <= 2) score += 18 - distance * 5;
  }
  if (score <= 0) return 0;
  score += Math.min(20, (record.popularity || 0) / 10);
  if (record.voteCount) score += Math.min(6, record.voteCount / 3000);
  return score;
}

export async function searchShows(q, page = 1) {
  const term = String(q || "").trim().slice(0, 100);
  if (!term) {
    const cat = await getCatalogue();
    return { page: 1, totalPages: 1, results: cat.items.slice(0, 20) };
  }
  const safePage = Math.min(Math.max(Number(page) || 1, 1), 100);
  return cached(`show-search:${norm(term)}:${safePage}`, TEN_MINUTES, async () => {
    const [first, second] = await Promise.all([
      tmdb("/search/multi", { query: term, include_adult: false, page: safePage }),
      tmdb("/search/multi", { query: term, include_adult: false, page: safePage + 1 }).catch(() => ({ results: [], total_pages: 0 }))
    ]);
    const raw = [...(first.results || []), ...(second.results || [])]
      .filter((r) => r.media_type === "tv" || r.media_type === "movie");
    const seen = new Set();
    const records = raw
      .map((r) => mapItem(r, r.media_type))
      .filter((r) => {
        if (!r.title) return false;
        const key = `${r.mediaType}:${r.tmdbId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    const enriched = await withGenres(records);
    const ranked = enriched
      .map((r) => ({ r, score: scoreResult(r, term) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || b.r.popularity - a.r.popularity)
      .map((x) => x.r);
    return { page: safePage, totalPages: Math.min(500, first.total_pages || 0), results: ranked };
  });
}

/* ---------------------------------------------------------
   Genre discovery
   --------------------------------------------------------- */
export async function discoverByGenre(name, page = 1) {
  const clean = String(name || "").trim().slice(0, 60);
  if (!clean) return { genre: "", page: 1, totalPages: 0, results: [] };
  const safePage = Math.min(Math.max(Number(page) || 1, 1), 100);
  return cached(`genre:${norm(clean)}:${safePage}`, SIX_HOURS, async () => {
    const idx = await genreIndex();
    const entry = idx.byName.get(norm(clean));
    const keyword = await keywordIdsFor(clean).catch(() => "");
    if (!entry && !keyword) {
      return { genre: clean, page: safePage, totalPages: 0, results: [], note: "TMDB has no matching genre or keyword." };
    }
    // Use the genre id for the media type that has it; fall back to a keyword
    // when TMDB only knows the genre for movies (e.g. Romance on TV).
    const tvParams = entry?.tvId ? { with_genres: entry.tvId } : keyword ? { with_keywords: keyword } : null;
    const movieParams = entry?.movieId ? { with_genres: entry.movieId } : keyword ? { with_keywords: keyword } : null;
    const tasks = [];
    if (tvParams) tasks.push(tmdb("/discover/tv", { ...tvParams, page: safePage, sort_by: "popularity.desc", include_adult: false }).then((d) => ({ d, mediaType: "tv" })));
    if (movieParams) tasks.push(tmdb("/discover/movie", { ...movieParams, page: safePage, sort_by: "popularity.desc", include_adult: false }).then((d) => ({ d, mediaType: "movie" })));
    const pages = await Promise.all(tasks);
    const seen = new Set();
    let results = pages
      .flatMap(({ d, mediaType }) => (d.results || []).map((r) => mapItem(r, mediaType)))
      .filter((r) => {
        const key = `${r.mediaType}:${r.tmdbId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    results = await withGenres(results);
    results.sort((a, b) => b.popularity - a.popularity);
    return {
      genre: entry?.name || clean,
      page: safePage,
      totalPages: Math.min(500, Math.max(0, ...pages.map((p) => p.d.total_pages || 0))),
      results
    };
  });
}

/* ---------------------------------------------------------
   Keyword taxonomy filters
   --------------------------------------------------------- */
const LANGUAGE_MATCHERS = [
  { re: /\b(korean|south korea|korea|k drama|kdrama)\b/, lang: "ko" },
  { re: /\b(thai|thailand)\b/, lang: "th" },
  { re: /\b(chinese|china|mainland china|c drama|cdrama)\b/, lang: "zh" },
  { re: /\b(japanese|japan|j drama|jdrama)\b/, lang: "ja" }
];
const BL_MATCHER = /\b(bl|boys love|boy love|yaoi|shounen ai|danmei|male male|mlm|gay|lgbtq|queer|same sex|male couple|male lead)\b/;
const MEDIA_MOVIE = /\b(film|movie|cinema)\b/;
const MEDIA_TV = /\b(series|television|tv|web series|web drama|miniseries|episodes)\b/;
const STOP_WORDS = new Set(["drama", "dramas", "series", "show", "shows", "television", "tv", "film", "movie", "cinema", "the", "and", "of", "korean", "thai", "chinese", "japanese", "bl", "web"]);
const GENRE_ALIASES = { romantic: "romance", romcom: "romantic comedy", "rom com": "romantic comedy", scifi: "science fiction", "sci fi": "science fiction" };
const GENERIC_DESCRIPTORS = new Set(["drama", "dramas", "series", "show", "television", "tv"]);

async function findGenre(name) {
  const idx = await genreIndex();
  const target = norm(name);
  if (!target) return null;
  if (idx.byName.has(target)) return idx.byName.get(target);
  // Partial matching only for a single word: "medical drama" should not
  // collapse into the generic "Drama" genre.
  if (!target.includes(" ")) {
    const partial = [...idx.byName.entries()].find(([k]) => k.includes(target) || target.includes(k));
    if (partial) return partial[1];
  }
  return null;
}

function findKeywords(name) {
  const clean = norm(name);
  if (!clean || STOP_WORDS.has(clean)) return Promise.resolve([]);
  return cached(`term-keywords:${clean}`, DAY, async () => {
    const data = await tmdb("/search/keyword", { query: name });
    const all = data.results || [];
    const exact = all.filter((k) => norm(k.name) === clean);
    const pool = exact.length ? exact : all.filter((k) => norm(k.name).includes(clean) || clean.includes(norm(k.name)));
    return pool.slice(0, 2).map((k) => k.id);
  });
}

export async function resolveTerm(term, key) {
  let text = norm(term);
  const languages = [];
  LANGUAGE_MATCHERS.forEach(({ re, lang }) => {
    if (re.test(text)) {
      languages.push(lang);
      text = text.replace(re, " ");
    }
  });
  let bl = key === "bl";
  if (BL_MATCHER.test(text)) {
    bl = true;
    text = text.replace(BL_MATCHER, " ");
  }
  let mediaType = null;
  if (MEDIA_MOVIE.test(text)) mediaType = "movie";
  else if (MEDIA_TV.test(text)) mediaType = "tv";

  let descriptor = text.replace(/\s+/g, " ").trim();
  if (GENERIC_DESCRIPTORS.has(descriptor)) descriptor = "";

  const genres = { tv: new Set(), movie: new Set() };
  const keywords = new Set();
  const addGenre = (g) => {
    if (!g) return;
    if (g.tvId) genres.tv.add(g.tvId);
    if (g.movieId) genres.movie.add(g.movieId);
  };

  if (descriptor) {
    const alias = GENRE_ALIASES[descriptor] || descriptor;
    const fullGenre = await findGenre(alias);
    if (fullGenre) addGenre(fullGenre);
    const fullKeywords = await findKeywords(alias);
    fullKeywords.forEach((id) => keywords.add(id));
    if (!fullGenre && !fullKeywords.length) {
      const words = alias.split(" ").filter((w) => w.length > 2 && !STOP_WORDS.has(w));
      for (const word of words) {
        const wg = await findGenre(GENRE_ALIASES[word] || word);
        if (wg) addGenre(wg);
        else (await findKeywords(word)).forEach((id) => keywords.add(id));
      }
    }
  }

  return {
    term: String(term || ""),
    languages: [...new Set(languages)].length ? [...new Set(languages)] : (UNIVERSE_LANGUAGES[key] || []),
    bl,
    mediaType,
    genres: { tv: [...genres.tv], movie: [...genres.movie] },
    keywords: [...keywords]
  };
}

export async function filterUniverse(key, term, limit = 600, force = false) {
  const resolved = await resolveTerm(term, key);
  const safeLimit = Math.min(Math.max(Number(limit) || 600, 20), 1200);
  const cacheKey = `uni-filter:${key}:${norm(term)}:${safeLimit}`;
  if (force) cache.delete(cacheKey);
  return cached(cacheKey, SIX_HOURS, async () => {
    const tasks = [];
    const types = resolved.mediaType ? [resolved.mediaType] : ["tv", "movie"];
    const languages = resolved.languages.length ? resolved.languages : [null];
    const blIds = resolved.bl ? await blKeywordIds() : "";

    types.forEach((type) => {
      languages.forEach((lang) => {
        const base = {
          sort_by: type === "tv" ? "first_air_date.desc" : "primary_release_date.desc",
          include_adult: false
        };
        if (lang) base.with_original_language = lang;
        const genreIds = resolved.genres[type] || [];
        if (genreIds.length) base.with_genres = genreIds.join(",");
        if (blIds) base.with_keywords = blIds;
        const params = { ...base };
        const typeKeywords = (resolved.genres[type] || []).length ? [] : resolved.keywords;
        if (typeKeywords.length) {
          params.with_keywords = blIds ? `${blIds},${typeKeywords.join("|")}` : typeKeywords.join("|");
        }
        // If a keyword query is too narrow, retry the same stream without it.
        const fallback = typeKeywords.length ? base : null;
        tasks.push({ type, params, fallback });
      });
    });

    const pagesPerTask = Math.max(1, Math.ceil(safeLimit / 20 / tasks.length) + 1);
    const collected = [];
    const addResults = (d, type) => (d.results || []).forEach((r) => collected.push(mapItem(r, type, resolved.bl ? ["bl"] : [key])));

    // Probe page 1 first: if a precise keyword+genre query is empty, fall back
    // to the genre-only query instead of returning nothing.
    const probes = await Promise.all(tasks.map(async (task) => {
      const primary = await tmdb(`/discover/${task.type}`, { ...task.params, page: 1 }).catch(() => ({ results: [], total_pages: 0 }));
      const found = (primary.results || []).length;
      const tooNarrow = resolved.bl ? found < 5 : found === 0;
      if (tooNarrow && task.fallback) {
        const alt = await tmdb(`/discover/${task.type}`, { ...task.fallback, page: 1 }).catch(() => ({ results: [], total_pages: 0 }));
        return { task, chosen: task.fallback, first: alt };
      }
      return { task, chosen: task.params, first: primary };
    }));

    const requests = [];
    probes.forEach(({ task, chosen, first }) => {
      addResults(first, task.type);
      for (let p = 2; p <= pagesPerTask; p++) requests.push({ task, params: chosen, p });
    });
    for (let i = 0; i < requests.length; i += 10) {
      const batch = requests.slice(i, i + 10);
      const data = await Promise.all(batch.map(({ task, params, p }) =>
        tmdb(`/discover/${task.type}`, { ...params, page: p }).catch(() => ({ results: [] }))
      ));
      data.forEach((d, j) => addResults(d, batch[j].task.type));
    }
    const seen = new Set();
    let items = collected.filter((r) => {
      if (!r.title || !r.firstAirDate) return false;
      const k = `${r.mediaType}:${r.tmdbId}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    items = await withGenres(items);
    items.sort((a, b) => String(b.firstAirDate).localeCompare(String(a.firstAirDate)));
    const idx = await genreIndex();
    return {
      term: resolved.term,
      resolved: {
        languages: resolved.languages,
        genres: [...new Set([...resolved.genres.tv, ...resolved.genres.movie])].map((id) => idx.byId[id]).filter(Boolean),
        bl: resolved.bl,
        mediaType: resolved.mediaType
      },
      updatedAt: new Date().toISOString(),
      count: items.length,
      items: items.slice(0, safeLimit)
    };
  });
}
