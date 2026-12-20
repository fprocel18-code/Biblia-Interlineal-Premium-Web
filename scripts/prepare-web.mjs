import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'www');
const MANIFEST_DIR = path.join(ROOT, 'build-manifests');
const OUT_MANIFEST = path.join(MANIFEST_DIR, 'www-inventory.json');

const slimMode = process.argv.includes('--slim');

const ROOT_FILES = ['index.html', 'manifest.webmanifest', 'sw.js'];
const WEB_DIRS = ['css', 'js', 'assets', 'extensions'];

// Raw source Bible JSONs are already precompiled into data/parallel_books/*.json.gz (14 versions, TNM 1987 & 2019 first).
const RAW_SOURCE_BIBLE_FILES = new Set([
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

const OPTIONAL_SLIM_EXCLUDES = new Set([
  'genesis_random_20.json',
  'greek_course_lessons.json'
]);

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function shouldExcludeDataPath(relFromData) {
  if (!relFromData.includes('/') && RAW_SOURCE_BIBLE_FILES.has(relFromData)) {
    return 'biblia_fuente_ya_precompilada_en_parallel_books';
  }
  if (slimMode) {
    if (OPTIONAL_SLIM_EXCLUDES.has(relFromData)) {
      return 'slim_no_referenciado_en_runtime';
    }
    if (relFromData.startsWith('tflsj/')) {
      return 'slim_tflsj_sin_llamadores_en_ui';
    }
  }
  return null;
}

function copyAndVerify(src, dest, relPath, copied, sourcePath = relPath, transform = null) {
  const srcBuf = fs.readFileSync(src);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  const destBuf = fs.readFileSync(dest);

  const srcHash = sha256(srcBuf);
  const destHash = sha256(destBuf);
  if (srcBuf.length !== destBuf.length || srcHash !== destHash) {
    throw new Error(`Fallo de integridad al copiar ${relPath} (SHA-256 o tamaño no coinciden)`);
  }

  const record = {
    path: relPath.replace(/\\/g, '/'),
    size: destBuf.length,
    sha256: destHash
  };
  if (sourcePath !== relPath) {
    record.sourcePath = sourcePath.replace(/\\/g, '/');
  }
  if (transform) {
    record.transform = transform;
  }
  copied.push(record);
}

function walkDir(dir, base = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${ent.name}` : ent.name;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkDir(full, rel));
    else out.push({ rel, full, size: fs.statSync(full).size });
  }
  return out;
}

// Clean output dir completely
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const copied = [];
const excluded = [];
let renamedGzCount = 0;

// 1. Copy root web files
for (const file of ROOT_FILES) {
  const src = path.join(ROOT, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Falta archivo raíz requerido para www/: ${file}`);
  }
  copyAndVerify(src, path.join(OUT_DIR, file), file, copied);
}

// 2. Copy static asset/code dirs
for (const dir of WEB_DIRS) {
  const srcDir = path.join(ROOT, dir);
  if (!fs.existsSync(srcDir)) {
    throw new Error(`Falta directorio requerido para www/: ${dir}`);
  }
  for (const item of walkDir(srcDir)) {
    const rel = `${dir}/${item.rel}`;
    copyAndVerify(item.full, path.join(OUT_DIR, rel), rel, copied);
  }
}

// 3. Copy runtime data/ (excluding raw source Bibles; copying *.json.gz as *.json.bin for Android aapt2 safety)
const dataDir = path.join(ROOT, 'data');
if (!fs.existsSync(dataDir)) {
  throw new Error('Falta directorio requerido: data/');
}
for (const item of walkDir(dataDir)) {
  const reason = shouldExcludeDataPath(item.rel);
  if (reason) {
    excluded.push({ path: `data/${item.rel}`, size: item.size, reason });
    continue;
  }
  const sourceRel = `data/${item.rel}`;
  if (item.rel.endsWith('.json.gz')) {
    const targetRel = `data/${item.rel.slice(0, -3)}.bin`;
    copyAndVerify(item.full, path.join(OUT_DIR, targetRel), targetRel, copied, sourceRel, 'gzip_extension_renamed_to_bin_for_aapt2');
    renamedGzCount++;
  } else {
    copyAndVerify(item.full, path.join(OUT_DIR, sourceRel), sourceRel, copied);
  }
}

copied.sort((a, b) => a.path.localeCompare(b.path));
excluded.sort((a, b) => a.path.localeCompare(b.path));

// 4. Sanity check: verify all 66 parallel_books exist in www/ as .json.bin
const catalog = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'data/bible_catalog.json'), 'utf8'));
for (const book of catalog) {
  const p = path.join(OUT_DIR, `data/parallel_books/${book.id}.json.bin`);
  if (!fs.existsSync(p)) {
    throw new Error(`Falta archivo paralelo en www/: data/parallel_books/${book.id}.json.bin`);
  }
}

const totalBytes = copied.reduce((a, x) => a + x.size, 0);
const excludedBytes = excluded.reduce((a, x) => a + x.size, 0);

fs.mkdirSync(MANIFEST_DIR, { recursive: true });
fs.writeFileSync(
  OUT_MANIFEST,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      mode: slimMode ? 'slim' : 'full-runtime',
      totalFiles: copied.length,
      totalBytes,
      renamedGzToBinCount: renamedGzCount,
      excludedCount: excluded.length,
      excludedBytes,
      excluded,
      files: copied
    },
    null,
    2
  )
);

console.log(`www/ preparado (${slimMode ? 'slim' : 'full-runtime'}): ${copied.length} archivos (${(totalBytes / 1024 / 1024).toFixed(2)} MB).`);
console.log(`Archivos gzip copiados como .json.bin (mismos bytes SHA-256, evita omisión de aapt2): ${renamedGzCount}.`);
console.log(`Excluidos de www/ (conservados intactos en el repo): ${excluded.length} archivos (${(excludedBytes / 1024 / 1024).toFixed(2)} MB).`);
console.log(`Manifiesto guardado en ${path.relative(ROOT, OUT_MANIFEST)}.`);
