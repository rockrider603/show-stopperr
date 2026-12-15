import { Router } from "express";
import { Cache } from "../models.js";
import { plainText } from "../text.js";

const router = Router();
const ENDPOINT = "https://api.hardcover.app/v1/graphql";
const PAGE_SIZE = 100;
const MAX_PAGE = 5000;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

// Only the token lives in .env; it never reaches the browser.
const token = () => process.env.HARDCOVER_API_KEY || process.env.HARDCOVER_API_TOKEN;

const FICTION_FILTER = `taggings: { tag: { tag: { _eq: "Fiction" } } }`;

const FICTION_PAGE = `query FictionPage($limit: Int!, $offset: Int!) {
  books(
    where: { ${FICTION_FILTER} }
    limit: $limit
    offset: $offset
    order_by: [{ release_year: desc_nulls_last }, { id: desc }]
  ) {
    id
    slug
    title
    subtitle
    description
    release_date
    release_year
    rating
    ratings_count
    pages
    image { url }
    cached_contributors
  }
}`;

const FICTION_COUNT = `query FictionCount {
  books_aggregate(where: { ${FICTION_FILTER} }) { aggregate { count } }
}`;

const GENRE_FILTER = `taggings: { tag: { tag_category_id: { _eq: 1 }, tag: { _eq: $genre } } }`;

const GENRE_PAGE = `query GenrePage($limit: Int!, $offset: Int!, $genre: String) {
  books(
    where: { ${GENRE_FILTER} }
    limit: $limit
    offset: $offset
    order_by: [{ release_year: desc_nulls_last }, { id: desc }]
  ) {
    id
    slug
    title
    subtitle
    description
    release_date
    release_year
    rating
    ratings_count
    pages
    image { url }
    cached_contributors
  }
}`;

const GENRE_COUNT = `query GenreCount($genre: String) {
  books_aggregate(where: { ${GENRE_FILTER} }) { aggregate { count } }
}`;

const GENRE_TAGS = `query GenreTags {
  tags(where: { tag_category_id: { _eq: 1 } }, order_by: { count: desc }, limit: 24) { tag }
}`;

const BOOK_DETAILS = `query BookDetails($id: Int!) {
  books_by_pk(id: $id) {
    id
    slug
    title
    subtitle
    description
    release_date
    release_year
    rating
    ratings_count
    pages
    image { url }
    cached_contributors
  }
}`;

function mapError(status, payload) {
  if (status === 401) return Object.assign(new Error("The book service token needs refreshing on the server."), { status: 503 });
  if (status === 403) return Object.assign(new Error("The book service refused this request."), { status: 502 });
  if (status === 429) return Object.assign(new Error("The book service is busy. Try again shortly."), { status: 429 });
  const detail = payload?.errors?.[0]?.message;
  return Object.assign(new Error(detail ? "The book service could not answer that." : "The book service is unavailable."), { status: 502 });
}

async function hardcover(queryName, query, variables, refresh = false) {
  if (!token()) {
    throw Object.assign(new Error("The book service is not configured."), { status: 503 });
  }
  const key = `hardcover:v1:${queryName}:${JSON.stringify(variables)}`;
  if (refresh) await Cache.deleteOne({ key });
  const hit = await Cache.findOne({ key }).lean();
  if (hit && Date.now() - new Date(hit.createdAt).getTime() < CACHE_TTL_MS) return hit.payload;

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token()}`,
      "user-agent": "ShowStopper/1.0"
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15000)
  }).catch((err) => {
    throw Object.assign(new Error("The book service timed out. Try again."), { status: 504 });
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.errors?.length) throw mapError(res.status, payload);

  await Cache.updateOne({ key }, { payload: payload.data, createdAt: new Date() }, { upsert: true });
  return payload.data;
}

function toItem(b) {
  const rawYear = b.release_year || (b.release_date ? Number(String(b.release_date).slice(0, 4)) : null);
  const maxYear = new Date().getFullYear() + 2;
  const year = Number.isFinite(Number(rawYear)) && Number(rawYear) > 0 && Number(rawYear) <= maxYear ? Number(rawYear) : null;
  const creators = [...new Set((b.cached_contributors || []).map((c) => c.author?.name).filter(Boolean))];
  return {
    key: `book:hardcover-${b.id}`,
    mediaType: "book",
    title: b.title || "Untitled",
    subtitle: b.subtitle || "",
    overview: plainText(b.description),
    image: b.image?.url || null,
    year,
    releaseDate: /^\d{4}-\d{2}-\d{2}$/.test(String(b.release_date || "")) ? b.release_date : null,
    genres: [],
    creators,
    rating: b.rating || null,
    pages: b.pages || null,
    source: "Hardcover",
    sourceId: String(b.id),
    sourceUrl: b.slug ? `https://hardcover.app/books/${b.slug}` : null
  };
}

