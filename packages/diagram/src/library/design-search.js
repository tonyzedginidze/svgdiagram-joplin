// A design matches when every word of the query appears in its id, title, description, usage note, or categories,
// whichever of them the caller's design summary carries.
export function designMatchesQuery(design, query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = [design.id, design.title, design.description, design.usageNote, ...(design.categories ?? [])].filter(Boolean).join(" ").toLowerCase();
  return words.every((word) => text.includes(word));
}
