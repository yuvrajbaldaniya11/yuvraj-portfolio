/** Search results show roughly 155–160 characters of a meta description. */
export const META_DESCRIPTION_MAX = 155;

/**
 * Fit text into a meta description: returned whole when it fits, otherwise cut
 * at the last word boundary (dropping a dangling comma or "and") with an ellipsis.
 *
 * @example metaDescription(project.verifiedDescription)
 */
export function metaDescription(text: string, max = META_DESCRIPTION_MAX) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max).replace(/\s+\S*$/, "");
  return `${cut.replace(/(?:[\s,;:—–-]+|\s+(?:and|or|with|for|the|a|an))+$/i, "")}…`;
}
