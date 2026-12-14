export function clean(text = '') {
  return text
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // accents only
    .normalize('NFC')                                 // rebuild Korean letters
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')            // keeps Thai vowel marks
    .trim();
}

export function prefixes(...titles) {
  const out = new Set();
  for (const title of titles) {
    for (const word of clean(title).split(' ').filter(Boolean)) {
      for (let n = 1; n <= Math.min(word.length, 15); n++) out.add(word.slice(0, n));
    }
  }
  return [...out];
}

export const words = (text) => clean(text).split(' ').filter(Boolean).map((w) => w.slice(0, 15));

const ALIASES = {
  'science fiction': 'Science Fiction', 'sci fi': 'Science Fiction', scifi: 'Science Fiction',
  romance: 'Romance', romantic: 'Romance', comedy: 'Comedy', funny: 'Comedy',
  drama: 'Drama', action: 'Action', adventure: 'Adventure', thriller: 'Thriller',
  horror: 'Horror', mystery: 'Mystery', crime: 'Crime', fantasy: 'Fantasy',
  animation: 'Animation', family: 'Family', history: 'History', historical: 'History',
};

export function parseQuery(q) {
  let rest = ` ${clean(q)} `;
  const genres = [];
  for (const [alias, genre] of Object.entries(ALIASES)) {
    if (rest.includes(` ${alias} `)) {
      genres.push(genre);
      rest = rest.replace(` ${alias} `, ' ');
    }
  }
  const year = rest.match(/ (19|20)\d{2} /)?.[0];
  if (year) rest = rest.replace(year, ' ');
  return { genres: [...new Set(genres)], year: year ? Number(year) : null, rest: words(rest) };
}

export function score(doc, q) {
  const titles = [clean(doc.title), clean(doc.originalTitle)];
  if (titles.includes(q)) return 100;
  return titles.some((t) => t.startsWith(q)) ? 60 : 30;
}
