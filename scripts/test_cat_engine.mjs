import assert from 'node:assert/strict';
import fs from 'node:fs';
import { formatCountdown, scoreExam, validateImportedPack } from '../web/src/engine.js';
import { renderFiguralPrompt, renderFiguralTile } from '../web/src/figural.js';

const reg = JSON.parse(fs.readFileSync('D:\\Projects\\cpns-2026-cat\\raw\\regulation_2026.json', 'utf8'));
const packSpecs = [
  { id: 'paket-1', files: ['tryout_twk_30.json', 'tryout_tiu_35.json', 'tryout_tkp_45.json'] },
  { id: 'paket-2', files: ['paket2_twk_30.json', 'paket2_tiu_35.json', 'paket2_tkp_45.json'] },
  { id: 'paket-3', files: ['paket3_twk_30.json', 'paket3_tiu_35.json', 'paket3_tkp_45.json'] },
  { id: 'paket-4', files: ['paket4_twk_30.json', 'paket4_tiu_35.json', 'paket4_tkp_45.json'] },
  { id: 'paket-5', files: ['paket5_twk_30.json', 'paket5_tiu_35.json', 'paket5_tkp_45.json'] }
];

const loadedPacks = packSpecs.map((p) => {
  const twk = JSON.parse(fs.readFileSync(`D:\\Projects\\cpns-2026-cat\\raw\\${p.files[0]}`, 'utf8'));
  const tiu = JSON.parse(fs.readFileSync(`D:\\Projects\\cpns-2026-cat\\raw\\${p.files[1]}`, 'utf8'));
  const tkp = JSON.parse(fs.readFileSync(`D:\\Projects\\cpns-2026-cat\\raw\\${p.files[2]}`, 'utf8'));
  return { id: p.id, twk, tiu, tkp, all: [...twk, ...tiu, ...tkp] };
});

const { twk, tiu, tkp, all: allQuestions } = loadedPacks[0];

// 1. formatCountdown
assert.equal(formatCountdown(6000), '01:40:00');
assert.equal(formatCountdown(7800), '02:10:00');
assert.equal(formatCountdown(0), '00:00:00');
assert.equal(formatCountdown(-5), '00:00:00');

// 2. All 5 packs score 550 on perfect answers and 0 on blank answers, and all 25 figural SVGs render
for (const pack of loadedPacks) {
  assert.equal(pack.all.length, 110, `${pack.id} must have 110 questions`);
  const perfect = {};
  for (const q of pack.all) perfect[q.id] = q.answer;
  const res = scoreExam(pack.all, perfect, 'umum', reg);
  assert.equal(res.twk, 150, `${pack.id} perfect TWK`);
  assert.equal(res.tiu, 175, `${pack.id} perfect TIU`);
  assert.equal(res.tkp, 225, `${pack.id} perfect TKP`);
  assert.equal(res.total, 550, `${pack.id} perfect total`);
  assert.equal(res.passed, true, `${pack.id} perfect passed`);

  const blankRes = scoreExam(pack.all, {}, 'umum', reg);
  assert.equal(blankRes.total, 0, `${pack.id} blank total`);
  assert.equal(blankRes.unansweredCount, 110, `${pack.id} blank unansweredCount`);

  const figQs = pack.tiu.slice(30);
  assert.equal(figQs.length, 5, `${pack.id} has 5 figural questions`);
  for (const fq of figQs) {
    const promptSvg = renderFiguralPrompt(fq.figureSpec);
    const ansSvg = renderFiguralTile(fq.optionFigures[fq.answer]);
    assert.ok(promptSvg.includes('<svg'), `${fq.id} prompt SVG`);
    assert.ok(ansSvg.includes('<svg'), `${fq.id} answer SVG`);
  }
}

// 3. Umum boundary: 65 / 80 / 166 passes; 60 / 175 / 225 fails TWK even with total 460
const exactPassUmum = {};
twk.slice(0, 13).forEach((q) => { exactPassUmum[q.id] = q.answer; });
tiu.slice(0, 16).forEach((q) => { exactPassUmum[q.id] = q.answer; });
tkp.forEach((q, idx) => {
  const targetPts = idx < 34 ? 4 : (idx < 44 ? 3 : 0);
  if (targetPts > 0) {
    exactPassUmum[q.id] = Object.keys(q.scores).find((k) => q.scores[k] === targetPts);
  }
});
const umumPassRes = scoreExam(allQuestions, exactPassUmum, 'umum', reg);
assert.equal(umumPassRes.twk, 65);
assert.equal(umumPassRes.tiu, 80);
assert.equal(umumPassRes.tkp, 166);
assert.equal(umumPassRes.passed, true);

const umumFailTwk = {};
twk.slice(0, 12).forEach((q) => { umumFailTwk[q.id] = q.answer; });
tiu.forEach((q) => { umumFailTwk[q.id] = q.answer; });
tkp.forEach((q) => { umumFailTwk[q.id] = q.answer; });
const umumFailRes = scoreExam(allQuestions, umumFailTwk, 'umum', reg);
assert.equal(umumFailRes.total, 460);
assert.equal(umumFailRes.passed, false);

