import { Router } from 'express';
import { Title } from '../models.js';
import { clean, words, parseQuery, score } from '../search.js';

const router = Router();
const SIZE = 24;
const NEWEST = { year: -1, releaseDate: -1, popularity: -1, _id: 1 };
const FIELDS = 'key mediaType title originalTitle overview image year genres popularity';
const VALID = ['thai', 'chinese', 'kdrama', 'bl', 'books'];

const inSection = (s) => ({
  $or: [{ sections: s }, { manualSections: s }],
  year: { $ne: null },
});

router.get('/genres', async (req, res) => {
  const section = String(req.query.section);
  if (!VALID.includes(section)) return res.status(400).json({ message: 'Unknown section' });
  res.json((await Title.distinct('genres', inSection(section))).sort());
});

router.get('/search', async (req, res, next) => {
  const section = String(req.query.section);
  // Sections the stored library does not own (e.g. "all") fall through to the
  // live TMDB/Open Library search in media.js instead of failing here.
  if (!VALID.includes(section)) return next();

  const q = String(req.query.q || '').slice(0, 100);
  const genre = String(req.query.genre || '');
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 500);
  const skip = (page - 1) * SIZE;

  const base = { ...inSection(section), ...(genre && { genres: genre }) };
  const find = (filter) => Title.find(filter).select(FIELDS);

  // Browsing: newest year first
  if (!clean(q)) {
    const [results, total] = await Promise.all([
      find(base).sort(NEWEST).skip(skip).limit(SIZE).lean(),
      Title.countDocuments(base),
    ]);
    return res.json({ page, totalPages: Math.ceil(total / SIZE), results });
  }

  const parsed = parseQuery(q);
  const hasFilter = parsed.genres.length > 0 || parsed.year !== null;

  const candidates = await find({ ...base, searchPrefixes: { $all: words(q) } })
    .sort({ popularity: -1 }).limit(200).lean();
  const hits = candidates
    .map((d) => ({ ...d, score: score(d, clean(q)) }))
    .sort((a, b) => b.score - a.score || b.year - a.year || b.popularity - a.popularity);

  if (!hasFilter) {
    // Not in the database: fall through to the live search in media.js
    if (!hits.length && !genre) return next();
    return res.json({
      page, totalPages: Math.ceil(hits.length / SIZE), results: hits.slice(skip, skip + SIZE),
    });
  }

  const top = hits.slice(0, SIZE);
  const and = [{ key: { $nin: top.map((h) => h.key) } }];
  if (parsed.genres.length) and.push({ genres: { $all: parsed.genres } });
  if (parsed.year) and.push({ year: parsed.year });
  if (parsed.rest.length) and.push({ searchPrefixes: { $all: parsed.rest } });
  const filter = { ...base, $and: and };

  const [matches, total] = await Promise.all([
    find(filter).sort(NEWEST).skip(skip).limit(SIZE).lean(),
    Title.countDocuments(filter),
  ]);
  res.json({
    page,
    totalPages: Math.max(Math.ceil(total / SIZE), top.length ? 1 : 0),
    results: page === 1 ? [...top, ...matches] : matches,
  });
});

export default router;
