import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import { Title, Cache } from './models.js';
import { tmdb, normalize } from './services/tmdb.js';
import { SECTIONS, isBLKeyword } from './sections.js';
import { prefixes } from './search.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NOW = new Date();
const FROM = Number(process.argv[2]) || 2000;
const TO = Number(process.argv[3]) || NOW.getFullYear();
const MAX_PAGES = 5; // 100 titles per section, type and year. Raise for more.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Make movie and TV genre names match
const RENAME = {
  'Action & Adventure': ['Action', 'Adventure'],
  'Sci-Fi & Fantasy': ['Science Fiction', 'Fantasy'],
  'War & Politics': ['War'],
};

async function genreMap(type) {
  const { genres } = await tmdb(`/genre/${type}/list`);
  return new Map(genres.map((g) => [g.id, RENAME[g.name] || [g.name]]));
}

async function keywordIds(queries, test) {
  const ids = new Set();
  for (const query of queries) {
    const { results } = await tmdb('/search/keyword', { query });
    results.filter((k) => test(k.name)).forEach((k) => ids.add(k.id));
  }
  return [...ids].join('|');
}

async function save(docs) {
  if (!docs.length) return;
  await Title.bulkWrite(docs.map(({ genres, section, ...doc }) => ({
    updateOne: {
      filter: { key: doc.key },
      update: {
        $set: { ...doc, syncedAt: new Date() },
        $addToSet: {
          genres: { $each: genres },
          ...(section && { sections: section }),
        },
      },
      upsert: true,
    },
  })));
}

async function importPages(type, year, filters, genres, section, extraGenres = []) {
  const dateField = type === 'movie' ? 'primary_release_date' : 'first_air_date';
  const end = year === NOW.getFullYear() ? NOW.toISOString().slice(0, 10) : `${year}-12-31`;

  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await tmdb(`/discover/${type}`, {
      ...filters,
      [`${dateField}.gte`]: `${year}-01-01`,
      [`${dateField}.lte`]: end,
      sort_by: 'popularity.desc',
      include_adult: false,
      page,
    });

    await save(data.results.map((r) => {
      const item = normalize(r, type);
      const originalTitle = r.original_title || r.original_name;
      return {
        key: item.key,
        tmdbId: item.tmdbId,
        mediaType: type,
        title: item.title,
        originalTitle,
        overview: item.overview,
        image: item.image,
        year,
        releaseDate: r.release_date || r.first_air_date || null,
        popularity: item.popularity,
        rating: item.rating,
        searchPrefixes: prefixes(item.title, originalTitle),
        genres: [...item.genreIds.flatMap((id) => genres.get(id) || []), ...extraGenres],
        section,
      };
    }));

    await wait(100);
    if (page >= data.total_pages) break;
  }
}

async function importTMDB() {
  const maps = { movie: await genreMap('movie'), tv: await genreMap('tv') };
  const bl = await keywordIds(["boys' love", 'boys love', 'yaoi'], isBLKeyword);
  // TMDB has no Romance genre for TV, so use the keyword
  const romance = await keywordIds(['romance'], (n) => n.toLowerCase() === 'romance');

  for (let year = TO; year >= FROM; year--) {
    for (const [name, section] of Object.entries(SECTIONS)) {
      const filters = { ...section.discover };
      if (name === 'kdrama') filters.without_genres = '16,10764,10767';
      if (name === 'bl') {
        if (!bl) continue;
        filters.with_keywords = bl;
      }
      for (const type of section.types) {
        await importPages(type, year, filters, maps[type], name);
        // Tag romantic TV shows in the same section
        if (type === 'tv' && romance && name !== 'bl') {
          await importPages(type, year, { ...filters, with_keywords: romance },
            maps.tv, name, ['Romance']);
        }
        if (type === 'tv' && romance && name === 'bl') {
          // BL is a romance category
          await importPages(type, year, filters, maps.tv, name, ['Romance']);
        }
      }
      console.log(`Imported ${name} ${year}`);
    }
  }
}

async function importBooks() {
  const genres = ['Romance', 'Fantasy', 'Mystery', 'Comedy', 'Thriller', 'Boys Love'];

  for (let year = TO; year >= Math.max(FROM, 2015); year--) {
    for (const genre of genres) {
      const params = new URLSearchParams({
        q: `subject:"${genre.toLowerCase()}" first_publish_year:${year}`,
        limit: 50,
        fields: 'key,title,cover_i',
      });
      const res = await fetch(`https://openlibrary.org/search.json?${params}`, {
        headers: { 'User-Agent': 'AFTERGLOW/1.0 (local demo)' },
      });
      if (!res.ok) continue;
      const { docs } = await res.json();

      await save(docs.map((b) => ({
        key: `book:${b.key.split('/').pop()}`,
        mediaType: 'book',
        title: b.title,
        image: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-L.jpg` : null,
        year,
        searchPrefixes: prefixes(b.title),
        genres: [genre],
        section: 'books',
      })));
      await wait(1100); // be gentle with Open Library
    }
    console.log(`Imported books ${year}`);
  }
}

await connectDB();
await Title.init(); // build indexes
await importTMDB();
await importBooks();
await Cache.deleteMany({});
await mongoose.disconnect();
