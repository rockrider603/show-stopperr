import { Router } from "express";
import { tmdb, normalize, image } from "../services/tmdb.js";
import { searchBooks, bookDetails } from "../services/books.js";
import { anilistDetails } from "../services/anilist.js";
import { mangabakaDetails } from "./mangabaka.js";
import { hardcoverDetails } from "./hardcover.js";
import { getCatalogue, getUniverse, filterUniverse, searchShows, discoverByGenre, listGenres } from "../services/discover.js";
import { SECTIONS, isBLKeyword } from "../sections.js";
import { Title, Cache } from "../models.js";
import { isDbConnected } from "../db.js";

const router = Router();
const MONTH = 30 * 24 * 60 * 60 * 1000;
const MEMORY_TTL = 6 * 60 * 60 * 1000;

// Mongo is optional. Without MONGODB_URI the same caching behaviour is kept in memory.
const memoryCache = new Map();
const keywordCache = new Map();

async function cached(key, build) {
  if (isDbConnected()) {
    const hit = await Cache.findOne({ key }).lean();
    if (hit) return hit.payload;
    const payload = await build();
    await Cache.updateOne({ key }, { payload, createdAt: new Date() }, { upsert: true });
    return payload;
  }
  const hit = memoryCache.get(key);
  if (hit && Date.now() - hit.at < MEMORY_TTL) return hit.payload;
  const payload = await build();
  memoryCache.set(key, { payload, at: Date.now() });
  return payload;
}

async function saveTitles(items) {
  if (!items.length || !isDbConnected()) return;
  await Title.bulkWrite(items.map((i) => ({
    updateOne: {
      filter: { key: i.key },
      update: {
        $set: {
          tmdbId: i.tmdbId, mediaType: i.mediaType, title: i.title,
          overview: i.overview, image: i.image, year: i.year
        }
      },
      upsert: true
    }
  })));
}

// A title is BL if you tagged it yourself or TMDB has a BL keyword
async function isBL(item) {
  if (isDbConnected()) {
    const doc = await Title.findOne({ key: item.key }).lean();
    if (doc?.manualSections?.includes("bl")) return true;

    let keywords = doc?.keywords;
    const fresh = doc?.keywordsFetchedAt && Date.now() - doc.keywordsFetchedAt < MONTH;
    if (!fresh) {
      const data = await tmdb(`/${item.mediaType}/${item.tmdbId}/keywords`);
      // TV returns "results", movies return "keywords"
      keywords = (data.results || data.keywords || []).map((k) => k.name);
      await Title.updateOne({ key: item.key }, { keywords, keywordsFetchedAt: new Date() });
    }
    return keywords.some(isBLKeyword);
  }

  if (!keywordCache.has(item.key)) {
    const data = await tmdb(`/${item.mediaType}/${item.tmdbId}/keywords`);
    keywordCache.set(item.key, (data.results || data.keywords || []).map((k) => k.name));
  }
  return keywordCache.get(item.key).some(isBLKeyword);
}

async function searchSection(name, q, page) {
  const section = SECTIONS[name];
  const params = { query: q, include_adult: false };
  const start = (page - 1) * 3 + 1;

  const first = await tmdb("/search/multi", { ...params, page: start });
  const rest = await Promise.all(
    [start + 1, start + 2]
      .filter((p) => p <= first.total_pages)
      .map((p) => tmdb("/search/multi", { ...params, page: p }))
  );

  let results = [first, ...rest]
    .flatMap((d) => d.results)
    .filter((r) => section.types.includes(r.media_type))
    .map((r) => normalize(r))
    .filter(section.match);

  await saveTitles(results);

  if (name === "bl") {
    const flags = [];
    for (let i = 0; i < results.length; i += 10) { // 10 at a time
      flags.push(...await Promise.all(results.slice(i, i + 10).map(isBL)));
    }
    results = results.filter((_, i) => flags[i]);
  }

  return { page, totalPages: Math.min(500, Math.ceil(first.total_pages / 3)), results };
}

async function blKeywordIds() {
  const found = await Promise.all(
    ["boys' love", "boys love", "yaoi"].map((query) => tmdb("/search/keyword", { query }))
  );
  const ids = found.flatMap((d) => d.results).filter((k) => isBLKeyword(k.name)).map((k) => k.id);
  return [...new Set(ids)].join("|");
}

