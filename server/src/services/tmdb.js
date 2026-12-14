const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p/";

export async function tmdb(path, params = {}) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  }

  const headers = { accept: "application/json" };
  if (process.env.TMDB_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${process.env.TMDB_ACCESS_TOKEN}`;
  } else {
    url.searchParams.set("api_key", process.env.TMDB_API_KEY);
  }

  let res;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      res = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
      break;
    } catch (err) {
      lastError = err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  if (!res) throw lastError;
  if (!res.ok) {
    const err = new Error(`TMDB request failed (${res.status})`);
    err.status = res.status === 404 ? 404 : 502;
    throw err;
  }
  return res.json();
}

export const image = (path, size = "w500") => (path ? IMG + size + path : null);

// Movies and series use different field names, so make them the same
export function normalize(item, mediaType = item.media_type) {
  return {
    key: `${mediaType}:${item.id}`,
    tmdbId: item.id,
    mediaType,
    title: item.title || item.name,
    overview: item.overview,
    image: image(item.poster_path),
    year: (item.release_date || item.first_air_date || "").slice(0, 4),
    rating: item.vote_average,
    language: item.original_language,
    countries: item.origin_country || [],
    genreIds: item.genre_ids || [],
    popularity: item.popularity
  };
}
