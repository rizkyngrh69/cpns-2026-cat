import { ICONS } from '../icons.js';
import { escapeHtml } from '../store.js';

export function renderDashboardView(ctx) {
  const { data, state, onUpdateState, onNavigate } = ctx;
  const reg = data.regulation;
  const jalur = reg.jalur[state.jalurKey] || reg.jalur.umum;
  const totalMods = data.studyModules.length;
  const doneMods = state.completedModules.length;
  const modPct = totalMods ? Math.round((doneMods / totalMods) * 100) : 0;

  const latestAttempt = state.examHistory[0] || null;
  const fullAttempts = state.examHistory.filter((h) => h.result?.isFullSKD);
  const bestFull = fullAttempts.reduce((best, cur) => (!best || cur.result.total > best.result.total ? cur : best), null);

  // Weakest subtopics across all recorded exams
  const subtopicMap = {};
  for (const att of state.examHistory) {
    for (const s of att.result?.bySubtopic || []) {
      const k = `${s.type}:${s.subtopic}`;
      if (!subtopicMap[k]) subtopicMap[k] = { type: s.type, subtopic: s.subtopic, earned: 0, max: 0 };
      subtopicMap[k].earned += s.earnedPoints;
      subtopicMap[k].max += s.maxPoints;
    }
  }
  const weakList = Object.values(subtopicMap)
    .map((x) => ({ ...x, pct: x.max ? Math.round((x.earned / x.max) * 100) : 0 }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 5);

  const planDone = state.completedPlanDays.length;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Pusat Persiapan SKD CPNS 2026</h1>
        <p class="page-subtitle">Mengacu pada ${escapeHtml(reg.regulation.name)} &mdash; 17 Modul Silabus, ${(data.gdriveLibrary || []).length} File Pustaka Google Drive, &amp; ${data.tryoutPacks.length + (data.gdrivePacks || []).length} Paket Simulasi CAT BKN.</p>
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
        <div>
          <label class="field-label" for="dash-jalur" style="margin-bottom:3px;">Jalur Formasi Anda</label>
          <select id="dash-jalur" class="select" style="min-width:240px;">
            ${Object.values(reg.jalur).map((j) => `<option value="${j.key}" ${j.key === state.jalurKey ? 'selected' : ''}>${escapeHtml(j.label)}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" data-nav="tryout" style="align-self:flex-end;">
          ${ICONS.exam} Mulai Simulasi CAT BKN
        </button>
      </div>
    </div>

    ${state.activeExam ? `
      <div class="banner-alert">
        <div>
          <strong>Sesi Ujian CAT BKN Sedang Berlangsung</strong>
          <div style="font-size:0.88rem;color:var(--ink-secondary);">
            ${escapeHtml(state.activeExam.title)} &mdash; ${Object.keys(state.activeExam.savedAnswers || {}).length} dari ${state.activeExam.questions.length} soal tersimpan.
          </div>
        </div>
        <button class="btn btn-primary btn-sm" id="dash-resume-cat">Lanjutkan Ujian</button>
      </div>
    ` : ''}

    <div class="guided-steps" aria-label="Alur Belajar Disarankan">
      <button class="guided-step-btn" data-nav="study">
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="guided-step-num">1</span>
          <div>
            <div style="font-weight:700;font-size:0.94rem;color:var(--ink-primary);">Pelajari 17 Modul &amp; Pustaka</div>
            <div style="font-size:0.82rem;color:var(--ink-muted);">Materi TWK, TIU, TKP &amp; ${(data.gdriveLibrary || []).length} file Drive</div>
          </div>
        </div>
        ${ICONS.chevronRight}
      </button>
      <button class="guided-step-btn" data-go-tryout-tab="gdrive">
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="guided-step-num">2</span>
          <div>
            <div style="font-weight:700;font-size:0.94rem;color:var(--ink-primary);">Latihan Soal Asli Drive</div>
            <div style="font-size:0.82rem;color:var(--ink-muted);">432 soal terverifikasi dari Google Drive</div>
          </div>
        </div>
        ${ICONS.chevronRight}
      </button>
      <button class="guided-step-btn" data-go-tryout-tab="curated">
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="guided-step-num">3</span>
          <div>
            <div style="font-weight:700;font-size:0.94rem;color:var(--ink-primary);">Simulasi CAT BKN (110 Soal)</div>
            <div style="font-size:0.82rem;color:var(--ink-muted);">5 Paket Penuh &middot; 100 Menit &middot; Skor Langsung</div>
          </div>
        </div>
        ${ICONS.chevronRight}
      </button>
    </div>

    <div class="grid-3">
      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Penguasaan Materi</strong>
          <span class="badge badge-navy tabular-nums">${doneMods} / ${totalMods} Modul</span>
        </div>
        <div class="progress-track" style="margin-bottom:10px;">
          <div class="progress-fill is-emerald" style="width:${modPct}%"></div>
        </div>
        <div style="font-size:0.86rem;color:var(--ink-muted);margin-bottom:12px;">
          ${doneMods === 0 ? 'Belum ada modul selesai. Mulai dari TWK-01 atau cek silabus lengkap.' : `${modPct}% silabus resmi TWK, TIU, dan TKP telah dipelajari.`}
        </div>
        <button class="btn btn-sm" data-nav="study">${ICONS.book} Buka Materi Lengkap</button>
      </div>

      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Target Ambang Batas</strong>
          <span class="badge">${escapeHtml(jalur.label)}</span>
        </div>
        <div style="font-size:0.9rem;color:var(--ink-secondary);margin-bottom:10px;">
          ${escapeHtml(jalur.description)}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;" class="tabular-nums">
          ${jalur.mode === 'per_subtest' ? `
            <span class="badge badge-navy">TWK &ge; ${jalur.twk}</span>
            <span class="badge badge-navy">TIU &ge; ${jalur.tiu}</span>
            <span class="badge badge-navy">TKP &ge; ${jalur.tkp}</span>
          ` : `
            <span class="badge badge-navy">TIU &ge; ${jalur.tiu}</span>
            <span class="badge badge-navy">Total &ge; ${jalur.totalMin}</span>
          `}
        </div>
      </div>

      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Hasil Simulasi Terakhir</strong>
          ${latestAttempt ? `<span class="badge ${latestAttempt.result.passed ? 'badge-emerald' : 'badge-crimson'}">${latestAttempt.result.passed ? 'LULUS' : 'BELUM LULUS'}</span>` : '<span class="badge">Belum Ada</span>'}
        </div>
        ${latestAttempt ? `
          <div class="tabular-nums" style="font-size:1.35rem;font-weight:700;margin-bottom:4px;">
            ${latestAttempt.result.total} <span style="font-size:0.86rem;font-weight:500;color:var(--ink-muted);">/ ${latestAttempt.result.maxScores.total}</span>
          </div>
          <div style="font-size:0.84rem;color:var(--ink-muted);margin-bottom:10px;" class="tabular-nums">
            TWK ${latestAttempt.result.twk} &middot; TIU ${latestAttempt.result.tiu} &middot; TKP ${latestAttempt.result.tkp}
            ${bestFull ? ` &middot; Terbaik Penuh: ${bestFull.result.total}` : ''}
          </div>
          <button class="btn btn-sm" id="dash-open-latest">Lihat Pembahasan</button>
        ` : `
          <div style="font-size:0.86rem;color:var(--ink-muted);margin-bottom:12px;">
            Belum ada riwayat simulasi CAT. Tersedia 5 Paket Simulasi Penuh (550 soal) di Tryout Hub untuk mengukur kesiapan Anda.
          </div>
          <button class="btn btn-sm btn-primary" data-nav="tryout">Mulai Tryout Pertama</button>
        `}
      </div>
    </div>

    <details class="surface-card details-card" style="margin-top:24px;">
      <summary>
        <span>Cetak Biru Resmi SKD CPNS 2026 (${escapeHtml(reg.regulation.shortName)})</span>
        <span class="badge tabular-nums">TWK 30 soal &middot; TIU 35 soal &middot; TKP 45 soal &middot; 100 Menit &middot; Maks 550 Poin</span>
      </summary>
      <div class="data-table-wrap" style="margin-top:16px;">
        <table class="data-table tabular-nums">
          <thead>
            <tr>
              <th>Subtes</th>
              <th>Jumlah Soal</th>
              <th>Bobot Benar</th>
              <th>Salah / Kosong</th>
              <th>Skor Maks</th>
              <th>Ambang Batas Umum</th>
              <th>Cakupan Kisi-Kisi</th>
            </tr>
          </thead>
          <tbody>
            ${Object.values(reg.subtests).map((s) => `
              <tr>
                <td><strong>${s.code}</strong> &mdash; ${escapeHtml(s.name)}</td>
                <td>${s.questionCount} soal</td>
                <td>${s.code === 'TKP' ? '1 s.d. 5' : '+' + s.correctPoints}</td>
                <td>0</td>
                <td>${s.maxScore}</td>
                <td>${reg.jalur.umum[s.code.toLowerCase()]}</td>
                <td style="font-size:0.84rem;color:var(--ink-secondary);">${escapeHtml(s.subtopics.join(', '))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </details>

    <div class="grid-2" style="margin-top:22px;">
      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h2 style="margin:0;font-size:1.08rem;">Diagnostik Subtopik Terlemah</h2>
          <span class="badge tabular-nums">${state.examHistory.length} Riwayat</span>
        </div>
        ${weakList.length > 0 ? weakList.map((w) => `
          <div style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:4px;">
              <span><strong>${w.type}</strong> &middot; ${escapeHtml(w.subtopic)}</span>
              <span class="tabular-nums">${w.pct}% (${w.earned}/${w.max})</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${w.pct >= 75 ? 'is-emerald' : (w.pct >= 55 ? 'is-amber' : 'is-crimson')}" style="width:${w.pct}%"></div>
            </div>
          </div>
        `).join('') : `
          <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">
            Diagnostik otomatis muncul setelah Anda menyelesaikan minimal 1 kali Simulasi CAT atau Latihan Subtes.
          </p>
        `}
      </div>

      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h2 style="margin:0;font-size:1.08rem;">Rencana Belajar 30 Hari</h2>
          <span class="badge badge-navy tabular-nums">${planDone} / 30 Hari</span>
        </div>
        <div style="max-height:310px;overflow-y:auto;border:1px solid var(--border-subtle);border-radius:8px;">
          ${reg.studyPlan.map((item) => {
            const checked = state.completedPlanDays.includes(item.day);
            return `
              <div class="plan-row">
                <label class="plan-check">
                  <input type="checkbox" data-plan-day="${item.day}" ${checked ? 'checked' : ''} />
                  <div>
                    <div style="font-size:0.86rem;font-weight:600;color:var(--ink-primary);">Hari ${item.day} &middot; ${escapeHtml(item.phase)}</div>
                    <div style="font-size:0.82rem;color:var(--ink-muted);">${escapeHtml(item.task)}</div>
                  </div>
                </label>
                ${item.moduleIds?.length ? `<button class="btn btn-sm" data-open-mod="${item.moduleIds[0]}">Buka</button>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

export function bindDashboardEvents(root, ctx) {
  const { state, onUpdateState, onNavigate, onOpenReview } = ctx;

  const jalurSelect = root.querySelector('#dash-jalur');
  if (jalurSelect) {
    jalurSelect.addEventListener('change', () => {
      state.jalurKey = jalurSelect.value;
      onUpdateState();
    });
  }

  root.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => onNavigate(el.getAttribute('data-nav')));
  });

  root.querySelectorAll('[data-go-tryout-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      ctx.ui.tryoutTab = el.getAttribute('data-go-tryout-tab');
      onNavigate('tryout');
    });
  });

  const resumeBtn = root.querySelector('#dash-resume-cat');
  if (resumeBtn) {
    resumeBtn.addEventListener('click', () => onNavigate('cat-exam'));
  }

  const latestBtn = root.querySelector('#dash-open-latest');
  if (latestBtn && state.examHistory[0]) {
    latestBtn.addEventListener('click', () => onOpenReview(state.examHistory[0].id));
  }

  root.querySelectorAll('[data-plan-day]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const day = Number(cb.getAttribute('data-plan-day'));
      const set = new Set(state.completedPlanDays);
      if (cb.checked) set.add(day);
      else set.delete(day);
      state.completedPlanDays = Array.from(set).sort((a, b) => a - b);
      onUpdateState();
    });
  });

  root.querySelectorAll('[data-open-mod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.setSelectedModuleId(btn.getAttribute('data-open-mod'));
      onNavigate('study');
    });
  });
}
