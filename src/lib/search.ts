// Deterministic search over the sample listings (no backend, no AI, no external data).
import type { ApartmentId } from '../data/sampleData';

export const EXAMPLE_QUERY = 'Apartments near UPenn';

/** Places that find the Baltimore Ave sample apartment. Matched as whole words, ignoring case and extra spaces. */
const BALTIMORE_PLACES = ['upenn', 'penn', 'university of pennsylvania', 'philadelphia', 'spruce hill', 'baltimore ave'];

export const normalizeQuery = (q: string) => q.toLowerCase().replace(/\s+/g, ' ').trim();

const containsPhrase = (text: string, phrase: string) => new RegExp(`(^|[^a-z0-9])${phrase}([^a-z0-9]|$)`).test(text);

/** Sample apartments matching a query (empty for a blank query or one that names none of the places). */
export function searchSampleListings(query: string): ApartmentId[] {
  const q = normalizeQuery(query);
  if (!q) return [];
  return BALTIMORE_PLACES.some((p) => containsPhrase(q, p)) ? ['baltimore'] : [];
}

// The last search, so "Back to search results" and "Find a place" return to it. Kept for the browser session.
const LAST_KEY = 'nearby-last-search';
let lastSearch: string | null = null;
try {
  lastSearch = sessionStorage.getItem(LAST_KEY);
} catch {
  // storage unavailable (private window): the last search only lasts until reload
}

export const getLastSearch = () => lastSearch;
export function setLastSearch(query: string) {
  lastSearch = query;
  try {
    sessionStorage.setItem(LAST_KEY, query);
  } catch {
    // see above
  }
}

/** URL of the results page for a query. */
export const searchPath = (query: string | null) => (query ? `/search?q=${encodeURIComponent(query)}` : '/search');
