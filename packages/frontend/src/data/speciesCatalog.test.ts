import fs from 'node:fs';
import path from 'node:path';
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

describe('species artwork', () => {
  const imagesDir = path.resolve(process.cwd(), 'public/docs/_images');
  const speciesEntries = Object.entries(imgLinks.species);
  const artistCreditUrl = 'https://www.instagram.com/lmtgallery/';

  it('references artwork files that exist', () => {
    for (const [species, html] of speciesEntries) {
      const srcMatch = html.match(/src="([^"]+)"/);
      expect(srcMatch, `${species} entry has an img src`).not.toBeNull();
      const relative = decodeURIComponent(srcMatch![1]).replace('/docs/_images/', '');
      const exists = fs.existsSync(path.join(imagesDir, relative));
      expect(exists, `${species} artwork file "${relative}" exists`).toBe(true);
    }
  });

  it('credits the artist with a link under every species image', () => {
    for (const [species, html] of speciesEntries) {
      expect(html, `${species} entry has a figcaption credit`).toContain('<figcaption');
      expect(html, `${species} entry links to the artist`).toContain(artistCreditUrl);
      expect(html, `${species} entry shows the artist handle`).toContain('Art by lmtgallery');
    }
  });

  it('uses the transparent artwork variant for every species', () => {
    for (const [species, html] of speciesEntries) {
      expect(html, `${species} uses the no-bg artwork`).toContain('no%20bg.png');
    }
  });

  it('no longer references the retired AI-generated species art', () => {
    const oldFiles = ['human.png', 'arcan.png', 'beastkin.png', 'changeling.png', 'dwarf.png', 'elf.png', 'mole.png', '_old_arcan.png'];
    for (const oldFile of oldFiles) {
      expect(JSON.stringify(imgLinks.species)).not.toContain(oldFile);
      expect(fs.existsSync(path.join(imagesDir, oldFile)), `${oldFile} is removed`).toBe(false);
    }
  });
});
