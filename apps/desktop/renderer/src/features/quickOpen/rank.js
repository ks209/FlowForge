/**
 * How well a text matches what was typed, or -1. Words that start with it come first, then text that contains it,
 * then text that has its letters in order, such as "crt ord" for "Create order".
 */
export function score(text, query) {
  const haystack = text.toLowerCase();
  const needle = query.trim().toLowerCase();
  if (!needle) return 0;
  if (haystack.startsWith(needle)) return 300 - haystack.length / 100;
  if (haystack.includes(` ${needle}`) || haystack.includes(`/${needle}`)) return 250 - haystack.length / 100;
  if (haystack.includes(needle)) return 200 - haystack.length / 100;
  let at = 0;
  for (const letter of needle.replaceAll(' ', '')) {
    at = haystack.indexOf(letter, at) + 1;
    if (at === 0) return -1;
  }
  return 100 - haystack.length / 100;
}

/** The items that match, best first, keeping the given order among equals. */
export function rank(items, query, limit = 50) {
  return items
    .map((item, index) => ({ item, index, score: Math.max(score(item.label, query), score(item.detail ?? '', query) - 50) }))
    .filter(({ score: value }) => value >= 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ item }) => item);
}
