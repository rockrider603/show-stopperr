const cover = (id) => (id ? `https://covers.openlibrary.org/b/id/${id}-L.jpg` : null);
const headers = { "User-Agent": "AFTERGLOW/1.0 (local demo)" };

async function getJson(url) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    const err = new Error(`Book request failed (${res.status})`);
    err.status = 502;
    throw err;
  }
  return res.json();
}

export async function searchBooks(q, page = 1) {
  const params = new URLSearchParams({
    q: q || "boys love",
    page,
    limit: 20,
    fields: "key,title,author_name,first_publish_year,cover_i,language"
  });
  const data = await getJson(`https://openlibrary.org/search.json?${params}`);
  return {
    page,
    totalPages: Math.min(50, Math.ceil(data.numFound / 20)),
    results: data.docs.map((b) => ({
      key: `book:${b.key.split("/").pop()}`,
      mediaType: "book",
      title: b.title,
      overview: b.author_name ? `By ${b.author_name.join(", ")}` : "",
      image: cover(b.cover_i),
      year: String(b.first_publish_year || "")
    }))
  };
}

export async function bookDetails(id) {
  const b = await getJson(`https://openlibrary.org/works/${id}.json`);
  return {
    key: `book:${id}`,
    mediaType: "book",
    title: b.title,
    overview: typeof b.description === "string" ? b.description : b.description?.value || "",
    image: cover(b.covers?.[0]),
    subjects: b.subjects || [],
    firstPublishDate: b.first_publish_date || "",
    sourceUrl: `https://openlibrary.org/works/${id}`
  };
}
