import { Router } from "express";
import { Cache } from "../models.js";
import { parseQuery } from "../search.js";
import { plainText } from "../text.js";

const router = Router();
const SIZE = 24;
const FIELDS = "title,alternative_titles,main_picture,synopsis,start_date,genres," +
  "media_type,mean,nsfw,num_chapters,num_volumes,authors{first_name,last_name}";
const RANKING = {
  MANGA: "manga", MANHWA: "manhwa", MANHUA: "manhua",
  LIGHT_NOVEL: "lightnovels", DOUJINSHI: "doujin", DANMEI_NOVEL: "novels"
};
const COMICS = { GRAPHIC_NOVEL: "graphic novels", COMIC: "comics" };
const RENAME = { "Science Fiction": "Sci-Fi", Thriller: "Suspense" };
const GENRES = ["Action", "Adventure", "Boys Love", "Comedy", "Drama", "Fantasy", "Horror",
  "Mystery", "Psychological", "Romance", "Sci-Fi", "Slice of Life", "Sports",
  "Supernatural", "Suspense"];

// Only the Client ID is needed for public data. The secret is never used.
const clientId = () => process.env.MAL_CLIENT_ID || process.env.MY_ANIME_LIST_CLIENT_ID;

async function cachedJson(url, headers, refresh = false) {
  const key = `books:${url}`;
  if (refresh) await Cache.deleteOne({ key });
  const hit = await Cache.findOne({ key }).lean();
  if (hit) return hit.payload;

  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    throw Object.assign(new Error(`Book request failed (${res.status})`),
      { status: res.status === 404 ? 404 : 502 });
  }
  const payload = await res.json();
  await Cache.updateOne({ key }, { payload, createdAt: new Date() }, { upsert: true });
  return payload;
}

export const mal = (path, params = {}, refresh = false) => cachedJson(
  `https://api.myanimelist.net/v2${path}?${new URLSearchParams({ fields: FIELDS, ...params })}`,
  { "X-MAL-CLIENT-ID": clientId() }, refresh);

export function toItem(m) {
  return {
    key: `book:mal-${m.id}`,
    mediaType: "book",
    title: m.alternative_titles?.en || m.title,
    overview: plainText(m.synopsis),
    image: m.main_picture?.large || m.main_picture?.medium || null,
    year: m.start_date ? Number(m.start_date.slice(0, 4)) : null,
    releaseDate: m.start_date || null,
    genres: (m.genres || []).map((g) => g.name),
    rating: m.mean || null,
    chapters: m.num_chapters || null,
    volumes: m.num_volumes || null,
    creators: (m.authors || [])
      .map((a) => `${a.node?.first_name || ""} ${a.node?.last_name || ""}`.trim()).filter(Boolean),
    sourceUrl: `https://myanimelist.net/manga/${m.id}`
  };
}

export const safe = (m) => m.nsfw !== "black" && !m.genres?.some((g) => g.name === "Hentai");

// The client's genre picker for MAL categories.
router.get("/genres", (req, res, next) => {
  if (req.query.section !== "books") return next();
  res.json(GENRES);
});

router.get("/search", async (req, res, next) => {
  if (req.query.section !== "books") return next();

  const category = String(req.query.category || "");
  const q = String(req.query.q || "").trim().slice(0, 100);
  const genre = String(req.query.genre || "");
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const refresh = req.query.refresh === "1";
  const today = new Date().toISOString().slice(0, 10);

  // Comics and graphic novels
  if (Object.hasOwn(COMICS, category)) {
    const terms = [
      `subject:"${COMICS[category]}"`,
      `first_publish_year:[* TO ${today.slice(0, 4)}]`,
      genre && `subject:"${genre}"`,
      q
    ].filter(Boolean).join(" ");
    const params = new URLSearchParams({
      q: terms, sort: "new", page, limit: SIZE,
      fields: "key,title,author_name,first_publish_year,cover_i"
    });
    const data = await cachedJson(`https://openlibrary.org/search.json?${params}`,
      { "User-Agent": "ShowStopper/1.0 (local demo)" }, refresh);

    return res.json({
      page,
      totalPages: Math.ceil(data.numFound / SIZE),
      results: data.docs.filter((b) => b.first_publish_year).map((b) => ({
        key: `book:${b.key.split("/").pop()}`,
        mediaType: "book",
        title: b.title,
        overview: "",
        image: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-L.jpg` : null,
        year: b.first_publish_year,
        creators: b.author_name || [],
        genres: [],
        sourceUrl: `https://openlibrary.org${b.key}`
      }))
    });
  }

  if (!Object.hasOwn(RANKING, category)) return next();

  const parsed = parseQuery(q);
  // Words other than a genre or year mean a title search
  if (q && (parsed.rest.length || (!parsed.genres.length && !parsed.year))) return next();

  const wanted = (genre ? [genre] : parsed.genres).map((g) => RENAME[g] || g);
  if (category === "DANMEI_NOVEL") wanted.push("Boys Love");

  const all = new Map();
  for (let i = 0; i < 4; i++) { // up to 4 x 500 titles, cached for 6 hours
    const data = await mal("/manga/ranking",
      { ranking_type: RANKING[category], limit: 500, offset: i * 500 }, refresh);
    data.data.map((d) => d.node).filter(safe).map(toItem)
      .forEach((item) => all.set(item.key, item));
    if (!data.paging?.next) break;
  }

  const results = [...all.values()]
    .filter((i) => i.releaseDate && i.releaseDate <= today
      && wanted.every((g) => i.genres.includes(g))
      && (!parsed.year || i.year === parsed.year))
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));

  res.json({
    page,
    totalPages: Math.ceil(results.length / SIZE),
    results: results.slice((page - 1) * SIZE, page * SIZE)
  });
});

router.get("/details/book/:id", async (req, res, next) => {
  const id = req.params.id.match(/^mal-(\d+)$/)?.[1];
  if (!id) return next();
  res.json(toItem(await mal(`/manga/${id}`)));
});

export default router;
