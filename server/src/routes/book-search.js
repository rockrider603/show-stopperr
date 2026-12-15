import { Router } from "express";
import { anilist, toItem as fromAniList } from "../services/anilist.js";
import { mal, toItem as fromMal, safe } from "./mal.js";

const router = Router();
const SIZE = 24;
const COMICS = { GRAPHIC_NOVEL: "graphic novels", COMIC: "comics" };
const COMIC_FORMATS = ["MANGA", "ONE_SHOT"];
const CATEGORIES = {
  "": { formats: [...COMIC_FORMATS, "NOVEL"] },
  MANGA: { formats: COMIC_FORMATS, country: "JP" },
  MANHWA: { formats: COMIC_FORMATS, country: "KR" },
  WEBTOON: { formats: COMIC_FORMATS, country: "KR" },
  MANHUA: { formats: COMIC_FORMATS, country: "CN" },
  LIGHT_NOVEL: { formats: ["NOVEL"] }
};

const QUERY = `query ($q: String, $page: Int, $formats: [MediaFormat], $country: CountryCode,
  $genres: [String], $tags: [String]) {
  Page(page: $page, perPage: ${SIZE}) {
    pageInfo { hasNextPage }
    media(type: MANGA, search: $q, format_in: $formats, countryOfOrigin: $country,
      genre_in: $genres, tag_in: $tags, isAdult: false, sort: [SEARCH_MATCH]) {
      id title { english romaji native } description
      startDate { year month day } coverImage { large extraLarge }
      genres staff(perPage: 4) { nodes { name { full } } }
      averageScore siteUrl countryOfOrigin format
    }
  }
}`;

router.get("/", async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 100);
  const category = String(req.query.category || "");
  const genre = String(req.query.genre || "").trim().slice(0, 60);
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 100);
  if (!q) return res.json({ page: 1, totalPages: 0, results: [] });

  // Comics and graphic novels: Open Library, best match first
  if (Object.hasOwn(COMICS, category)) {
    const terms = [q, `subject:"${COMICS[category]}"`, genre && `subject:"${genre}"`];
    const params = new URLSearchParams({
      q: terms.filter(Boolean).join(" "), page, limit: SIZE,
      fields: "key,title,author_name,first_publish_year,cover_i"
    });
    const r = await fetch(`https://openlibrary.org/search.json?${params}`,
      { headers: { "User-Agent": "ShowStopper/1.0" }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw Object.assign(new Error("Book search failed"), { status: 502 });
    const data = await r.json();
    return res.json({
      page,
      totalPages: Math.ceil(data.numFound / SIZE),
      results: data.docs.map((b) => ({
        key: `book:${b.key.split("/").pop()}`,
        mediaType: "book",
        title: b.title,
        image: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-L.jpg` : null,
        year: b.first_publish_year || null,
        creators: b.author_name || []
      }))
    });
  }

  // Doujinshi: AniList has no such format, so ask MyAnimeList (3 letters minimum)
  if (category === "DOUJINSHI") {
    if (q.length < 3) return res.json({ page: 1, totalPages: 0, results: [] });
    const data = await mal("/manga", { q: q.slice(0, 64), limit: 100 });
    const results = data.data.map((d) => d.node)
      .filter((m) => m.media_type === "doujinshi" && safe(m))
      .map(fromMal)
      .filter((b) => !genre || b.genres.includes(genre));
    return res.json({ page: 1, totalPages: 1, results });
  }

  const { formats, country } = CATEGORIES[category] || CATEGORIES[""];
  const isBL = genre === "Boys Love";
  const data = await anilist(QUERY, {
    q, page, formats, country,
    genres: genre && !isBL ? [genre === "Suspense" ? "Thriller" : genre] : undefined,
    tags: isBL ? ["Boys' Love"] : undefined
  });
  res.json({
    page,
    totalPages: data.Page.pageInfo.hasNextPage ? page + 1 : page,
    results: data.Page.media.map(fromAniList)
  });
});

export default router;
