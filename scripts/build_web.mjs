import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'D:\\Projects\\cpns-2026-cat';
const RAW_DIR = path.join(ROOT, 'raw');
const SRC_DIR = path.join(ROOT, 'web', 'src');
const OUT_FILE = path.join(ROOT, 'web', 'dist', 'app.bundle.js');

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(RAW_DIR, name), 'utf8'));
}

const tryoutPacks = [
  {
    id: 'paket-1',
    code: 'Paket 1',
    title: 'Simulasi Penuh SKD CPNS 2026 — Paket 1',
    subtitle: 'Standar Resmi & Penalaran Dasar (Nasionalisme, Integritas, Figural, & Pelayanan Publik)',
    difficulty: 'Standar BKN',
    questions: [
      ...loadJson('tryout_twk_30.json'),
      ...loadJson('tryout_tiu_35.json'),
      ...loadJson('tryout_tkp_45.json')
    ]
  },
  {
    id: 'paket-2',
    code: 'Paket 2',
    title: 'Simulasi Penuh SKD CPNS 2026 — Paket 2',
    subtitle: 'Fokus Diplomasi Sejarah, BerAKHLAK, Logika Proposisi, & Kolaborasi Lintas Unit',
    difficulty: 'Menengah',
    questions: [
      ...loadJson('paket2_twk_30.json'),
      ...loadJson('paket2_tiu_35.json'),
      ...loadJson('paket2_tkp_45.json')
    ]
  },
  {
    id: 'paket-3',
    code: 'Paket 3',
    title: 'Simulasi Penuh SKD CPNS 2026 — Paket 3',
    subtitle: 'Fokus Wawasan Nusantara, Konstitusi BPK/DPR, Analitis Meja Bundar, & Ketahanan Siber',
    difficulty: 'Menengah–Tinggi',
    questions: [
      ...loadJson('paket3_twk_30.json'),
      ...loadJson('paket3_tiu_35.json'),
      ...loadJson('paket3_tkp_45.json')
    ]
  },
  {
    id: 'paket-4',
    code: 'Paket 4',
    title: 'Simulasi Penuh SKD CPNS 2026 — Paket 4',
    subtitle: 'Fokus HAM Pasal 28A–J, WBK/WBBM, Peluang & Matriks Figural, & Anti-Radikalisme',
    difficulty: 'HOTS',
    questions: [
      ...loadJson('paket4_twk_30.json'),
      ...loadJson('paket4_tiu_35.json'),
      ...loadJson('paket4_tkp_45.json')
    ]
  },
  {
    id: 'paket-5',
    code: 'Paket 5',
    title: 'Simulasi Penuh SKD CPNS 2026 — Paket 5 (Prediksi Final)',
    subtitle: 'Prediksi Komprehensif HOTS 2026: E-Procurement, BSSN, Silogisme Kompleks, & UU PDP',
    difficulty: 'Prediksi Final',
    questions: [
      ...loadJson('paket5_twk_30.json'),
      ...loadJson('paket5_tiu_35.json'),
      ...loadJson('paket5_tkp_45.json')
    ]
  }
];

const dataPayload = {
  regulation: loadJson('regulation_2026.json'),
  studyModules: [
    ...loadJson('study_twk.json'),
    ...loadJson('study_tiu.json'),
    ...loadJson('study_tkp.json')
  ],
  tryoutPacks,
  gdrivePacks: loadJson('gdrive_packs.json'),
  gdriveLibrary: loadJson('gdrive_library.json'),
  tryoutQuestions: tryoutPacks[0].questions
};

const orderedSourceFiles = [
  'icons.js',
  'figural.js',
  'engine.js',
  'store.js',
  'views/dashboard.js',
  'views/study.js',
  'views/tryout-hub.js',
  'views/cat-exam.js',
  'views/review.js',
  'main.js'
];

function stripModuleSyntax(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(default\s+)?/gm, '');
}

const parts = [
  '/* Auto-generated offline bundle by scripts/build_web.mjs */',
  '(function () {',
  '"use strict";',
  `window.__CPNS_DATA__ = ${JSON.stringify(dataPayload)};`
];

for (const rel of orderedSourceFiles) {
  const full = path.join(SRC_DIR, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing source file: ${full}`);
  }
  const rawCode = fs.readFileSync(full, 'utf8');
  parts.push(`\n/* --- ${rel} --- */\n${stripModuleSyntax(rawCode)}`);
}

parts.push('\n})();\n');

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, parts.join('\n'), 'utf8');
console.log(`Built ${OUT_FILE} (${(fs.statSync(OUT_FILE).size / 1024).toFixed(1)} KB) with ${tryoutPacks.length} tryout packs.`);
