import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const APK_PATH = path.resolve(ROOT, process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk');
const WWW_MANIFEST = path.join(ROOT, 'build-manifests/www-inventory.json');
const CAP_CONFIG = path.join(ROOT, 'capacitor.config.json');
const OUT_REPORT = path.join(ROOT, 'build-manifests/apk-verification.json');

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(APK_PATH)) {
  fail(`No se encontró el APK en: ${APK_PATH}`);
}
const apkStat = fs.statSync(APK_PATH);
if (apkStat.size <= 0) {
  fail(`El APK está vacío: ${APK_PATH}`);
}
if (!fs.existsSync(WWW_MANIFEST)) {
  fail('No se encontró build-manifests/www-inventory.json. Ejecuta "npm run prepare:web" primero.');
}

const wwwInventory = JSON.parse(fs.readFileSync(WWW_MANIFEST, 'utf8'));
const capConfig = JSON.parse(fs.readFileSync(CAP_CONFIG, 'utf8'));

// Read APK ZIP central directory reliably using unzip -Z1 / -Zl (or python3 zipfile fallback)
let entries = [];
try {
  const pyScript = `
import json, sys, zipfile
with zipfile.ZipFile(sys.argv[1], 'r') as z:
    out = [{"name": i.filename, "size": i.file_size, "compress_size": i.compress_size, "compress_type": i.compress_type} for i in z.infolist()]
print(json.dumps(out))
`;
  const raw = execFileSync('python3', ['-c', pyScript, APK_PATH], { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  entries = JSON.parse(raw);
} catch (err) {
  fail(`No se pudo inspeccionar el APK con python3 zipfile: ${err.message}`);
}

const seen = new Map();
const duplicates = [];
for (const e of entries) {
  if (seen.has(e.name)) {
    duplicates.push(e.name);
  }
  seen.set(e.name, e);
}

// Required Android core entries
const requiredApkEntries = [
  'AndroidManifest.xml',
  'classes.dex',
  'assets/public/index.html',
  'assets/public/manifest.webmanifest',
  'assets/public/css/style.css',
  'assets/public/js/main.js',
  'assets/public/assets/logo.jpg',
  'assets/public/data/bible_catalog.json'
];
const missingCore = requiredApkEntries.filter((k) => !seen.has(k));

// Compare every file in www-inventory.json against assets/public/<path> inside APK
const missingWeb = [];
const sizeMismatches = [];
const compressedGz = [];

for (const file of wwwInventory.files) {
  const apkEntryName = `assets/public/${file.path}`;
  const apkEntry = seen.get(apkEntryName);
  if (!apkEntry) {
    missingWeb.push(apkEntryName);
    continue;
  }
  if (apkEntry.size !== file.size) {
    sizeMismatches.push({ path: apkEntryName, expected: file.size, actual: apkEntry.size });
  }
  if ((file.path.endsWith('.json.gz') || file.path.endsWith('.json.bin')) && apkEntry.compress_type !== 0) {
    compressedGz.push(apkEntryName);
  }
}

// Verify ALL .json.bin / .json.gz entries inside the APK can actually be gunzipped and parsed as JSON
let gzChecked = 0;
const corruptGz = [];
try {
  const gzListRaw = execFileSync(
    'python3',
    [
      '-c',
      `
import gzip, json, sys, zipfile
bad = []
ok = 0
with zipfile.ZipFile(sys.argv[1], 'r') as z:
    for name in z.namelist():
        if name.startswith('assets/public/data/') and (name.endswith('.json.gz') or name.endswith('.json.bin')):
            data = z.read(name)
            if len(data) < 2 or data[0] != 0x1f or data[1] != 0x8b:
                bad.append({"path": name, "error": "Sin cabecera gzip 1F 8B"})
                continue
            try:
                text = gzip.decompress(data).decode('utf-8')
                json.loads(text)
                ok += 1
            except Exception as e:
                bad.append({"path": name, "error": str(e)})
print(json.dumps({"ok": ok, "bad": bad}))
`,
      APK_PATH
    ],
    { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
  );
  const gzRes = JSON.parse(gzListRaw);
  gzChecked = gzRes.ok;
  corruptGz.push(...gzRes.bad);
} catch (err) {
  fail(`Error verificando integridad gzip dentro del APK: ${err.message}`);
}

const dataEntriesInApk = entries.filter((e) => e.name.startsWith('assets/public/data/')).length;

// Verify applicationId via aapt2 / aapt when ANDROID_HOME is set
let detectedAppId = null;
const androidHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '';
if (androidHome && fs.existsSync(path.join(androidHome, 'build-tools'))) {
  try {
    const btDirs = fs.readdirSync(path.join(androidHome, 'build-tools')).sort();
    const latestBt = btDirs[btDirs.length - 1];
    const aaptBin = path.join(androidHome, 'build-tools', latestBt, 'aapt2');
    const aaptOld = path.join(androidHome, 'build-tools', latestBt, 'aapt');
    const bin = fs.existsSync(aaptBin) ? aaptBin : (fs.existsSync(aaptOld) ? aaptOld : null);
    if (bin) {
      const badging = execFileSync(bin, ['dump', 'badging', APK_PATH], { encoding: 'utf8' });
      const m = /package:\s+name='([^']+)'/.exec(badging);
      if (m) detectedAppId = m[1];
    }
  } catch {
    // Non-fatal; report below
  }
}

const appIdMismatch = detectedAppId && detectedAppId !== capConfig.appId;

const report = {
  verifiedAt: new Date().toISOString(),
  apkPath: path.relative(ROOT, APK_PATH),
  apkSizeBytes: apkStat.size,
  apkSizeMB: Number((apkStat.size / 1024 / 1024).toFixed(2)),
  expectedAppId: capConfig.appId,
  detectedAppId,
  totalZipEntries: entries.length,
  dataEntriesInApk,
  expectedWebFiles: wwwInventory.files.length,
  duplicatesCount: duplicates.length,
  duplicates,
  missingCore,
  missingWebCount: missingWeb.length,
  missingWeb: missingWeb.slice(0, 50),
  sizeMismatchesCount: sizeMismatches.length,
  sizeMismatches: sizeMismatches.slice(0, 50),
  gzChecked,
  recompressedGzCount: compressedGz.length,
  corruptGzCount: corruptGz.length,
  corruptGz: corruptGz.slice(0, 50)
};

fs.mkdirSync(path.dirname(OUT_REPORT), { recursive: true });
fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2));

