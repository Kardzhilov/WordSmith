#!/usr/bin/env node

/**
 * Generates a rules manifest JSON from the docs folder structure.
 * Scans public/docs/ for markdown files, extracts titles from headings,
 * and builds a navigation tree for the rules sidebar.
 *
 * Supports optional `order` frontmatter field for custom ordering.
 * Default order is alphabetical by title.
 */

const fs = require('fs');
const path = require('path');

const DOCS_DIR = path.join(process.cwd(), 'public', 'docs');
const DOCS_PROCESSED_DIR = path.join(process.cwd(), 'public', 'docs-processed');
const OUTPUT_PATH = path.join(process.cwd(), 'src', 'data', 'rulesManifest.json');

/** Files/folders to exclude from the manifest. */
const IGNORE = new Set([
  '_sidebar.md',
  'index.html',
  'icons.js',
  'bestiary-plugin.js',
  'custom-fixes.css',
  'dark-theme.css',
  '_images',
  'unmentioned.md',
  'formatting.md',
]);

/**
 * The sidebar definition. Each entry is either:
 * - A section header (label only, no path)
 * - A page link (label + path)
 * - A group with children
 *
 * This is the single source of truth for sidebar order and hierarchy.
 * Pages not listed here but present in docs/ are appended at the end.
 */
const SIDEBAR_DEFINITION = [
  {
    label: 'Home',
    children: [
      { label: 'Rules Overview', path: 'README.md' },
    ],
  },
  {
    label: 'Getting Started',
    children: [
      { label: 'Rolls', path: 'rolls.md' },
      { label: 'Words', path: 'words.md' },
      { label: 'Stats', path: 'stats.md' },
      {
        label: 'Character Creation', path: 'characterCreation.md',
        children: [
          { label: 'Human', path: 'species/human.md' },
          { label: 'Arcan', path: 'species/arcan.md' },
          { label: 'Beastkin', path: 'species/beastkin.md' },
          { label: 'Changeling', path: 'species/changeling.md' },
          { label: 'Dwarf', path: 'species/dwarf.md' },
          { label: 'Elf', path: 'species/elf.md' },
          { label: 'Ivoran', path: 'species/ivoran.md' },
          { label: 'Molemen', path: 'species/molemen.md' },
        ],
      },
      { label: 'Leveling Up', path: 'levelUp.md' },
      { label: 'Progression', path: 'progression.md' },
      {
        label: 'Combat', path: 'combat.md',
        children: [
          { label: 'Combat Order', path: 'combat/combat-order.md' },
          { label: 'Common Actions', path: 'combat/common-actions.md' },
          { label: 'Special Abilities', path: 'combat/special-abilities.md' },
          { label: 'Damage, Healing, & Stamina', path: 'combat/damage-healing-stamina.md' },
          { label: 'Miniatures / Theatre of the Mind', path: 'combat/miniatures.md' },
        ],
      },
      { label: 'Combat Reference', path: 'combat-reference.md' },
    ],
  },
  {
    label: 'Lore / Worldbuilding',
    children: [
      { label: 'Magic', path: 'magic.md' },
      { label: 'Currency / Costs', path: 'currency.md' },
      { label: 'Adventurers Guild', path: 'adventurersGuild.md' },
    ],
  },
  {
    label: 'GM / Running the Game',
    children: [
      { label: 'Welcome Game Master', path: 'game-master.md' },
      {
        label: 'Extra Mechanics',
        children: [
          { label: 'Racing', path: 'extra/racing.md' },
          { label: 'Boss Battles', path: 'extra/boss-battles.md' },
        ],
      },
      { label: 'Bestiary', path: 'bestiary.md' },
      // Bestiary children are injected dynamically below
    ],
  },
];

/** Extract the first # heading from a markdown file. */
function extractTitle(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const match = content.match(/^#\s+(.+)$/m);
    return match ? match[1].replace(/\{.*?\}/g, '').trim() : null;
  } catch {
    return null;
  }
}

/**
 * Strip markdown content down to searchable plain text.
 * Preserves heading structure as §H{level}§Heading Text§ markers
 * so the search UI can find which subsection a match is in.
 */
