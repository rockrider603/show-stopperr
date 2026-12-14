/* Import the official MangaBaka series dump into the compact catalogue.
   Usage: npm run import:mangabaka -- <series.sqlite>
   Terms: CC BY-NC-SA 4.0 (mangabaka.org). */
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: path.join(ROOT, ".env") });

const { MangaBaka } = await import("./models.js");

const file = process.argv[2];
if (!file) {
  console.error("Pass the dump file: npm run import:mangabaka -- <series.sqlite>");
  process.exit(1);
}

const KEEP = ["manga", "manhwa", "manhua", "novel"];
const CHUNK = 900;
const db = new DatabaseSync(file, { readOnly: true });

const parseJson = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
};

function pickTitle(titles) {
  const en = titles.find((t) => t.language === "en" && t.is_primary)
    || titles.find((t) => t.language === "en")
    || titles.find((t) => t.is_primary)
    || titles[0];
  return en?.title || "";
}

await mongoose.connect(process.env.MONGODB_URI);
console.log("connected · importing", path.basename(file));

const selectSeries = db.prepare(
  `SELECT id, type, published_start_date, cover_raw, authors, artists
   FROM series WHERE type IN (${KEEP.map(() => "?").join(",")}) AND id > ? ORDER BY id LIMIT ${CHUNK}`
);
const marks = null; // chunk size is fixed in the query above

let lastId = 0;
let imported = 0;
let read = 0;

for (;;) {
  const rows = selectSeries.all(...KEEP, lastId);
  if (!rows.length) break;
  const ids = rows.map((r) => r.id);
  lastId = ids[ids.length - 1];
  read += rows.length;

  const ph = ids.map(() => "?").join(",");
  const titles = db.prepare(`SELECT series_id, language, title, is_primary FROM series_titles WHERE series_id IN (${ph})`).all(...ids);
  const tags = db.prepare(`SELECT st.series_id, t.name FROM series_tags st JOIN tags t ON t.id = st.tag_id WHERE st.series_id IN (${ph}) AND t.is_genre = 1 AND st.is_spoiler = 0`).all(...ids);
  const stats = db.prepare(`SELECT series_id, rating FROM series_stats WHERE series_id IN (${ph})`).all(...ids);

  const titleMap = new Map();
  for (const t of titles) {
    if (!titleMap.has(t.series_id)) titleMap.set(t.series_id, []);
    titleMap.get(t.series_id).push(t);
  }
  const tagMap = new Map();
  for (const t of tags) {
    if (!tagMap.has(t.series_id)) tagMap.set(t.series_id, []);
    tagMap.get(t.series_id).push(t.name);
  }
  const ratingMap = new Map(stats.map((s) => [s.series_id, s.rating]));

  const ops = [];
  for (const row of rows) {
    const start = row.published_start_date || "";
    const doc = {
      seriesId: row.id,
      type: row.type,
      title: pickTitle(titleMap.get(row.id) || []),
      year: start ? Number(start.slice(0, 4)) : null,
      startDate: start || null,
      image: row.cover_raw || null,
      genres: [...new Set(tagMap.get(row.id) || [])].slice(0, 8),
      creators: [...new Set([...parseJson(row.authors), ...parseJson(row.artists)])],
      rating: ratingMap.get(row.id) || null
    };
    if (!doc.title) continue;
    ops.push({ updateOne: { filter: { seriesId: doc.seriesId }, update: { $set: doc }, upsert: true } });
  }
  if (ops.length) await MangaBaka.bulkWrite(ops, { ordered: false });
  imported += ops.length;
  console.log(`  ${imported} imported (${read} read)`);
}

db.close();
const total = await MangaBaka.countDocuments();
console.log(`done · imported ${imported} · collection now ${total}`);
await mongoose.disconnect();
