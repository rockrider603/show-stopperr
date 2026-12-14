import { Router } from "express";
import { Cache, MangaBaka } from "../models.js";
import { plainText } from "../text.js";

const router = Router();
const BASE = "https://api.mangabaka.org";
const SIZE = 24;
const PAGE_SIZE = 100;
const TYPES = { MANGA: "manga", MANHWA: "manhwa", MANHUA: "manhua", LIGHT_NOVEL: "novel", GRAPHIC_NOVEL: "manga", COMIC: "manga" };
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function cachedJson(url) {
  const key = `mangabaka:${url}`;
  const hit = await Cache.findOne({ key }).lean();
  if (hit) return hit.payload;

  const res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    throw Object.assign(new Error(`MangaBaka request failed (${res.status})`),
      { status: res.status === 404 ? 404 : 502 });
  }
  const payload = await res.json();
  await Cache.updateOne({ key }, { payload, createdAt: new Date() }, { upsert: true });
  return payload;
}

const seriesUrl = (id, full = false) =>
  `${BASE}/v2/series/${encodeURIComponent(id)}${full ? "?schema=full" : ""}`;

function pickTitle(record) {
  const titles = Array.isArray(record.titles) ? record.titles : [];
  const title = titles.find((t) => t.language === "en" && t.is_primary)
    || titles.find((t) => t.language === "en")
    || titles.find((t) => t.is_primary)
    || titles[0];
  return title?.title || "";
}

function toItem(record) {
  const start = record.published?.start_date || "";
  const genres = (Array.isArray(record.tags) ? record.tags : [])
    .filter((t) => t.is_genre && !t.is_spoiler)
    .map((t) => t.name)
    .filter(Boolean);
  return {
    key: `book:mangabaka-${record.id}`,
    mediaType: "book",
    title: pickTitle(record) || "Untitled",
    overview: plainText(record.description),
    image: record.cover?.x350 || record.cover?.x250 || record.cover?.raw || null,
    year: start ? Number(start.slice(0, 4)) : null,
    releaseDate: start || null,
    genres,
    creators: [...new Set([
      ...(Array.isArray(record.authors) ? record.authors : [record.authors]),
      ...(Array.isArray(record.artists) ? record.artists : [record.artists])
    ].filter(Boolean))],
    rating: record.rating || null,
    chapters: record.total_chapters || null,
    volumes: record.final_volume || null,
    source: "MangaBaka",
    sourceId: String(record.id),
    sourceUrl: record.canonical_url || null
  };
}

// A merged record points at the surviving one.
async function resolveRecord(record) {
  if (record.state !== "merged" || !record.merged_with) return record;
  const target = typeof record.merged_with === "object" ? record.merged_with.id : record.merged_with;
  if (!target) return null;
  try {
    const payload = await cachedJson(seriesUrl(target));
    return payload.data || null;
  } catch (err) {
    return null;
  }
}

router.get("/", async (req, res, next) => {
  const category = String(req.query.category || "");
  const type = TYPES[category];
  if (!type) return next();

  const q = String(req.query.q || "").trim().slice(0, 100);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  // The imported official dump is complete, so it can be sorted by year.
  if (await MangaBaka.exists({ type })) {
    const genre = String(req.query.genre || "").trim().slice(0, 60);
    const filter = { type, ...(q ? { title: new RegExp(escapeRe(q), "i") } : {}), ...(genre ? { genres: genre } : {}) };
    const [total, rows] = await Promise.all([
      MangaBaka.countDocuments(filter),
      MangaBaka.find(filter)
        .sort({ year: -1, startDate: -1, title: 1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean()
    ]);
    const totalPages = Math.ceil(total / PAGE_SIZE);
    return res.json({
      page,
      totalPages,
      nextPage: page < totalPages ? page + 1 : null,
      results: rows.map((r) => ({
        key: `book:mangabaka-${r.seriesId}`,
        mediaType: "book",
        title: r.title,
        overview: "",
        image: r.image || null,
        year: r.year || null,
        releaseDate: r.startDate || null,
        genres: r.genres || [],
        creators: r.creators || [],
        rating: r.rating || null,
        source: "MangaBaka",
        sourceId: String(r.seriesId)
      }))
    });
  }

  // Before the import runs, fall back to the live search API.

  const url = new URL("/v2/series/search", BASE);
  if (q) url.searchParams.set("q", q);
  url.searchParams.set("limit", "100");
  url.searchParams.set("page", String(page));

  const payload = await cachedJson(url.toString());
  const rows = Array.isArray(payload.data) ? payload.data : [];

  const results = [];
  const seen = new Set();
  for (const row of rows) {
    if (row.type !== type) continue;
    const record = await resolveRecord(row);
    if (!record || seen.has(record.id)) continue;
    seen.add(record.id);
    results.push(toItem(record));
    if (results.length >= SIZE) break;
  }

  res.json({
    page,
    totalPages: Math.ceil((payload.pagination?.count || 0) / 100),
    nextPage: payload.pagination?.next ? page + 1 : null,
    results
  });
});

router.get("/details/book/:id", async (req, res, next) => {
  const id = req.params.id.match(/^mangabaka-(\d+)$/)?.[1];
  if (!id) return next();
  res.json(await mangabakaDetails(id));
});

export async function mangabakaDetails(id) {
  const payload = await cachedJson(seriesUrl(id, true));
  const record = payload.data;
  if (!record) {
    throw Object.assign(new Error("Book not found"), { status: 404 });
  }
  return toItem(record);
}

export default router;
