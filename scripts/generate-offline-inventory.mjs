import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const INVENTORY_OUT = path.join(ROOT, 'data', 'offline_inventory.json');
const SW_PATH = path.join(ROOT, 'sw.js');

const ROOT_WEB_FILES = ['index.html', 'manifest.webmanifest'];
const SHELL_DIRS = ['css', 'js', 'assets', 'extensions'];

const SHELL_ALLOWED_EXT = new Set([
  '.html',
  '.css',
  '.js',
  '.json',
  '.ttf',
  '.woff',
  '.woff2',
  '.png',
  '.jpg',
  '.jpeg',
  '.svg',
  '.webp',
  '.ico'
]);

const SKIP_FILENAMES = new Set([
  'integrity-report.json'
]);

// Archivos JSON de biblias fuente ya precompiladas en data/parallel_books/*.json.gz
// (se conservan intactos en el repositorio, pero no se duplican en el caché offline del iPad).
const RAW_PRECOMPILED_BIBLES = new Set([
  'DHH94I_vid_52.json',
  'DHHS94_vid_1846.json',
  'LBLA_vid_89.json',
  'NBLA_vid_103.json',
  'NTV_vid_127.json',
  'NVI_vid_128.json',
  'NVI_vid_1637.json',
  'RVA2015_vid_1782.json',
  'RVC_vid_146.json',
  'RVR1960_vid_149.json',
  'TLAI_vid_178.json',
  'TLA_vid_176.json',
  'TNM 1987.json',
  'TNM 2019.json'
]);

