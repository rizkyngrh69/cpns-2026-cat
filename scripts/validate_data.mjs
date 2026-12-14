import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'D:\\Projects\\cpns-2026-cat';
const RAW_DIR = path.join(ROOT, 'raw');

const errors = [];
const warnings = [];

function readJson(file) {
  const full = path.join(RAW_DIR, file);
  if (!fs.existsSync(full)) {
    errors.push(`Missing file: ${full}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${file}: ${err.message}`);
    return null;
  }
}

const reg = readJson('regulation_2026.json');
if (reg) {
  if (reg.regulation?.totalQuestions !== 110) errors.push('regulation.totalQuestions must be 110');
  if (reg.regulation?.durationMinutes !== 100) errors.push('regulation.durationMinutes must be 100');
  if (reg.regulation?.maxScore !== 550) errors.push('regulation.maxScore must be 550');
  if (!Array.isArray(reg.studyPlan) || reg.studyPlan.length !== 30) {
    errors.push(`studyPlan must have 30 days, found ${reg.studyPlan?.length}`);
  }
}

// Validate study modules
const studyFiles = [
  { file: 'study_twk.json', expectedCount: 5, cat: 'TWK' },
  { file: 'study_tiu.json', expectedCount: 6, cat: 'TIU' },
  { file: 'study_tkp.json', expectedCount: 6, cat: 'TKP' }
];

const seenModuleIds = new Set();
let totalModules = 0;

for (const spec of studyFiles) {
  const mods = readJson(spec.file);
  if (!Array.isArray(mods)) {
    errors.push(`${spec.file} must be an array`);
    continue;
  }
  if (mods.length !== spec.expectedCount) {
    errors.push(`${spec.file} expected ${spec.expectedCount} modules, got ${mods.length}`);
  }
  for (const mod of mods) {
    totalModules++;
    if (!mod.id || seenModuleIds.has(mod.id)) {
      errors.push(`Duplicate or missing module id: ${mod.id}`);
    }
    seenModuleIds.add(mod.id);
    if (mod.category !== spec.cat) errors.push(`Module ${mod.id} category mismatch: ${mod.category}`);
    if (!Array.isArray(mod.sections) || mod.sections.length < 1) {
      errors.push(`Module ${mod.id} must have at least 1 section`);
    }
    if (!Array.isArray(mod.flashcards) || mod.flashcards.length < 4) {
      errors.push(`Module ${mod.id} must have >= 4 flashcards, found ${mod.flashcards?.length}`);
    }
    if (!Array.isArray(mod.miniDrills) || mod.miniDrills.length < 3) {
      errors.push(`Module ${mod.id} must have >= 3 miniDrills, found ${mod.miniDrills?.length}`);
    } else {
      for (const drill of mod.miniDrills) {
        validateQuestionItem(drill, `miniDrill ${drill.id} (${mod.id})`, false);
      }
    }
  }
}

function validateQuestionItem(q, label, requireNumber = true) {
  const keys = ['A', 'B', 'C', 'D', 'E'];
  if (!q.id) errors.push(`${label}: missing id`);
  if (requireNumber && typeof q.number !== 'number') errors.push(`${label}: missing numeric number`);
  if (!q.stem || typeof q.stem !== 'string' || q.stem.trim().length < 5) {
    errors.push(`${label}: invalid stem`);
  }
  if (!q.options || typeof q.options !== 'object') {
    errors.push(`${label}: missing options`);
    return;
  }
  const optTexts = new Set();
  for (const k of keys) {
    if (!q.options[k] || typeof q.options[k] !== 'string') {
      errors.push(`${label}: missing option ${k}`);
    } else {
      optTexts.add(q.options[k].trim());
    }
  }
  if (optTexts.size !== 5) {
    errors.push(`${label}: duplicate option text detected`);
  }
  if (!keys.includes(q.answer)) {
    errors.push(`${label}: invalid answer '${q.answer}'`);
  }
  if (!q.explanation || q.explanation.trim().length < 10) {
    errors.push(`${label}: missing explanation`);
  }
  if (q.type === 'TKP') {
    if (!q.scores || typeof q.scores !== 'object') {
      errors.push(`${label}: TKP missing scores object`);
    } else {
      const vals = keys.map((k) => q.scores[k]).sort((a, b) => a - b);
      if (JSON.stringify(vals) !== '[1,2,3,4,5]') {
        errors.push(`${label}: TKP scores must be exact permutation of [1,2,3,4,5], got ${JSON.stringify(vals)}`);
      }
      if (q.scores[q.answer] !== 5) {
        errors.push(`${label}: TKP answer '${q.answer}' does not have score 5 (has ${q.scores[q.answer]})`);
      }
    }
  }
}

