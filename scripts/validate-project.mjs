import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const MANIFEST_DIR = path.join(ROOT, 'build-manifests');
const INVENTORY_OUT = path.join(MANIFEST_DIR, 'project-inventory.json');

const REQUIRED_FILES = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'capacitor.config.json',
  'package.json',
  'css/style.css',
  'js/main.js',
  'assets/logo.jpg',
  'data/bible_catalog.json'
];

const REQUIRED_DIRS = ['css', 'js', 'assets', 'data'];
const IGNORE_DIRS = new Set(['node_modules', '.git', 'www', 'android', 'build-manifests']);

const errors = [];
const warnings = [];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function walk(dir, base = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(ent.name)) continue;
    const rel = base ? `${base}/${ent.name}` : ent.name;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walk(full, rel));
    } else {
      const stat = fs.statSync(full);
      out.push({ rel, full, size: stat.size });
    }
  }
  return out;
}

function fail(msg) {
  errors.push(msg);
  console.error(`ERROR: ${msg}`);
}

function warn(msg) {
  warnings.push(msg);
  console.warn(`AVISO: ${msg}`);
}

// 1. Essential files & directories
for (const f of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(ROOT, f)) || !fs.statSync(path.join(ROOT, f)).isFile()) {
    fail(`Falta archivo esencial: ${f}`);
  }
}
for (const d of REQUIRED_DIRS) {
  if (!fs.existsSync(path.join(ROOT, d)) || !fs.statSync(path.join(ROOT, d)).isDirectory()) {
    fail(`Falta directorio esencial: ${d}`);
  }
}

// 2. capacitor.config.json & package.json coherence
let capConfig = null;
let pkgJson = null;
try {
  capConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
  if (!capConfig.appId || !/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/i.test(capConfig.appId)) {
    fail(`appId inválido en capacitor.config.json: ${capConfig.appId}`);
  }
  if (!capConfig.webDir) {
    fail('capacitor.config.json no define webDir');
  }
  if ('bundledWebRuntime' in capConfig) {
    warn('capacitor.config.json incluye la opción obsoleta bundledWebRuntime');
  }
} catch (err) {
  fail(`capacitor.config.json inválido: ${err.message}`);
}

try {
  pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const jsFiles = fs.existsSync(path.join(ROOT, 'js'))
    ? walk(path.join(ROOT, 'js')).filter((f) => f.rel.endsWith('.js')).map((f) => f.rel).sort()
    : [];
  const buildScript = String(pkgJson.scripts?.build || '');
  for (const f of jsFiles) {
    if (!buildScript.includes(`js/${f}`)) {
      fail(`js/${f} no está incluido en el script "build" de package.json`);
    }
  }
} catch (err) {
  fail(`package.json inválido: ${err.message}`);
}

// 3. manifest.webmanifest validation
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons || []) {
    if (!icon.src || !fs.existsSync(path.join(ROOT, icon.src))) {
      fail(`Icono faltante declarado en manifest.webmanifest: ${icon.src}`);
    }
  }
} catch (err) {
  fail(`manifest.webmanifest inválido: ${err.message}`);
}

// 4. HTML references check
if (fs.existsSync(path.join(ROOT, 'index.html'))) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const match of html.matchAll(/(?:src|href)=["']([^"'#?]+)["']/g)) {
    const ref = match[1].trim();
    if (/^(https?:|data:|mailto:|tel:)/i.test(ref)) {
      warn(`Referencia externa en index.html: ${ref}`);
      continue;
    }
    const target = path.resolve(ROOT, ref);
    if (!fs.existsSync(target)) {
      fail(`Recurso inexistente en index.html: ${ref}`);
    }
  }
}

// 5. CSS url(...) references check
if (fs.existsSync(path.join(ROOT, 'css/style.css'))) {
  const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  for (const match of css.matchAll(/url\(\s*["']?([^"')#?]+)["']?\s*\)/g)) {
    const ref = match[1].trim();
    if (/^(https?:|data:)/i.test(ref)) {
      warn(`Recurso externo en css/style.css: ${ref}`);
      continue;
    }
    const target = path.resolve(ROOT, 'css', ref);
    if (!fs.existsSync(target)) {
      fail(`Recurso inexistente en css/style.css: ${ref}`);
    }
  }
}