console.log(`APK: ${report.apkPath} (${report.apkSizeMB} MB, ${report.totalZipEntries} entradas ZIP)`);
console.log(`Web empaquetada esperada: ${report.expectedWebFiles} archivos (datos en APK: ${dataEntriesInApk})`);
console.log(`Archivos comprimidos (.json.bin/.json.gz) verificados (descompresión + JSON válido): ${gzChecked}`);
if (detectedAppId) console.log(`applicationId detectado: ${detectedAppId}`);
if (compressedGz.length > 0) {
  console.warn(`AVISO: ${compressedGz.length} archivo(s) gzip fueron recomprimidos por ZIP (esperado compress_type=0).`);
}

const failed =
  duplicates.length > 0 ||
  missingCore.length > 0 ||
  missingWeb.length > 0 ||
  sizeMismatches.length > 0 ||
  corruptGz.length > 0 ||
  appIdMismatch;

if (failed) {
  if (duplicates.length) console.error(`ERROR: Entradas duplicadas en APK: ${duplicates.slice(0, 20).join(', ')}`);
  if (missingCore.length) console.error(`ERROR: Faltan archivos críticos Android: ${missingCore.join(', ')}`);
  if (missingWeb.length) console.error(`ERROR: Faltan ${missingWeb.length} archivo(s) web en APK. Primeros: ${missingWeb.slice(0, 20).join(', ')}`);
  if (sizeMismatches.length) console.error(`ERROR: ${sizeMismatches.length} archivo(s) con tamaño alterado en APK.`);
  if (corruptGz.length) console.error(`ERROR: ${corruptGz.length} archivo(s) gzip corruptos dentro del APK.`);
  if (appIdMismatch) console.error(`ERROR: applicationId (${detectedAppId}) != capacitor.config.json (${capConfig.appId})`);
  process.exit(1);
}

console.log('VERIFICACIÓN FINAL DEL APK SUPERADA AL 100%.');
