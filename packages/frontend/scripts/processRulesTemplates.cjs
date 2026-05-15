#!/usr/bin/env node

/**
 * Pre-processes markdown files in public/docs/ by replacing Mustache-style
 * template variables with actual values from the JSON data files.
 *
 * Reads from public/docs/, writes processed files to public/docs-processed/.
 * This runs at build time so the React app can fetch pre-rendered markdown.
 */

const fs = require('fs');
const path = require('path');

const DOCS_SRC = path.join(process.cwd(), 'public', 'docs');
const DOCS_OUT = path.join(process.cwd(), 'public', 'docs-processed');

/** JSON data files that provide template variables. */
const DATA_FILES = [
  path.join(process.cwd(), 'src', 'data', 'speciesStartStats.json'),
  path.join(process.cwd(), 'src', 'data', 'imgLinks.json'),
  path.join(process.cwd(), 'src', 'data', 'combat', 'actionCount.json'),
  path.join(process.cwd(), 'src', 'data', 'combat', 'standardActions.json'),
  path.join(process.cwd(), 'src', 'data', 'combat', 'rulesActions.json'),
  path.join(process.cwd(), 'src', 'data', 'combat', 'rulesActionCount.json'),
];

/** Load and merge all data files into a single flat+nested context object. */
function loadTemplateData() {
  const context = {};

  for (const filePath of DATA_FILES) {
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️  Data file not found: ${filePath}`);
      continue;
    }

    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    mergeDeep(context, data);
  }

  return context;
}

/** Deep merge source into target. */
function mergeDeep(target, source) {
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key])
    ) {
      if (!target[key]) target[key] = {};
      mergeDeep(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
}

/** Resolve a dotted path like "Human.baseStats.health" from the context. */
function resolvePath(context, dotPath) {
  const parts = dotPath.trim().split('.');
  let current = context;

  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[part];
  }

  return current;
}

/**
 * Replace all Mustache-style templates in content.
 * {{{var}}} = unescaped (triple), {{var}} = escaped (double).
 * For our use case both resolve the same way since we trust the data.
 * Also fixes image paths to point to the original docs/_images location.
 */
function processTemplates(content, context) {
  // Triple mustache first (unescaped) — {{{path.to.value}}}
  content = content.replace(/\{\{\{([^}]+)\}\}\}/g, (_match, key) => {
    const val = resolvePath(context, key);
    return val !== undefined ? String(val) : _match;
  });

  // Double mustache — {{path.to.value}}
  content = content.replace(/\{\{([^}]+)\}\}/g, (_match, key) => {
    const val = resolvePath(context, key);
    return val !== undefined ? String(val) : _match;
  });

  // Fix image paths: /docs/_images/ -> /docs-processed/_images/
  // (images are copied to docs-processed/_images by copyImages)
  content = content.replace(/\/docs\/_images\//g, '/docs-processed/_images/');

  // Fix relative image paths like _images/ in markdown
  content = content.replace(/\((_images\/)/g, '(/docs-processed/_images/');

  return content;
}

/** Recursively copy and process all .md files from src to dest. */
function processDirectory(srcDir, destDir, context) {
  if (!fs.existsSync(srcDir)) return 0;

  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  let count = 0;
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      // Skip _ prefixed directories and non-content dirs
      if (entry.name.startsWith('_') && entry.name !== '_images') continue;
      count += processDirectory(srcPath, destPath, context);
    } else if (entry.name.endsWith('.md')) {
      const content = fs.readFileSync(srcPath, 'utf8');
      const processed = processTemplates(content, context);
      fs.writeFileSync(destPath, processed);
      count++;
    }
  }

  return count;
}

/** Copy _images directory as-is (no processing). */
function copyImages() {
  const imgSrc = path.join(DOCS_SRC, '_images');
  const imgDest = path.join(DOCS_OUT, '_images');

  if (!fs.existsSync(imgSrc)) return;

  copyDirRecursive(imgSrc, imgDest);
  console.log('✅ Copied _images directory');
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main() {
  console.log('📝 Processing rules templates...');

  // Clean output directory
  if (fs.existsSync(DOCS_OUT)) {
    fs.rmSync(DOCS_OUT, { recursive: true });
  }

  const context = loadTemplateData();
  const count = processDirectory(DOCS_SRC, DOCS_OUT, context);
  copyImages();

  console.log(`✅ Processed ${count} markdown files → public/docs-processed/`);
}

if (require.main === module) {
  main();
}

module.exports = { main };
