/**
 * The grid of item cards (PopularCard): two columns on phones, four on wide screens. Shared by
 * the front page's popular items and the search and category results, so they look alike.
 * A plain module, not a client one, so server components can read the string.
 */
export const CARD_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4";
