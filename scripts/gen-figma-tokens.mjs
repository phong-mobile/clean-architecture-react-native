#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const TOKENS_DIR = path.join(ROOT_DIR, 'design-tokens');
const OUTPUT_PATH = path.join(
  ROOT_DIR,
  'src',
  'shared',
  'theme',
  'generated',
  'figmaTokens.gen.ts',
);

function toCamelCase(key) {
  const cleaned = key
    .trim()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
    .replace(/^[A-Z]/, (chr) => chr.toLowerCase());
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

function toPascalCase(key) {
  const camel = toCamelCase(key);
  return camel.charAt(0).toUpperCase() + camel.slice(1);
}

function isTokenLeaf(node) {
  return (
    node !== null &&
    typeof node === 'object' &&
    !Array.isArray(node) &&
    ('$value' in node || 'value' in node)
  );
}

/**
 * Supports Figma native DTCG color objects ({ hex, alpha, components }), px strings, numbers, and plain strings.
 */
function parseRawValue(val, type) {
  if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
    // Native Figma Variables color export: { colorSpace, components, alpha, hex }
    if (typeof val.hex === 'string') {
      const alpha = typeof val.alpha === 'number' ? val.alpha : 1;
      if (alpha >= 1) return val.hex;
      const hexAlpha = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
        .toString(16)
        .padStart(2, '0')
        .toUpperCase();
      return `${val.hex}${hexAlpha}`;
    }
    // Native Figma typography composite token
    return val;
  }

  if (typeof val === 'string' && /^-?\d+(\.\d+)?px$/.test(val.trim())) {
    return Number(val.trim().slice(0, -2));
  }

  if (type === 'number' && typeof val === 'string' && !Number.isNaN(Number(val))) {
    return Number(val);
  }

  return val;
}

function lookupPath(root, dottedPath) {
  const parts = dottedPath.split('.');
  let current = root;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  if (isTokenLeaf(current)) {
    return '$value' in current ? current.$value : current.value;
  }
  return current;
}

function resolveAliases(value, type, root, depth = 0) {
  if (depth > 10 || typeof value !== 'string') return parseRawValue(value, type);
  const match = value.trim().match(/^\{([^}]+)\}$/);
  if (!match) return parseRawValue(value, type);
  const target = lookupPath(root, match[1]);
  if (target === undefined) return value;
  return resolveAliases(target, type, root, depth + 1);
}

function transformNode(node, root) {
  if (isTokenLeaf(node)) {
    const raw = '$value' in node ? node.$value : node.value;
    const type = node.$type ?? node.type;
    return resolveAliases(raw, type, root);
  }
  if (node !== null && typeof node === 'object' && !Array.isArray(node)) {
    const result = {};
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$')) continue;
      result[toCamelCase(k)] = transformNode(v, root);
    }
    return result;
  }
  return parseRawValue(node);
}

function formatTsObject(value, indent = 0) {
  const pad = ' '.repeat(indent);
  const nextPad = ' '.repeat(indent + 2);

  if (value === null || typeof value !== 'object') {
    return typeof value === 'string' ? `'${value.replace(/'/g, "\\'")}'` : String(value);
  }

  const entries = Object.entries(value);
  if (entries.length === 0) return '{}';

  const lines = entries.map(([k, v]) => {
    const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `'${k}'`;
    return `${nextPad}${safeKey}: ${formatTsObject(v, indent + 2)},`;
  });

  return `{\n${lines.join('\n')}\n${pad}}`;
}

if (!fs.existsSync(TOKENS_DIR)) {
  console.error(`[gen-tokens] Missing tokens directory: ${TOKENS_DIR}`);
  process.exit(1);
}

const collections = {};
const sources = [];

// 1. Load optional single combined file: design-tokens/figma-tokens.json
const combinedFile = path.join(TOKENS_DIR, 'figma-tokens.json');
if (fs.existsSync(combinedFile)) {
  const rawJson = JSON.parse(fs.readFileSync(combinedFile, 'utf8'));
  for (const [collectionKey, collectionValue] of Object.entries(rawJson)) {
    if (collectionKey.startsWith('$')) continue;
    collections[toCamelCase(collectionKey)] = transformNode(collectionValue, rawJson);
  }
  sources.push('design-tokens/figma-tokens.json');
}

// 2. Load Figma Native Variables export folders:
//    design-tokens/<Collection>/<Mode>.json (reads $extensions["com.figma.modeName"])
for (const entry of fs.readdirSync(TOKENS_DIR, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;

  const collectionName = toCamelCase(entry.name);
  const collectionDir = path.join(TOKENS_DIR, entry.name);
  const jsonFiles = fs
    .readdirSync(collectionDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  if (jsonFiles.length === 0) continue;
  if (!collections[collectionName]) {
    collections[collectionName] = {};
  }

  for (const fileName of jsonFiles) {
    const filePath = path.join(collectionDir, fileName);
    const rawJson = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const modeFromExt = rawJson?.$extensions?.['com.figma.modeName'];
    const fallbackMode = fileName.replace(/(\.tokens)?\.json$/i, '');
    const modeKey = toCamelCase(modeFromExt || fallbackMode);

    collections[collectionName][modeKey] = transformNode(rawJson, rawJson);
    sources.push(`design-tokens/${entry.name}/${fileName}`);
  }
}

if (Object.keys(collections).length === 0) {
  console.error('[gen-tokens] No token JSON files found inside design-tokens/');
  process.exit(1);
}

const blocks = [
  '// GENERATED CODE - DO NOT MODIFY BY HAND',
  '// Generated by scripts/gen-figma-tokens.mjs',
  '',
];

const accessorEntries = [];

for (const [name, data] of Object.entries(collections)) {
  const exportName = `Figma${toPascalCase(name)}`;
  blocks.push(`export const ${exportName} = ${formatTsObject(data)} as const;`);
  blocks.push('');
  accessorEntries.push(`  ${name}: ${exportName},`);
}

blocks.push(`export const Figma = {\n${accessorEntries.join('\n')}\n} as const;`);
blocks.push('');

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.writeFileSync(OUTPUT_PATH, blocks.join('\n'), 'utf8');

console.log(
  `[gen-tokens] Loaded ${sources.length} source(s) -> ${path.relative(ROOT_DIR, OUTPUT_PATH)}`,
);
