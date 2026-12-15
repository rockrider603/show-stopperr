const from = (item, langs, countries) =>
  langs.includes(item.language) || (item.countries || []).some((c) => countries.includes(c));

export const SECTIONS = {
  thai: {
    types: ["movie", "tv"],
    match: (i) => from(i, ["th"], ["TH"]),
    discover: { with_origin_country: "TH" }
  },
  chinese: {
    types: ["movie", "tv"],
    // TMDB uses "cn" for Cantonese
    match: (i) => from(i, ["zh", "cn"], ["CN", "HK", "TW"]),
    discover: { with_origin_country: "CN|HK|TW" }
  },
  kdrama: {
    types: ["tv"],
    // Leave out animation, reality and talk shows
    match: (i) =>
      i.mediaType === "tv" &&
      from(i, ["ko"], ["KR"]) &&
      !(i.genreIds || []).some((g) => [16, 10764, 10767].includes(g)),
    discover: { with_origin_country: "KR", with_genres: "18" } // 18 = Drama
  },
  japanese: {
    types: ["movie", "tv"],
    match: (i) => from(i, ["ja"], ["JP"]),
    discover: { with_origin_country: "JP" }
  },
  bl: {
    types: ["movie", "tv"],
    match: () => true, // checked by keyword instead
    discover: {}
  }
};

export const SECTION_LABEL = {
  thai: "Thai",
  chinese: "Chinese",
  kdrama: "K-Drama",
  japanese: "Japanese",
  bl: "BL",
  books: "Books"
};

export const isBLKeyword = (name) =>
  /\bboys? love\b|\byaoi\b|^bl$/.test(name.toLowerCase().replace(/['’]/g, ""));
