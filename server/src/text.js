// One plain-text shape for every synopsis, whatever the source provides.
export function plainText(value) {
  return String(value || "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[\/?(?:b|i|u|spoiler|quote|url|img|center|code)(?:=[^\]]*)?\]/gi, " ")
    .replace(/\[Written by [^\]]+\]/gi, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#0?39;/g, "'")
    .replace(/&mdash;/gi, " - ")
    .replace(/\s+/g, " ")
    .trim();
}
