# Show Stopper

**Where every story leaves something behind.**

A cinematic discovery app for K-dramas, C-dramas, Thai dramas, Boys' Love (and GL) and books. Search or scan a title, see where it lives, filter by universe, country, language, genre, mood or cast, and keep a private shelf with progress, ratings, notes and a Memory Wall.

Built as a vanilla-JS single-page client with an Express + MongoDB API, following the design language in [`design.md`](design.md), the book experience in [`books.md`](books.md), and the live-search/stored-library guides in `guide.md` and [`guide 1.md`](guide%201.md).

---

## Quick start

No install, no build step.

1. Open `index.html` in Chrome, Edge or another modern browser.
   - On Windows you can just double-click it.
2. Or serve the folder locally (recommended if your browser is strict about `file://`):

```powershell
# if Python is available
python -m http.server 8080

# or with Node
npx serve .
```

Then open `http://localhost:8080`.

For **live TMDB / Open Library search** (and the live saved list), run the API server:

```powershell
cd server
npm install
npm run sync          # import the TMDB / Open Library library into MongoDB
npm start
```

Then open `http://localhost:4000`. Add your TMDB credential and `MONGODB_URI` to the root `.env` first. `npm run sync -- 2026 2026` imports a single year (recommended first); re-run it for the current year weekly. Without MongoDB the server still runs, but the stored library is empty.

The catalogue, Reading Room, filters, shelf and Memory Wall work offline. Google Fonts, poster/cover images, live search and external availability links need internet.

---

## What works

- **Home** - cinematic hero with manually switchable featured stories, your shelf strip, trending rail, mood finder, universes, collections, newest additions, faces, and on-screen pairings.
- **Universe pages** - K-Drama, C-Drama, Thai, Japanese and BL each have their own identity, genre/category/country discovery tiles, editorial collections, cast or pairing rails, and a link into Discover.
- **The Reading Room** - a dedicated book destination: K-Drama / C-Drama / Thai Drama / BL & Danmei / GL shelves, editorial reading lists, book-specific cards and filters, editions/availability, saved reading lists, "because you watched" picks, and verified book ↔ screen relationships on both sides (see `books.md`).
- **Live search** (`#/live`) - stored-library browsing and search through the local API: year-grouped results (newest first), a genre picker, 200 ms instant prefix search, pagination and a saved list. Requires the server; see `guide 1.md`.
- **Stored library** - `npm run sync` imports TMDB titles and Open Library books into MongoDB with search prefixes, genres, sections and release dates, so browsing and search are fast and work by year or genre.
- **Self-updating catalogue** - the TMDB catalogue merges into the app on load (six-hour refresh), so new shows appear without hand-editing names. Curated entries always win when the same show exists in both.
- **Language shelves** - K-Drama (Korean), C-Drama (Chinese), Thai, Japanese and BL pages pull up to 1,200 TMDB titles each, balancing TV and film, sorted newest first, and split into genre shelves with counts and lazy grids. Curated entries are merged in, and **Refresh from TMDB** updates on demand.
- **Keyword filters** - each universe has a drawer of the supplied taxonomy terms (Korean, Thai, Chinese, BL; GL omitted). The full shelf shows by default; applying a tag switches to only its matches, resolved against TMDB genres and keywords.
- **Smart search** - the search overlay answers locally first, then adds ranked TMDB matches with debounced requests, cancellation of stale queries and query caching.
- **Genre browser** (`#/genre/:name`) - local matches plus a paginated TMDB shelf for the genre; TMDB keyword fallback where its TV genre list has no match.
- **Release & status panel** - on any show detail page with a TMDB id: status, next episode/season and air date, last aired, seasons/episodes, network, a short overview and the sourced TMDB rating.
- **Scan / Search**
  - Instant catalogue search across titles, actors, authors and genres.
  - Camera barcode scanning for book ISBNs where the browser supports `BarcodeDetector`.
  - Manual ISBN lookup through the Open Library API, with cover and links.
- **Discover**
  - Search + filters for **type (series / film / book)**, **universe**, **country**, **language**, **genre**, **mood**, **episode range**, **book status**, **Boys' Love only**, and sorting.
  - Active filters as removable chips, result counts and a real empty state.
  - Filters are kept in the URL (`#/discover?universe=cdrama&genre=Romance`).