// What a section shows before the user searches
async function browseSection(name, page) {
  const section = SECTIONS[name];
  const filters = { ...section.discover };
  if (name === "bl") {
    filters.with_keywords = await blKeywordIds();
    if (!filters.with_keywords) return { page, totalPages: 0, results: [] };
  }

  const lists = await Promise.all(section.types.map(async (type) => {
    const data = await tmdb(`/discover/${type}`, {
      ...filters, page, include_adult: false, sort_by: "popularity.desc"
    });
    return { total: data.total_pages, items: data.results.map((r) => normalize(r, type)) };
  }));

  const results = lists.flatMap((l) => l.items).sort((a, b) => b.popularity - a.popularity);
  await saveTitles(results);
  return { page, totalPages: Math.min(500, Math.max(...lists.map((l) => l.total))), results };
}

router.get("/health", (req, res) => {
  res.json({ ok: true, db: isDbConnected() });
});

router.get("/catalogue", async (req, res) => {
  res.json(await getCatalogue(req.query.refresh === "1"));
});

router.get("/universe/:key/filter", async (req, res) => {
  const term = String(req.query.term || "").trim();
  if (!term) return res.status(400).json({ message: "A keyword term is required" });
  res.json(await filterUniverse(req.params.key, term, req.query.limit, req.query.refresh === "1"));
});

router.get("/universe/:key", async (req, res) => {
  const data = await getUniverse(req.params.key, req.query.limit, req.query.refresh === "1");
  if (!data) return res.status(404).json({ message: "Unknown universe" });
  res.json(data);
});

router.get("/genres", async (req, res) => {
  res.json({ genres: await listGenres() });
});

router.get("/genre", async (req, res) => {
  const name = String(req.query.name || "").trim();
  if (!name) return res.status(400).json({ message: "A genre name is required" });
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 100);
  res.json(await discoverByGenre(name, page));
});

router.get("/search", async (req, res) => {
  const section = String(req.query.section || "");
  const q = String(req.query.q || "").trim().slice(0, 100);
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 100);

  if (section === "all" || section === "shows") {
    return res.json(await searchShows(q, page));
  }

  if (section !== "books" && !Object.hasOwn(SECTIONS, section)) {
    return res.status(400).json({ message: "Unknown section" });
  }

  const data = await cached(`${section}:${q.toLowerCase()}:${page}`, () => {
    if (section === "books") return searchBooks(q || "boys love", page);
    return q ? searchSection(section, q, page) : browseSection(section, page);
  });
  res.json(data);
});

router.get("/details/:type/:id", async (req, res) => {
  const { type, id } = req.params;

  if (type === "book" && /^mangabaka-(\d+)$/.test(id)) return res.json(await mangabakaDetails(id.replace(/^mangabaka-/, "")));
  if (type === "book" && /^hardcover-(\d+)$/.test(id)) return res.json(await hardcoverDetails(id.replace(/^hardcover-/, "")));
  if (type === "book" && /^OL\d+W$/.test(id)) return res.json(await bookDetails(id));
  if (type === "anilist" && /^\d+$/.test(id)) return res.json(await anilistDetails(id));
  if (!["movie", "tv"].includes(type) || !/^\d+$/.test(id)) {
    return res.status(400).json({ message: "Invalid title" });
  }

  const d = await tmdb(`/${type}/${id}`, { append_to_response: "credits,videos" });
  const trailer = d.videos?.results.find((v) => v.site === "YouTube" && v.type === "Trailer");
  const next = d.next_episode_to_air;
  const last = d.last_episode_to_air;
  res.json({
    ...normalize(d, type),
    backdrop: image(d.backdrop_path, "w1280"),
    genres: d.genres.map((g) => g.name),
    episodes: d.number_of_episodes,
    cast: (d.credits?.cast || []).slice(0, 8).map((c) => ({
      name: c.name, character: c.character, photo: image(c.profile_path, "w185")
    })),
    trailer: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
    tmdbId: d.id,
    mediaType: type,
    status: d.status,
    tagline: d.tagline,
    overview: d.overview,
    firstAirDate: d.first_air_date || d.release_date || null,
    lastAirDate: d.last_air_date || d.release_date || null,
    inProduction: d.in_production,
    numberOfSeasons: d.number_of_seasons,
    numberOfEpisodes: d.number_of_episodes,
    networks: (d.networks || []).map((n) => n.name),
    voteAverage: d.vote_average,
    voteCount: d.vote_count,
    nextEpisode: next
      ? { season: next.season_number, episode: next.episode_number, name: next.name, airDate: next.air_date }
      : null,
    lastEpisode: last
      ? { season: last.season_number, episode: last.episode_number, name: last.name, airDate: last.air_date }
      : null
  });
});

export default router;