// Newest year first; unknown years last. Dates are validated because some
// upstream release dates are malformed.
function compareNewestFirst(a, b) {
  const yearA = Number.isFinite(Number(a.year)) ? Number(a.year) : -Infinity;
  const yearB = Number.isFinite(Number(b.year)) ? Number(b.year) : -Infinity;
  if (yearA !== yearB) return yearB - yearA;
  const dateA = a.releaseDate || "";
  const dateB = b.releaseDate || "";
  if (dateA !== dateB) return dateB.localeCompare(dateA);
  const titleOrder = String(a.title || "").localeCompare(String(b.title || ""), undefined, { sensitivity: "base" });
  return titleOrder || String(a.key || "").localeCompare(String(b.key || ""));
}

const FIELDS = `id slug title subtitle description release_date release_year
  rating ratings_count pages image { url } cached_contributors`;

const SEARCH = `query BookSearch($q: String!, $page: Int!) {
  search(query: $q, query_type: "Book", per_page: 25, page: $page) { ids results }
}`;

const BY_IDS = `query ByIds($ids: [Int!]) {
  books(where: { id: { _in: $ids } }) { ${FIELDS} }
}`;

const BY_IDS_GENRE = `query ByIdsGenre($ids: [Int!], $genre: String) {
  books(where: { id: { _in: $ids }, ${GENRE_FILTER} }) { ${FIELDS} }
}`;

async function searchFiction(q, genre, page, refresh) {
  const found = (await hardcover("BookSearch", SEARCH, { q, page }, refresh)).search;
  const ids = (found?.ids || []).map(Number);
  const data = !ids.length ? { books: [] } : genre
    ? await hardcover("ByIdsGenre", BY_IDS_GENRE, { ids, genre }, refresh)
    : await hardcover("ByIds", BY_IDS, { ids }, refresh);

  // Keep the search engine's best-match order. Do not sort by year here.
  const byId = new Map(data.books.map((b) => [b.id, b]));
  const results = ids.map((id) => byId.get(id)).filter(Boolean).map(toItem);
  const totalPages = Math.ceil((found?.results?.found || 0) / 25);
  return { page, totalPages, results };
}

router.get("/genres", async (req, res) => {
  const data = await hardcover("GenreTags", GENRE_TAGS, {});
  res.json((data?.tags || []).map((t) => t.tag).filter(Boolean));
});

router.get("/", async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), MAX_PAGE);
  const genre = String(req.query.genre || "").trim().slice(0, 60);
  const offset = (page - 1) * PAGE_SIZE;
  const refresh = req.query.refresh === "1";
  const q = String(req.query.q || "").trim().slice(0, 100);
  if (q) return res.json(await searchFiction(q, genre, page, refresh));

  const [data, countData] = genre
    ? await Promise.all([
      hardcover("GenrePage", GENRE_PAGE, { limit: PAGE_SIZE, offset, genre }, refresh),
      hardcover("GenreCount", GENRE_COUNT, { genre }, refresh)
    ])
    : await Promise.all([
      hardcover("FictionPage", FICTION_PAGE, { limit: PAGE_SIZE, offset }, refresh),
      hardcover("FictionCount", FICTION_COUNT, {}, refresh)
    ]);
  const count = countData?.books_aggregate?.aggregate?.count || 0;
  const totalPages = Math.min(Math.ceil(count / PAGE_SIZE), MAX_PAGE);
  const results = (data?.books || []).map(toItem).sort(compareNewestFirst);

  res.json({ page, totalPages, nextPage: page < totalPages ? page + 1 : null, count, genre: genre || null, results });
});

router.get("/details/book/:id", async (req, res, next) => {
  const id = req.params.id.match(/^hardcover-(\d+)$/)?.[1];
  if (!id) return next();
  res.json(await hardcoverDetails(id));
});

export async function hardcoverDetails(id) {
  const data = await hardcover("BookDetails", BOOK_DETAILS, { id: Number(id) });
  const book = data?.books_by_pk;
  if (!book) throw Object.assign(new Error("Book not found"), { status: 404 });
  return toItem(book);
}

export default router;
