/* AniList book browsing.
   Live, page-by-page, with a six-hour in-memory cache and 429 retries.
   Nothing is imported or permanently stored: the cache expires. */
import { plainText } from "../text.js";

const API = "https://graphql.anilist.co";
const TTL = 6 * 60 * 60 * 1000;
const MAX_CACHE = 300;

const cache = new Map();

const ANILIST_GENRES = [
  "Action", "Adventure", "Comedy", "Drama", "Ecchi", "Fantasy", "Horror",
  "Mahou Shoujo", "Mecha", "Music", "Mystery", "Psychological", "Romance",
  "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller"
];

export const anilistGenres = () => ANILIST_GENRES;

const CATEGORIES = {
  all: {},
  bl: { tags: ["Boys' Love"] },
  lgbtq: { tags: ["LGBTQ+ Themes"] }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function anilist(query, variables = {}, refresh = false) {
  const key = JSON.stringify({ query, variables });
  if (refresh) cache.delete(key);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(15000)
    }).catch((err) => {
      lastError = err;
      return null;
    });
    if (!res) {
      await sleep(600 * (attempt + 1));
      continue;
    }
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("retry-after")) || 2;
      await sleep(Math.min(retryAfter, 10) * 1000 + 250 * attempt);
      lastError = new Error("AniList rate limit reached");
      continue;
    }
    if (!res.ok) {
      const detail = await res.json().catch(() => null);
      const err = new Error(detail?.errors?.[0]?.message || `AniList request failed (${res.status})`);
      err.status = res.status === 404 ? 404 : 502;
      throw err;
    }
    const payload = await res.json();
    if (payload.errors?.length) throw new Error(payload.errors[0].message || "AniList query failed");
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(key, { value: payload.data, at: Date.now() });
    return payload.data;
  }
  throw lastError || new Error("AniList is unavailable");
}

const BROWSE_QUERY = `query ($page: Int, $perPage: Int, $before: FuzzyDateInt, $after: FuzzyDateInt, $genres: [String], $tags: [String]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage }
    media(type: MANGA, format_in: [NOVEL], startDate_lesser: $before, startDate_greater: $after,
      sort: [START_DATE_DESC], isAdult: false, genre_in: $genres, tag_in: $tags) {
      id
      title { english romaji native }
      description
      startDate { year month day }
      coverImage { large extraLarge }
      genres
      staff(perPage: 4) { nodes { name { full } } }
      averageScore
      siteUrl
      countryOfOrigin
      format
    }
  }
}`;

export function toItem(media) {
  const overview = plainText(media.description);
  return {
    key: `anilist:${media.id}`,
    mediaType: "book",
    title: media.title?.english || media.title?.romaji || media.title?.native || "Untitled",
    overview,
    image: media.coverImage?.extraLarge || media.coverImage?.large || null,
    year: media.startDate?.year ? String(media.startDate.year) : "",
    releaseDate: media.startDate?.year
      ? `${media.startDate.year}-${String(media.startDate.month || 1).padStart(2, "0")}-${String(media.startDate.day || 1).padStart(2, "0")}`
      : null,
    genres: media.genres || [],
    creators: (media.staff?.nodes || []).map((s) => s.name.full),
    rating: media.averageScore ? media.averageScore / 10 : null,
    siteUrl: media.siteUrl,
    country: media.countryOfOrigin || "",
    format: media.format || ""
  };
}

const dateInt = (date) => date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();

export async function browseBooks({ category = "all", genre = "", page, refresh = false } = {}) {
  // The cursor looks like "20240315.7": books before that date, page 7
  const match = String(page ?? "").match(/^(\d{8})\.(\d{1,3})$/);
  const before = match ? Number(match[1]) : dateInt(new Date()) + 1;
  const p = match ? Math.max(Number(match[2]), 1) : 1;

  const data = await anilist(BROWSE_QUERY, {
    ...(CATEGORIES[category] || CATEGORIES.all),
    genres: genre ? [genre] : undefined,
    page: p,
    before,
    after: 0,
    perPage: 24
  }, refresh);

  const media = (data.Page?.media || []).filter((m) => m.startDate?.year);
  let nextPage = null;
  const last = media[media.length - 1]?.startDate;
  if (data.Page?.pageInfo?.hasNextPage && last) {
    if (p < 208) {
      // 208 x 24 = 4992, just under AniList's 5,000-result query limit
      nextPage = `${before}.${p + 1}`;
    } else {
      const date = last.year * 10000 + (last.month || 0) * 100 + (last.day || 0);
      nextPage = `${date + 1 < before ? date + 1 : date}.1`;
    }
  }

  return {
    page: match ? String(page) : 1,
    nextPage,
    category,
    genre,
    results: media.map(toItem)
  };
}

const DETAILS_QUERY = `query ($id: Int) {
  Media(id: $id, type: MANGA) {
    id
    title { english romaji native }
    description
    startDate { year month day }
    coverImage { large extraLarge }
    bannerImage
    genres
    tags { name rank }
    averageScore
    popularity
    siteUrl
    countryOfOrigin
    format
    status
    volumes
    chapters
    staff(perPage: 4) { nodes { name { full } } }
  }
}`;

export async function anilistDetails(id) {
  const data = await anilist(DETAILS_QUERY, { id: Number(id) });
  const m = data.Media;
  if (!m) {
    const err = new Error("Book not found");
    err.status = 404;
    throw err;
  }
  const item = toItem(m);
  return {
    ...item,
    mediaType: "book",
    firstPublishDate: m.startDate?.year ? String(m.startDate.year) : "",
    genres: m.genres || [],
    tags: (m.tags || []).slice(0, 6).map((t) => t.name),
    chapters: m.chapters,
    volumes: m.volumes,
    status: m.status,
    authors: (m.staff?.nodes || []).map((s) => s.name.full),
    siteUrl: m.siteUrl
  };
}
