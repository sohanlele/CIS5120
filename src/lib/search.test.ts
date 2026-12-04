// "Find a place" search: deterministic matching over the sample listings.
import { describe, expect, it } from 'vitest';
import { EXAMPLE_QUERY, normalizeQuery, searchPath, searchSampleListings } from './search';

describe('sample listing search', () => {
  it.each([
    EXAMPLE_QUERY,
    'upenn',
    'Penn',
    'University of Pennsylvania',
    'apartments in PHILADELPHIA',
    'spruce hill',
    'Baltimore Ave',
    '   apartments    near   UPenn  ',
    'near  university   of   pennsylvania',
  ])('finds the Baltimore Ave apartment for %j', (q) => {
    expect(searchSampleListings(q)).toEqual(['baltimore']);
  });

  it.each(['', '   ', 'New York', 'Drexel', 'penne pasta', 'pennsylvania station', 'Baltimore, MD', 'Temple University'])('finds nothing for %j', (q) => {
    expect(searchSampleListings(q)).toEqual([]);
  });

  it('normalises case and spacing', () => {
    expect(normalizeQuery('  Apartments   near UPenn ')).toBe('apartments near upenn');
  });

  it('keeps the query in the URL so back/forward restore it', () => {
    expect(searchPath(null)).toBe('/search');
    expect(searchPath('Apartments near UPenn')).toBe('/search?q=Apartments%20near%20UPenn');
  });
});
