import { describe, expect, it } from 'vitest';
import speciesStartStats from './speciesStartStats.json';
import imgLinks from './imgLinks.json';
import rulesManifest from './rulesManifest.json';
import { LOCATION_DATA } from '../types/People';

const retiredSpeciesPatterns = [
  new RegExp(['iv', 'oran'].join(''), 'i'),
  new RegExp(['iv', 'orian'].join(''), 'i'),
  new RegExp(['iv', 'orians'].join(''), 'i'),
  new RegExp(['mammoth', 'people'].join(' '), 'i'),
];

const containsRetiredSpeciesTrace = (value: unknown): boolean =>
  retiredSpeciesPatterns.some((pattern) => pattern.test(JSON.stringify(value)));

describe('species catalog data', () => {
  it('does not expose retired species traces in selectable data', () => {
    const retiredSpeciesKey = ['Iv', 'oran'].join('');

    expect(speciesStartStats).not.toHaveProperty(retiredSpeciesKey);
    expect(imgLinks.species).not.toHaveProperty(retiredSpeciesKey);
    expect(containsRetiredSpeciesTrace(speciesStartStats)).toBe(false);
    expect(containsRetiredSpeciesTrace(imgLinks)).toBe(false);
    expect(containsRetiredSpeciesTrace(LOCATION_DATA)).toBe(false);
  });

  it('does not expose retired species traces in generated rules search/navigation', () => {
    expect(containsRetiredSpeciesTrace(rulesManifest)).toBe(false);
  });
});