// 4. Cumlaude & Diaspora: TIU 85 + Total 311 passes; TIU 80 + Total 400 fails
const cumPass = {};
twk.slice(0, 10).forEach((q) => { cumPass[q.id] = q.answer; });
tiu.slice(0, 17).forEach((q) => { cumPass[q.id] = q.answer; });
tkp.forEach((q, idx) => {
  if (idx < 35) cumPass[q.id] = q.answer;
  else if (idx === 35) cumPass[q.id] = Object.keys(q.scores).find((k) => q.scores[k] === 1);
});
const cumPassRes = scoreExam(allQuestions, cumPass, 'cumlaude_diaspora', reg);
assert.equal(cumPassRes.tiu, 85);
assert.equal(cumPassRes.total, 311);
assert.equal(cumPassRes.passed, true);

const cumFailTiu = {};
twk.forEach((q) => { cumFailTiu[q.id] = q.answer; });
tiu.slice(0, 16).forEach((q) => { cumFailTiu[q.id] = q.answer; });
tkp.slice(0, 34).forEach((q) => { cumFailTiu[q.id] = q.answer; });
const cumFailRes = scoreExam(allQuestions, cumFailTiu, 'cumlaude_diaspora', reg);
assert.equal(cumFailRes.total, 400);
assert.equal(cumFailRes.passed, false);

// 5. Disabilitas / Papua: TIU 60 + Total 286 passes; TIU 55 + Total 300 fails
const disPass = {};
twk.slice(0, 10).forEach((q) => { disPass[q.id] = q.answer; });
tiu.slice(0, 12).forEach((q) => { disPass[q.id] = q.answer; });
tkp.forEach((q, idx) => {
  if (idx < 35) disPass[q.id] = q.answer;
  else if (idx === 35) disPass[q.id] = Object.keys(q.scores).find((k) => q.scores[k] === 1);
});
const disPassRes = scoreExam(allQuestions, disPass, 'disabilitas_papua', reg);
assert.equal(disPassRes.tiu, 60);
assert.equal(disPassRes.total, 286);
assert.equal(disPassRes.passed, true);

const disFailTiu = {};
twk.slice(0, 20).forEach((q) => { disFailTiu[q.id] = q.answer; });
tiu.slice(0, 11).forEach((q) => { disFailTiu[q.id] = q.answer; });
tkp.slice(0, 29).forEach((q) => { disFailTiu[q.id] = q.answer; });
const disFailRes = scoreExam(allQuestions, disFailTiu, 'disabilitas_papua', reg);
assert.equal(disFailRes.total, 300);
assert.equal(disFailRes.passed, false);

// 6. validateImportedPack
const validImport = validateImportedPack({
  title: 'Latihan Tambahan',
  questions: [
    {
      id: 'EXT-1',
      type: 'TWK',
      subtopic: 'Nasionalisme',
      stem: 'Siapa tokoh pendiri Indische Partij?',
      options: { A: 'A', B: 'B', C: 'Tiga Serangkai', D: 'D', E: 'E' },
      answer: 'C',
      explanation: 'Tiga Serangkai mendirikan Indische Partij tahun 1912.'
    },
    {
      id: 'EXT-2',
      type: 'TKP',
      subtopic: 'Pelayanan Publik',
      stem: 'Warga meminta bantuan dokumen...',
      options: { A: '1', B: '2', C: '3', D: '4', E: '5' },
      scores: { A: 1, B: 2, C: 3, D: 4, E: 5 }
    }
  ]
});
assert.equal(validImport.ok, true);
assert.equal(validImport.pack.questions.length, 2);

const badTkpImport = validateImportedPack({
  questions: [
    {
      id: 'BAD-1',
      type: 'TKP',
      stem: 'TKP invalid scores',
      options: { A: '1', B: '2', C: '3', D: '4', E: '5' },
      scores: { A: 5, B: 5, C: 3, D: 2, E: 1 }
    }
  ]
});
assert.equal(badTkpImport.ok, false);

// 7. Validate all Google Drive parsed packs score cleanly
const gdPacks = JSON.parse(fs.readFileSync('D:\\Projects\\cpns-2026-cat\\raw\\gdrive_packs.json', 'utf8'));
for (const gp of gdPacks) {
  const perf = {};
  for (const q of gp.questions) perf[q.id] = q.answer;
  const res = scoreExam(gp.questions, perf, 'umum', reg);
  assert.equal(res.total, gp.questions.length * 5, `${gp.id} perfect score`);
  assert.equal(res.passed, true, `${gp.id} perfect pass`);
  const blank = scoreExam(gp.questions, {}, 'umum', reg);
  assert.equal(blank.total, 0, `${gp.id} blank score`);
}

console.log(`ALL CAT ENGINE UNIT TESTS PASSED (5 curated packs + ${gdPacks.length} GDrive packs + 25 Figural SVGs + all boundaries green).`);