- **Detail pages** - synopsis, metadata, cast & characters, on-screen pairings, **where to find it**, **book completion status**, shelf status, episode tracker and progress, rating, private note, and explainable similar-title recommendations.
- **People** - actor profiles generated from catalogue credits and on-screen pairing pages that never imply a real-life relationship.
- **Collections** - 34 curated editorial shelves across K-Drama, C-Drama and BL; save, share, and create your own personal collections.
- **Mood finder** - combine moods and optionally narrow by universe or genre.
- **My Universe** - real local stats, watchlist tabs (including on hold), status changes, progress, ratings, notes, saved and personal collections, memory preview.
- **Memory Wall** - pin, edit and delete a memory (story + note + tag + date) as a polaroid scrapbook.
- **Profile & settings** - local display name, favourite universes, privacy preferences, JSON export and a full local-data reset.
- **Synced to your account** - shelf, notes, memories and settings follow you to every device you sign in on (through the local API), with a copy in `localStorage` so the app keeps working offline.

Everything is keyboard-accessible: `Ctrl/Cmd + K` or `/` opens search, `Esc` closes overlays, visible focus rings throughout.

---

## Project structure

```
show stopper/
├─ index.html            app shell, header, footer, search overlay
├─ design.md             the original design brief
├─ books.md              The Reading Room brief
├─ guide.md              live TMDB/Open Library search guide
├─ assets/
│  └─ styles.css         design tokens + all components
├─ data/
│  ├─ catalog.js         the curated catalogue (window.AFTERGLOW_DATA)
│  ├─ images.js          TMDB poster/backdrop + Open Library cover URLs
│  └─ keywords.js        keyword taxonomy for the universe filters
├─ js/
│  └─ app.js             router, rendering, filters, shelf, scan, memory wall, Reading Room, live search UI
├─ server/
│  ├─ package.json
│  └─ src/
│     ├─ index.js        Express entry (serves the app + API)
│     ├─ db.js           MongoDB connection
│     ├─ models.js       Mongoose models (titles, caches, saved)
│     ├─ sections.js     Thai / Chinese / K-Drama / BL rules
│     ├─ search.js       prefix index, query parsing and ranking
│     ├─ sync.js         TMDB / Open Library importer
│     ├─ routes/         media.js, saved.js, library.js
│     └─ services/       tmdb.js, books.js, discover.js
├─ README.md
└─ RUN.md                full run guide (static app + server)
```

The browser app has no build tooling. The optional server runs on Node/Express; MongoDB is optional.

---

## The demo dataset

`data/catalog.js` contains **83 real titles**: 55 series, 2 films and 26 books across Korean, Chinese, Japanese, Thai and English originals. 25 titles are tagged Boys' Love. The K-Drama, C-Drama, Thai and BL universes are derived from each title's `country` and `bl` flag, so a Thai BL can appear in both Thai Dramas and BL, and a Korean BL in both K-Dramas and BL. The catalogue also includes **34 editorial collections**, **8 Reading Room shelves** and **21 on-screen pairings**.

Each entry looks like this:

```js
{
  id: "bad-buddy",
  type: "show",                     // show | movie | book
  title: "Bad Buddy",
  originalTitle: "แค่เพื่อนครับเพื่อน",
  country: "Thailand",
  language: "Thai",
  year: 2021,
  network: "GMMTV",
  episodes: 12,
  genres: ["Rom-com", "Romance", "Drama"],
  bl: true,
  moods: ["chemistry", "happy-ending"],
  collectionIds: ["chemistry-department", "bangkok-heat"],
  synopsis: "…",
  cast: [{ actor: "Ohm Pawat", role: "Pat" }],
  availability: [
    { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Region varies" }
  ]
}
```

Books use a `book` object:

```js
book: { status: "Complete", format: "Web novel", chapters: 551, note: "…" }
```

**Honesty rules used while compiling it:** no invented ratings, release dates, episode counts or streaming claims. When a fact was uncertain, the field was omitted. Availability is marked *Official* or *Community*, and every show/film links to a live JustWatch check. Covers are **original procedural illustrations**, not official posters.

---

## Dataset research - the best sources for this app

These were checked against the live sites while building this demo. Use them together; no single dataset covers everything.