// Datos mínimos para que la app arranque y muestre Inicio + Génesis 1:1-5 + reglas offline de inmediato
const CRITICAL_BOOT_DATA = new Set([
  'data/bible_catalog.json',
  'data/genesis_1_1_5.json',
  'data/greek_grammar_rules.json',
  'data/nt_gloss_map.json',
  'data/stepbible_tegmc.json'
]);

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function walkDir(dir, base = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${ent.name}` : ent.name;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walkDir(full, rel));
    } else if (ent.isFile()) {
      out.push({ rel: rel.replace(/\\/g, '/'), full, name: ent.name });
    }
  }
  return out;
}

function classifyCategory(relPath) {
  if (relPath === 'index.html' || relPath === 'manifest.webmanifest') return 'app';
  if (relPath.startsWith('css/')) return 'styles';
  if (relPath.startsWith('js/')) return 'scripts';
  if (relPath.startsWith('assets/fonts/')) return 'fonts';
  if (relPath.startsWith('assets/')) return 'images';
  if (relPath.startsWith('extensions/')) return 'extensions';
  if (relPath.startsWith('data/books/')) return 'books_greek';
  if (relPath.startsWith('data/nt_hgib_books/')) return 'books_nt_hgib';
  if (relPath.startsWith('data/hebrew_books/')) return 'books_hebrew';
  if (relPath.startsWith('data/macula_nt/')) return 'syntax_macula';
  if (relPath.startsWith('data/parallel_books/')) return 'parallel_bibles';
  if (relPath.startsWith('data/concordance_')) return 'concordances';
  if (relPath.startsWith('data/tflsj/')) return 'lexicon_tflsj';
  if (relPath.includes('strong') || relPath.includes('tbesg')) return 'dictionaries';
  return 'core_data';
}

const files = [];
const excluded = [];

function addEntry(relPath, fullPath, tier) {
  const buf = fs.readFileSync(fullPath);
  const ext = path.extname(relPath).toLowerCase();
  files.push({
    path: relPath,
    size: buf.length,
    sha256: sha256(buf),
    tier,
    category: classifyCategory(relPath),
    gzip: relPath.endsWith('.gz') || ext === '.gz'
  });
}

// 1. Root web files
for (const rootFile of ROOT_WEB_FILES) {
  const full = path.join(ROOT, rootFile);
  if (!fs.existsSync(full)) {
    throw new Error(`Falta archivo raíz requerido: ${rootFile}`);
  }
  addEntry(rootFile, full, 'shell');
}

// 2. Shell dirs (css, js, assets, extensions)
for (const dir of SHELL_DIRS) {
  const srcDir = path.join(ROOT, dir);
  if (!fs.existsSync(srcDir)) continue;
  for (const item of walkDir(srcDir)) {
    const rel = `${dir}/${item.rel}`;
    const ext = path.extname(item.name).toLowerCase();
    if (dir === 'extensions' && (!SHELL_ALLOWED_EXT.has(ext) || SKIP_FILENAMES.has(item.name))) {
      excluded.push({
        path: rel,
        size: fs.statSync(item.full).size,
        reason: 'archivo_desarrollo_o_prueba'
      });
      continue;
    }
    if (!SHELL_ALLOWED_EXT.has(ext)) {
      excluded.push({
        path: rel,
        size: fs.statSync(item.full).size,
        reason: 'extension_no_runtime'
      });
      continue;
    }
    addEntry(rel, item.full, 'shell');
  }
}

// 3. All runtime files inside data/ (excluding raw precompiled Bibles & offline_inventory.json itself)
const dataDir = path.join(ROOT, 'data');
for (const item of walkDir(dataDir)) {
  const rel = `data/${item.rel}`;
  if (rel === 'data/offline_inventory.json') continue;

  if (!item.rel.includes('/') && RAW_PRECOMPILED_BIBLES.has(item.name)) {
    excluded.push({
      path: rel,
      size: fs.statSync(item.full).size,
      reason: 'precompilada_en_parallel_books_json_gz'
    });
    continue;
  }

  if (!rel.endsWith('.json') && !rel.endsWith('.json.gz')) {
    excluded.push({
      path: rel,
      size: fs.statSync(item.full).size,
      reason: 'extension_no_runtime'
    });
    continue;
  }

  const tier = CRITICAL_BOOT_DATA.has(rel) ? 'shell' : 'full';
  addEntry(rel, item.full, tier);
}

files.sort((a, b) => a.path.localeCompare(b.path));
excluded.sort((a, b) => a.path.localeCompare(b.path));

// Version determinista a partir de todo el contenido del shell y del corpus
const versionSeed = files.map((f) => `${f.path}:${f.size}:${f.sha256}`).join('\n');
const shellSeed = files.filter((f) => f.tier === 'shell').map((f) => `${f.path}:${f.size}:${f.sha256}`).join('\n');

const contentVersion = `bip-${sha256(Buffer.from(versionSeed)).slice(0, 12)}`;
const shellVersion = `shell-${sha256(Buffer.from(shellSeed)).slice(0, 12)}`;

const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
const shellFiles = files.filter((f) => f.tier === 'shell');
const shellBytes = shellFiles.reduce((sum, f) => sum + f.size, 0);
const fullFiles = files.filter((f) => f.tier === 'full');
const fullBytes = fullFiles.reduce((sum, f) => sum + f.size, 0);
const excludedBytes = excluded.reduce((sum, f) => sum + f.size, 0);

const categoryTotals = {};
for (const f of files) {
  if (!categoryTotals[f.category]) {
    categoryTotals[f.category] = { count: 0, bytes: 0 };
  }
  categoryTotals[f.category].count++;
  categoryTotals[f.category].bytes += f.size;
}

const inventory = {
  schemaVersion: 1,
  app: 'Biblia Interlineal Premium',
  version: contentVersion,
  shellVersion,
  generatedAt: new Date().toISOString(),
  totalFiles: files.length,
  totalBytes,
  shellFilesCount: shellFiles.length,
  shellBytes,
  fullFilesCount: fullFiles.length,
  fullBytes,
  excludedCount: excluded.length,
  excludedBytes,
  categoryTotals,
  excluded,
  files
};

fs.mkdirSync(path.dirname(INVENTORY_OUT), { recursive: true });
fs.writeFileSync(INVENTORY_OUT, JSON.stringify(inventory, null, 2));

// Sincronizar automáticamente sw.js con la lista real del shell y su versión hash
const swRaw = fs.readFileSync(SW_PATH, 'utf8');
const shellPaths = ['./', ...shellFiles.map((f) => `./${f.path}`)];
const configBlock = [
  '// BEGIN_AUTO_OFFLINE_CONFIG',
  `const SHELL_VERSION = '${shellVersion}';`,
  `const SHELL_ASSETS = ${JSON.stringify(shellPaths, null, 2)};`,
  '// END_AUTO_OFFLINE_CONFIG'
].join('\n');

const blockRe = /\/\/ BEGIN_AUTO_OFFLINE_CONFIG[\s\S]*?\/\/ END_AUTO_OFFLINE_CONFIG/;
if (!blockRe.test(swRaw)) {
  throw new Error('No se encontró el bloque BEGIN_AUTO_OFFLINE_CONFIG / END_AUTO_OFFLINE_CONFIG en sw.js');
}
fs.writeFileSync(SW_PATH, swRaw.replace(blockRe, configBlock));

console.log(`Inventario offline generado: data/offline_inventory.json`);
console.log(`Versión de contenido: ${contentVersion} | Shell: ${shellVersion}`);
console.log(`Total runtime offline: ${files.length} archivos (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
console.log(`  - Shell esencial precargado por SW: ${shellFiles.length} archivos (${(shellBytes / 1024 / 1024).toFixed(2)} MB)`);
console.log(`  - Corpus descargable completo: ${fullFiles.length} archivos (${(fullBytes / 1024 / 1024).toFixed(2)} MB)`);
console.log(`Excluidos (conservados en repo): ${excluded.length} archivos (${(excludedBytes / 1024 / 1024).toFixed(2)} MB)`);