// Validate all 5 tryout packs (550 questions total)
const packs = [
  { id: 'paket-1', files: [{ file: 'tryout_twk_30.json', count: 30, type: 'TWK' }, { file: 'tryout_tiu_35.json', count: 35, type: 'TIU' }, { file: 'tryout_tkp_45.json', count: 45, type: 'TKP' }] },
  { id: 'paket-2', files: [{ file: 'paket2_twk_30.json', count: 30, type: 'TWK' }, { file: 'paket2_tiu_35.json', count: 35, type: 'TIU' }, { file: 'paket2_tkp_45.json', count: 45, type: 'TKP' }] },
  { id: 'paket-3', files: [{ file: 'paket3_twk_30.json', count: 30, type: 'TWK' }, { file: 'paket3_tiu_35.json', count: 35, type: 'TIU' }, { file: 'paket3_tkp_45.json', count: 45, type: 'TKP' }] },
  { id: 'paket-4', files: [{ file: 'paket4_twk_30.json', count: 30, type: 'TWK' }, { file: 'paket4_tiu_35.json', count: 35, type: 'TIU' }, { file: 'paket4_tkp_45.json', count: 45, type: 'TKP' }] },
  { id: 'paket-5', files: [{ file: 'paket5_twk_30.json', count: 30, type: 'TWK' }, { file: 'paket5_tiu_35.json', count: 35, type: 'TIU' }, { file: 'paket5_tkp_45.json', count: 45, type: 'TKP' }] }
];

const seenQIds = new Set();
const seenStems = new Set();
let totalQuestions = 0;

for (const pack of packs) {
  const packQuestions = [];
  for (const tf of pack.files) {
    const qs = readJson(tf.file);
    if (!Array.isArray(qs)) {
      errors.push(`${tf.file} must be an array`);
      continue;
    }
    if (qs.length !== tf.count) {
      errors.push(`${tf.file} expected ${tf.count} questions, got ${qs.length}`);
    }
    const dist = { A: 0, B: 0, C: 0, D: 0, E: 0 };
    for (const q of qs) {
      if (seenQIds.has(q.id)) errors.push(`Duplicate question id: ${q.id}`);
      seenQIds.add(q.id);
      const normStem = (q.stem || '').trim().toLowerCase();
      if (seenStems.has(normStem)) errors.push(`Duplicate stem across packs in ${q.id}`);
      seenStems.add(normStem);
      if (q.type !== tf.type) errors.push(`${q.id}: expected type ${tf.type}, got ${q.type}`);
      validateQuestionItem(q, q.id, true);
      if (dist[q.answer] !== undefined) dist[q.answer]++;
      if (q.id && /TIU-3[1-5]$/.test(q.id)) {
        if (!q.figureSpec || !q.optionFigures) {
          errors.push(`${q.id}: figural question missing figureSpec or optionFigures`);
        }
      }
      packQuestions.push(q);
      totalQuestions++;
    }
    console.log(`${pack.id} / ${tf.file} dist:`, dist);
    const maxLetter = Math.max(...Object.values(dist));
    if (maxLetter > Math.ceil(tf.count * 0.55)) {
      warnings.push(`${tf.file} answer distribution is skewed: ${JSON.stringify(dist)}`);
    }
  }

  if (packQuestions.length !== 110) {
    errors.push(`${pack.id} expected 110 questions, got ${packQuestions.length}`);
  }
  packQuestions.forEach((q, idx) => {
    if (q.number !== idx + 1) {
      errors.push(`${pack.id} question ${q.id} has number ${q.number}, expected ${idx + 1}`);
    }
  });
}

if (warnings.length > 0) {
  console.warn('WARNINGS:\n - ' + warnings.join('\n - '));
}

// Validate Google Drive parsed packs and library
const gdPacks = readJson('gdrive_packs.json');
let gdTotalQs = 0;
if (!Array.isArray(gdPacks) || gdPacks.length === 0) {
  errors.push('gdrive_packs.json must be a non-empty array');
} else {
  const gdIds = new Set();
  for (const gp of gdPacks) {
    if (!gp.id || !Array.isArray(gp.questions) || gp.questions.length === 0) {
      errors.push(`Invalid gdrive pack: ${gp.id}`);
      continue;
    }
    for (const q of gp.questions) {
      if (gdIds.has(q.id)) errors.push(`Duplicate gdrive question id: ${q.id}`);
      gdIds.add(q.id);
      validateQuestionItem(q, q.id, true);
      if (!q.sourceFile || !q.sourceUrl) {
        errors.push(`${q.id}: missing sourceFile or sourceUrl provenance`);
      }
      gdTotalQs++;
    }
  }
}

const gdLib = readJson('gdrive_library.json');
if (!Array.isArray(gdLib) || gdLib.length === 0) {
  errors.push('gdrive_library.json must be a non-empty array');
}

if (errors.length > 0) {
  console.error('VALIDATION FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}

console.log(`VALIDATION PASSED: ${totalModules} study modules, ${packs.length} curated packs (${totalQuestions} Qs), ${gdPacks.length} GDrive packs (${gdTotalQs} Qs entries), ${gdLib.length} GDrive library files.`);