| Need | Best source | What you get | Access / licence notes |
|---|---|---|---|
| Asian drama metadata (K/J/Thai/Chinese) | [MyDramaList](https://mydramalist.com) | Titles, episodes, cast, genres, countries, synopses, community ratings | No official public API. [API requests](https://mydramalist.com/api_request) are reviewed per project. Respect their terms and don't scrape aggressively. |
| Films + shows + availability API | [TMDB](https://developer.themoviedb.org) | TV/movie metadata, posters, countries, genres, **watch providers** | Free API key for non-commercial use. Watch-provider data is powered by **JustWatch** and requires attribution. |
| Where to watch | [JustWatch](https://www.justwatch.com) / TMDB watch providers | Per-country streaming/rental/buy availability | JustWatch's own API is commercial. TMDB's provider endpoint is the practical free route (attribute JustWatch). |
| Book metadata + barcode lookup | [Open Library](https://openlibrary.org/developers/api) | Editions, authors, covers, ISBN lookup, search | Free API, 1 req/s (3 req/s with a `User-Agent` + email). Data dumps available. |
| Book interactions / recommendations | [Goodreads Book Graph (UCSD)](https://cseweb.ucsd.edu/~jmcauley/datasets/goodreads.html) | ~2.36M books, 876k users, 228M interactions, reviews, genre subsets | Academic use only; do not redistribute. Great for a recommender prototype. |
| BL catalogue | [World of BL](https://world-of-bl.com) | BL series by country, production info | Community wiki - verify before publishing. |
| Thai official releases | [GMMTV on YouTube](https://www.youtube.com/@GMMTV) | Full episodes for many Thai series | Official channel; some episodes are region-locked. |
| Anime / Japanese animation | [AniList](https://anilist.co) | GraphQL API with anime metadata | Free API; respect rate limits. |
| K-drama starter dataset | [Kaggle: Korean Drama 2015-23](https://www.kaggle.com/datasets/chanoncharuchinda/korean-drama-2015-23-actor-and-reviewmydramalist) | Scraped MyDramaList data with actors and reviews | Check the dataset licence on Kaggle. Good for a recommender experiment. |
| Web novel completion status | [NovelUpdates](https://www.novelupdates.com) | Status, chapter counts, links | Respect the site; use for reference, not bulk scraping. |

### Recommended stack for going further

1. **Catalogue:** TMDB API for films/series metadata + posters (legal, documented), supplemented with MyDramaList for Asian-drama-specific fields (request access first). Use World of BL for BL tags.
2. **Availability:** TMDB `/watch/providers` endpoints, with JustWatch attribution and a per-country selector.
3. **Books:** Open Library for metadata and barcode/ISBN lookup; the Goodreads graph if you want "readers also liked" recommendations; NovelUpdates for web-novel completion status.
4. **Scanning:** `BarcodeDetector` (Chromium browsers) + Open Library `search.json?isbn=…`.
5. **Images:** official poster art through the APIs' own image CDNs, following each provider's terms - never scrape or rehost posters without permission.

### How to plug in real data

The UI reads everything through `window.AFTERGLOW_DATA`. Keep the same shape and you can swap in an export:

1. Fetch/enrich titles from your chosen sources into the schema above (`id`, `type`, `title`, `language`, `genres`, `availability`, optional `book`, …).
2. Replace the `titles` array (and `collections`, `pairings`, `moods`, `heroIds`) in `data/catalog.js`.
3. If you add a backend, move `localStorage` access in `js/app.js` behind API calls - the storage helpers (`load` / `save`) and the live-search client id are the only places that touch it.

---

## Design notes

`design.md` defines Show Stopper's visual system: Midnight Ink `#171820`, Charcoal Plum `#242431`, champagne `#C49A78`, warm ivory `#E9DED2`, Cormorant Garamond headlines and DM Sans UI text, editorial spacing, restrained accents and cinematic atmosphere.

The primary universes are **K-dramas, C-dramas, Thai dramas and BL**, with books in **The Reading Room** and other regions alongside them in Discover and the collections. `books.md` shapes the Reading Room and `guide.md` shapes the optional live-search server. The brand, palette, typography and overall tone follow `design.md`.

---

## Honest limitations

- **Availability is not real-time.** Platform notes are community-compiled and vary by region; the app always offers a live JustWatch check. This is a demo, not licensed availability data.
- **Book completion is a snapshot.** Serialized works can change; the UI says so and links to sources.
- **Camera scanning depends on the browser.** `BarcodeDetector` is not supported everywhere; manual ISBN entry and title search always work.
- **Account sync depends on the API.** Shelf, notes and memories are stored per account in MongoDB and mirrored in `localStorage`; without the server (or after clearing site data) only the local copy is available.
- **The backend is local.** The Express server in `server/` powers the stored library, live TMDB/Open Library search and the saved list. MongoDB holds the synced library; it is not a hosted service. ISBN lookup and Google Fonts also need internet.
- **Imagery is third-party.** Posters and backdrops come from TMDB, book covers from Open Library, with procedural illustrations as fallbacks. Show Stopper does not claim official artwork.

---

## Credits & attribution

- Metadata concepts and platform names belong to their respective services: MyDramaList, TMDB, JustWatch, Netflix, Viki, iQIYI, Crunchyroll, GMMTV, Open Library, Goodreads, Seven Seas, Webtoon, NovelUpdates.
- Poster and backdrop imagery from **TMDB**. This product uses the TMDB API but is not endorsed or certified by TMDB.
- Streaming availability, when integrated for real, must credit **JustWatch** as its source.
- Book data from **Open Library**, © Internet Archive contributors.
- All synopses in this demo are original summaries, not copied marketing copy.
