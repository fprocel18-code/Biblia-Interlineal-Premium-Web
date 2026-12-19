import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_GRADLE = path.join(ANDROID_DIR, 'app/build.gradle');
const MANIFEST_XML = path.join(ANDROID_DIR, 'app/src/main/AndroidManifest.xml');
const ASSETS_PUBLIC = path.join(ANDROID_DIR, 'app/src/main/assets/public');
const WWW_MANIFEST = path.join(ROOT, 'build-manifests/www-inventory.json');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(APP_GRADLE)) {
  fail('No se encontró android/app/build.gradle. Ejecuta "npx cap add android" primero.');
}

const capConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

// 1. Patch android/app/build.gradle idempotently
let gradle = fs.readFileSync(APP_GRADLE, 'utf8');

if (!gradle.includes(`applicationId "${capConfig.appId}"`)) {
  fail(`applicationId en android/app/build.gradle no coincide con capacitor.config.json (${capConfig.appId})`);
}

// Sync versionName and versionCode
const versionName = String(process.env.ANDROID_VERSION_NAME || pkgJson.version || '1.0.0').trim();
const envCode = Number.parseInt(process.env.ANDROID_VERSION_CODE || '', 10);
const versionCode = Number.isInteger(envCode) && envCode > 0 ? envCode : 1;

gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName\s+["'][^"']*["']/, `versionName "${versionName}"`);

// Ensure .gz files are NOT recompressed or stripped by aapt2 in AGP 8.x
const MARKER_START = '// [BIP-ANDROID-RESOURCES-START]';
const MARKER_END = '// [BIP-ANDROID-RESOURCES-END]';
const resourcesBlock = `    ${MARKER_START}
    androidResources {
        noCompress += ['gz', 'bin']
    }
    ${MARKER_END}`;

if (gradle.includes(MARKER_START) && gradle.includes(MARKER_END)) {
  const re = new RegExp(`\\s*${MARKER_START.replace(/[[\]]/g, '\\$&')}[\\s\\S]*?${MARKER_END.replace(/[[\]]/g, '\\$&')}`);
  gradle = gradle.replace(re, `\n${resourcesBlock}`);
} else if (/android\s*\{/.test(gradle)) {
  gradle = gradle.replace(/(android\s*\{)/, `$1\n${resourcesBlock}`);
} else {
  fail('No se encontró el bloque "android {" en android/app/build.gradle');
}

// Keep safe ignoreAssetsPattern (do NOT ignore *.gz, *.bin, or data files)
gradle = gradle.replace(
  /ignoreAssetsPattern\s*=\s*['"][^'"]*['"]/,
  `ignoreAssetsPattern = '!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~'`
);

fs.writeFileSync(APP_GRADLE, gradle, 'utf8');
console.log(`android/app/build.gradle actualizado: versionCode=${versionCode}, versionName="${versionName}", noCompress+=['gz', 'bin'].`);

// 2. Inspect AndroidManifest.xml permissions (report transparently)
if (fs.existsSync(MANIFEST_XML)) {
  const xml = fs.readFileSync(MANIFEST_XML, 'utf8');
  const perms = [...xml.matchAll(/<uses-permission\s+[^>]*android:name="([^"]+)"/g)].map((m) => m[1]);
  console.log(`Permisos en AndroidManifest.xml: ${perms.length ? perms.join(', ') : '(ninguno)'}`);
} else {
  fail('No se encontró android/app/src/main/AndroidManifest.xml');
}

// 3. Verify every file in www-inventory.json was copied identically into android/app/src/main/assets/public/
if (!fs.existsSync(WWW_MANIFEST)) {
  fail('Falta build-manifests/www-inventory.json. Ejecuta "npm run prepare:web" primero.');
}
if (!fs.existsSync(ASSETS_PUBLIC)) {
  fail('Falta android/app/src/main/assets/public/. Ejecuta "npx cap sync android" primero.');
}

const wwwInventory = JSON.parse(fs.readFileSync(WWW_MANIFEST, 'utf8'));
const missing = [];
const mismatched = [];

for (const entry of wwwInventory.files) {
  const target = path.join(ASSETS_PUBLIC, entry.path);
  if (!fs.existsSync(target)) {
    missing.push(entry.path);
    continue;
  }
  const buf = fs.readFileSync(target);
  if (buf.length !== entry.size || sha256(buf) !== entry.sha256) {
    mismatched.push(entry.path);
  }
}

if (missing.length > 0 || mismatched.length > 0) {
  console.error(`Archivos faltantes en assets/public/: ${missing.length}`);
  for (const m of missing.slice(0, 30)) console.error(`  - MISSING: ${m}`);
  console.error(`Archivos con hash/tamaño distinto en assets/public/: ${mismatched.length}`);
  for (const m of mismatched.slice(0, 30)) console.error(`  - MISMATCH: ${m}`);
  process.exit(1);
}

console.log(`Verificación assets/public/ OK: ${wwwInventory.files.length} archivos coinciden byte a byte (SHA-256) con www/.`);