function extractPlainText(content) {
  return content
    // Remove frontmatter
    .replace(/^---[\s\S]*?---\n?/, '')
    // Remove HTML tags
    .replace(/<[^>]+>/g, '')
    // Remove mustache templates (leftover after processing)
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\{\{\{[^}]+\}\}\}/g, '')
    // Convert markdown headings to structured markers: §H2§Title§
    .replace(/^(#{1,6})\s+(.+)$/gm, (_match, hashes, title) => {
      const level = hashes.length;
      const cleanTitle = title.replace(/[*_`\[\]()]/g, '').trim();
      return `§H${level}§${cleanTitle}§`;
    })
    // Remove remaining markdown formatting (but not § markers)
    .replace(/[*_`~\[\]()>|!]/g, ' ')
    // Remove docsify tab markers
    .replace(/<!--\s*tabs?:(?:start|end)\s*-->/g, '')
    // Remove docsify alert markers
    .replace(/\[!(?:NOTE|TIP|WARNING|ATTENTION)[^\]]*\]/g, '')
    // Collapse whitespace (but preserve § markers)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Read bestiary monsters and create child entries for the sidebar. */
function getBestiaryChildren() {
  const bestiaryDir = path.join(DOCS_DIR, 'bestiary');
  if (!fs.existsSync(bestiaryDir)) return [];

  const children = [];
  const files = fs.readdirSync(bestiaryDir)
    .filter(f => f.endsWith('.md') && !f.startsWith('_'));

  // Group by rank by reading the main bestiary.md index
  const bestiaryIndex = path.join(DOCS_DIR, 'bestiary.md');
  if (fs.existsSync(bestiaryIndex)) {
    const content = fs.readFileSync(bestiaryIndex, 'utf8');
    const rankRegex = /^## (Rank [A-Z])$/gm;
    const linkRegex = /- \[([^\]]+)\]\(bestiary\/([^)]+)\)/g;

    let currentRank = null;
    let currentChildren = [];

    for (const line of content.split('\n')) {
      const rankMatch = line.match(/^## (Rank [A-Z])$/);
      if (rankMatch) {
        if (currentRank && currentChildren.length > 0) {
          children.push({ label: currentRank, children: currentChildren });
        }
        currentRank = rankMatch[1];
        currentChildren = [];
      }
      const linkMatch = line.match(/- \[([^\]]+)\]\(bestiary\/([^)]+)\)/);
      if (linkMatch && currentRank) {
        currentChildren.push({ label: linkMatch[1], path: `bestiary/${linkMatch[2]}` });
      }
    }
    if (currentRank && currentChildren.length > 0) {
      children.push({ label: currentRank, children: currentChildren });
    }
  }

  return children;
}

/** Convert a docs-relative path to a route path (e.g. 'combat/combat-order.md' -> 'combat/combat-order'). */
function pathToRoute(docPath) {
  return docPath
    .replace(/\.md$/, '')
    .replace(/^README$/, '');
}

/** Build the manifest entries from the sidebar definition. */
function buildManifestEntries(nodes) {
  const entries = [];

  for (const node of nodes) {
    const entry = { label: node.label };

    if (node.path) {
      entry.path = pathToRoute(node.path);
      const rawPath = path.join(DOCS_DIR, node.path);
      // Use processed files for searchText (contains resolved templates)
      const processedPath = path.join(DOCS_PROCESSED_DIR, node.path);
      const searchSource = fs.existsSync(processedPath) ? processedPath : rawPath;

      if (fs.existsSync(rawPath)) {
        entry.title = extractTitle(rawPath) || node.label;
      }
      if (fs.existsSync(searchSource)) {
        const content = fs.readFileSync(searchSource, 'utf8');
        entry.searchText = extractPlainText(content);
      }
    }

    if (node.children && node.children.length > 0) {
      entry.children = buildManifestEntries(node.children);
    }

    entries.push(entry);
  }

  return entries;
}

function generate() {
  console.log('📚 Generating rules manifest...');

  // Inject bestiary children into the sidebar definition
  const gmSection = SIDEBAR_DEFINITION.find(s => s.label === 'GM / Running the Game');
  if (gmSection) {
    const bestiaryEntry = gmSection.children.find(c => c.label === 'Bestiary');
    if (bestiaryEntry) {
      bestiaryEntry.children = getBestiaryChildren();
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    sidebar: buildManifestEntries(SIDEBAR_DEFINITION),
  };

  // Ensure output directory exists
  const outDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(manifest, null, 2));
  console.log(`✅ Rules manifest generated with ${countPages(manifest.sidebar)} pages`);
}

function countPages(entries) {
  let count = 0;
  for (const e of entries) {
    if (e.path !== undefined) count++;
    if (e.children) count += countPages(e.children);
  }
  return count;
}

if (require.main === module) {
  generate();
}

module.exports = { generate };
