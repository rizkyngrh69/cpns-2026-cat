// Pure CAT BKN Scoring, Passing Grade, & Custom Pack Validation Engine

export function formatCountdown(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function scoreExam(questions, savedAnswers, jalurKey, regulation) {
  const answers = savedAnswers || {};
  const counts = { TWK: 0, TIU: 0, TKP: 0 };
  const scores = { TWK: 0, TIU: 0, TKP: 0 };
  const maxScores = { TWK: 0, TIU: 0, TKP: 0 };
  const bySubtopic = {};

  let answeredCount = 0;

  for (const q of questions) {
    const type = q.type;
    const picked = answers[q.id];
    const subKey = `${type}:${q.subtopic || 'Umum'}`;

    if (!bySubtopic[subKey]) {
      bySubtopic[subKey] = {
        type,
        subtopic: q.subtopic || 'Umum',
        totalQuestions: 0,
        answered: 0,
        earnedPoints: 0,
        maxPoints: 0,
        correctOrMaxCount: 0
      };
    }

    const bucket = bySubtopic[subKey];
    bucket.totalQuestions += 1;
    bucket.maxPoints += 5;
    counts[type] = (counts[type] || 0) + 1;
    maxScores[type] = (maxScores[type] || 0) + 5;

    if (picked) {
      answeredCount += 1;
      bucket.answered += 1;
    }

    if (type === 'TKP') {
      const pts = picked && q.scores && typeof q.scores[picked] === 'number' ? q.scores[picked] : 0;
      scores.TKP += pts;
      bucket.earnedPoints += pts;
      if (pts === 5) bucket.correctOrMaxCount += 1;
    } else {
      const isRight = Boolean(picked && picked === q.answer);
      const pts = isRight ? 5 : 0;
      scores[type] = (scores[type] || 0) + pts;
      bucket.earnedPoints += pts;
      if (isRight) bucket.correctOrMaxCount += 1;
    }
  }

  const total = scores.TWK + scores.TIU + scores.TKP;
  const maxTotal = maxScores.TWK + maxScores.TIU + maxScores.TKP;
  const jalur = regulation?.jalur?.[jalurKey] || regulation?.jalur?.umum;

  const isFullSKD = counts.TWK === 30 && counts.TIU === 35 && counts.TKP === 45;
  let passed = false;
  let passDetails = [];

  if (jalur) {
    if (jalur.mode === 'per_subtest') {
      const twkOk = counts.TWK === 0 || scores.TWK >= scaleTarget(jalur.twk, counts.TWK, 30);
      const tiuOk = counts.TIU === 0 || scores.TIU >= scaleTarget(jalur.tiu, counts.TIU, 35);
      const tkpOk = counts.TKP === 0 || scores.TKP >= scaleTarget(jalur.tkp, counts.TKP, 45);
      passed = twkOk && tiuOk && tkpOk;
      if (counts.TWK > 0) passDetails.push({ label: 'TWK', score: scores.TWK, target: scaleTarget(jalur.twk, counts.TWK, 30), ok: twkOk });
      if (counts.TIU > 0) passDetails.push({ label: 'TIU', score: scores.TIU, target: scaleTarget(jalur.tiu, counts.TIU, 35), ok: tiuOk });
      if (counts.TKP > 0) passDetails.push({ label: 'TKP', score: scores.TKP, target: scaleTarget(jalur.tkp, counts.TKP, 45), ok: tkpOk });
    } else {
      const tiuTarget = counts.TIU > 0 ? scaleTarget(jalur.tiu, counts.TIU, 35) : 0;
      const tiuOk = counts.TIU === 0 || scores.TIU >= tiuTarget;
      const totalTarget = isFullSKD ? jalur.totalMin : Math.round((jalur.totalMin / 550) * maxTotal);
      const totalOk = total >= totalTarget;
      passed = tiuOk && totalOk;
      if (counts.TIU > 0) passDetails.push({ label: 'TIU', score: scores.TIU, target: tiuTarget, ok: tiuOk });
      passDetails.push({ label: 'Total SKD', score: total, target: totalTarget, ok: totalOk });
    }
  }

  return {
    twk: scores.TWK,
    tiu: scores.TIU,
    tkp: scores.TKP,
    total,
    maxScores: {
      twk: maxScores.TWK,
      tiu: maxScores.TIU,
      tkp: maxScores.TKP,
      total: maxTotal
    },
    counts,
    isFullSKD,
    answeredCount,
    unansweredCount: questions.length - answeredCount,
    passed,
    jalurLabel: jalur?.label || 'Kebutuhan Umum',
    passDetails,
    bySubtopic: Object.values(bySubtopic)
  };
}

function scaleTarget(officialTarget, actualCount, fullCount) {
  if (actualCount === fullCount) return officialTarget;
  return Math.ceil((officialTarget / fullCount) * actualCount);
}

export function validateImportedPack(data) {
  if (!data || typeof data !== 'object') {
    return { ok: false, error: 'File JSON harus berupa objek atau array soal yang valid.' };
  }
  const title = Array.isArray(data) ? 'Paket Soal Impor' : (data.title || 'Paket Soal Impor');
  const questions = Array.isArray(data) ? data : data.questions;

  if (!Array.isArray(questions) || questions.length === 0) {
    return { ok: false, error: 'Daftar soal (questions) tidak ditemukan atau kosong.' };
  }

  const keys = ['A', 'B', 'C', 'D', 'E'];
  const seenIds = new Set();
  const normalized = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q || typeof q !== 'object') {
      return { ok: false, error: `Soal urutan ke-${i + 1} bukan objek yang valid.` };
    }
    const id = q.id || `IMP-${i + 1}`;
    if (seenIds.has(id)) {
      return { ok: false, error: `Terdapat ID soal duplikat: ${id}.` };
    }
    seenIds.add(id);

    if (!['TWK', 'TIU', 'TKP'].includes(q.type)) {
      return { ok: false, error: `Soal ${id}: tipe harus TWK, TIU, atau TKP.` };
    }
    if (!q.stem || typeof q.stem !== 'string') {
      return { ok: false, error: `Soal ${id}: teks pertanyaan (stem) wajib diisi.` };
    }
    if (!q.options || keys.some((k) => typeof q.options[k] !== 'string' || !q.options[k].trim())) {
      return { ok: false, error: `Soal ${id}: seluruh opsi A–E wajib diisi.` };
    }

    if (q.type === 'TKP') {
      if (!q.scores || typeof q.scores !== 'object') {
        return { ok: false, error: `Soal TKP ${id}: wajib memiliki objek scores (1–5) untuk opsi A–E.` };
      }
      const vals = keys.map((k) => q.scores[k]).sort((a, b) => a - b);
      if (JSON.stringify(vals) !== '[1,2,3,4,5]') {
        return { ok: false, error: `Soal TKP ${id}: bobot skor A–E harus permutasi tepat [1, 2, 3, 4, 5].` };
      }
    } else if (!keys.includes(q.answer)) {
      return { ok: false, error: `Soal ${id}: kunci jawaban (answer) harus salah satu dari A–E.` };
    }

    normalized.push({
      id,
      number: i + 1,
      type: q.type,
      subtopic: q.subtopic || 'Umum',
      stem: q.stem.trim(),
      options: { ...q.options },
      answer: q.type === 'TKP' ? (q.answer || keys.find((k) => q.scores[k] === 5)) : q.answer,
      scores: q.type === 'TKP' ? { ...q.scores } : null,
      explanation: q.explanation || 'Pembahasan tidak disertakan dalam paket impor.',
      figureSpec: q.figureSpec || null,
      optionFigures: q.optionFigures || null
    });
  }

  return {
    ok: true,
    pack: {
      id: `custom-${Date.now()}`,
      title: String(title).trim(),
      questions: normalized
    }
  };
}