// 6. JS relative ES imports & external URL check
const jsDir = path.join(ROOT, 'js');
if (fs.existsSync(jsDir)) {
  const allJsFiles = walk(jsDir).filter((f) => f.rel.endsWith('.js')).sort((a, b) => a.rel.localeCompare(b.rel));
  for (const entry of allJsFiles) {
    const content = fs.readFileSync(entry.full, 'utf8');
    const fileDir = path.dirname(entry.full);
    for (const match of content.matchAll(/(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"](\.[^'"]+)['"]/g)) {
      const target = path.resolve(fileDir, match[1]);
      if (!fs.existsSync(target)) {
        fail(`Import relativo inexistente en js/${entry.rel}: ${match[1]}`);
      }
    }
    for (const match of content.matchAll(/https?:\/\/[^\s'"`<>)]+/g)) {
      warn(`URL externa detectada en js/${entry.rel}: ${match[0]}`);
    }
    if (content.includes('/api/')) {
      const nonAiApi = content.match(/\/api\/(?!ai\/)/);
      if (nonAiApi || entry.rel !== 'ai-explanations.js') {
        fail(`Referencia a ruta de servidor /api/ detectada en js/${entry.rel} (no compatible con APK offline)`);
      }
    }
  }
}

// 7. bible_catalog.json cross-check against book directories
const catalogPath = path.join(ROOT, 'data/bible_catalog.json');
if (fs.existsSync(catalogPath)) {
  try {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    if (!Array.isArray(catalog) || catalog.length !== 66) {
      warn(`bible_catalog.json contiene ${Array.isArray(catalog) ? catalog.length : 'no-array'} libros (se esperaban 66)`);
    }
    for (const book of catalog) {
      const req = [
        `data/books/${book.id}.json`,
        `data/parallel_books/${book.id}.json.gz`,
        ...(book.testament === 'LXX' ? [`data/hebrew_books/${book.id}.json.gz`] : []),
        ...(book.testament === 'NT' ? [`data/nt_hgib_books/${book.id}.json.gz`, `data/macula_nt/${book.id}.json.gz`] : [])
      ];
      for (const rel of req) {
        if (!fs.existsSync(path.join(ROOT, rel))) {
          fail(`Falta archivo de libro del catálogo (${book.id}): ${rel}`);
        }
      }
    }
  } catch (err) {
    fail(`Error al validar bible_catalog.json: ${err.message}`);
  }
}

// 8. Full inventory, case-collision check, JSON & GZIP validation
const allFiles = walk(ROOT).sort((a, b) => a.rel.localeCompare(b.rel));
const lowerMap = new Map();
let jsonValid = 0;
let gzValid = 0;
const inventory = [];

for (const f of allFiles) {
  const lower = f.rel.toLowerCase();
  if (lowerMap.has(lower)) {
    fail(`Colisión de nombre insensible a mayúsculas/minúsculas: ${lowerMap.get(lower)} <-> ${f.rel}`);
  } else {
    lowerMap.set(lower, f.rel);
  }

  const buf = fs.readFileSync(f.full);
  inventory.push({
    path: f.rel,
    size: f.size,
    sha256: sha256(buf)
  });

  if (f.rel.startsWith('data/')) {
    if (f.rel.endsWith('.json.gz')) {
      if (buf.length < 2 || buf[0] !== 0x1f || buf[1] !== 0x8b) {
        fail(`Archivo .json.gz sin cabecera gzip válida (1F 8B): ${f.rel}`);
      } else {
        try {
          const text = zlib.gunzipSync(buf).toString('utf8');
          JSON.parse(text);
          gzValid++;
        } catch (err) {
          fail(`Archivo .json.gz corrupto o JSON interno inválido (${f.rel}): ${err.message}`);
        }
      }
    } else if (f.rel.endsWith('.json')) {
      if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
        fail(`Archivo .json comprimido como gzip sin extensión .gz: ${f.rel}`);
      } else {
        try {
          JSON.parse(buf.toString('utf8'));
          jsonValid++;
        } catch (err) {
          fail(`Archivo JSON inválido (${f.rel}): ${err.message}`);
        }
      }
    }
  }
}

// 9. Lockfile check
if (!fs.existsSync(path.join(ROOT, 'package-lock.json'))) {
  warn('No se encontró package-lock.json; se recomienda generarlo con npm install para builds reproducibles.');
}
if (fs.existsSync(path.join(ROOT, 'bun.lock')) || fs.existsSync(path.join(ROOT, 'bun.lockb'))) {
  warn('Se detectó bun.lock residual; puede entrar en conflicto con npm ci.');
}

fs.mkdirSync(MANIFEST_DIR, { recursive: true });
fs.writeFileSync(
  INVENTORY_OUT,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      totalFiles: inventory.length,
      totalBytes: inventory.reduce((a, x) => a + x.size, 0),
      dataJsonValid: jsonValid,
      dataGzValid: gzValid,
      errors,
      warnings,
      files: inventory
    },
    null,
    2
  )
);

const totalMb = (inventory.reduce((a, x) => a + x.size, 0) / 1024 / 1024).toFixed(2);
console.log(`Inventario guardado en ${path.relative(ROOT, INVENTORY_OUT)}: ${inventory.length} archivos (${totalMb} MB)`);
console.log(`Datos validados: ${jsonValid} JSON válidos, ${gzValid} JSON.GZ válidos.`);
console.log(`Resultado: ${errors.length} error(es), ${warnings.length} aviso(s).`);

if (errors.length > 0) {
  process.exit(1);
}
