import { ICONS } from '../icons.js';
import { escapeHtml } from '../store.js';
import { validateImportedPack } from '../engine.js';

export function renderTryoutHubView(ctx) {
  const { data, state, ui } = ctx;
  const reg = data.regulation;
  const packs = data.tryoutPacks || [
    { id: 'paket-1', code: 'Paket 1', title: 'Simulasi Penuh SKD CPNS 2026 — Paket 1', subtitle: 'Standar Resmi BKN', difficulty: 'Standar BKN', questions: data.tryoutQuestions }
  ];
  const gdrivePacks = data.gdrivePacks || [];
  const setup = ui.examSetup || {
    participantName: state.participantName || 'Peserta CPNS 2026',
    jalurKey: state.jalurKey || 'umum',
    durationMode: 'standard',
    strictBknSave: true
  };
  const jalurLabel = reg.jalur[setup.jalurKey]?.label || 'Kebutuhan Umum';
  const subtestPackId = ui.subtestPackId || packs[0].id;
  const activeTab = ui.tryoutTab || (gdrivePacks.length > 0 ? 'gdrive' : 'curated');

  const getPackStats = (packId) => {
    const matches = state.examHistory.filter((h) => (h.packId || 'paket-1') === packId);
    if (matches.length === 0) return null;
    const best = matches.reduce((b, cur) => (cur.result.total > b.result.total ? cur : b), matches[0]);
    return { count: matches.length, best };
  };

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Simulasi CAT BKN &amp; Bank Soal</h1>
        <p class="page-subtitle">Pilih paket soal asli Google Drive, 5 paket standar SKD 2026, atau latihan fokus per subtes.</p>
      </div>
    </div>

    ${state.activeExam ? `
      <div class="banner-alert">
        <div>
          <strong>Ujian Belum Selesai: ${escapeHtml(state.activeExam.title)}</strong>
          <div style="font-size:0.88rem;color:var(--ink-secondary);">
            Peserta: ${escapeHtml(state.activeExam.participantName)} &middot; Tersimpan ${Object.keys(state.activeExam.savedAnswers || {}).length}/${state.activeExam.questions.length} soal.
          </div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-sm" id="hub-discard-active">Batalkan Sesi</button>
          <button class="btn btn-primary btn-sm" id="hub-resume-active">Lanjutkan CAT BKN</button>
        </div>
      </div>
    ` : ''}

    <details class="surface-card details-card" style="margin-bottom:20px;">
      <summary>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span>Pengaturan Ujian:</span>
          <span class="badge badge-navy">${escapeHtml(setup.participantName)}</span>
          <span class="badge">${escapeHtml(jalurLabel)}</span>
          <span class="badge tabular-nums">${setup.durationMode === 'disabilitas' ? '130 Menit' : '100 Menit'}</span>
          <span class="badge">${setup.strictBknSave ? 'Simpan Ketat BKN' : 'Simpan Fleksibel'}</span>
        </div>
        <span class="btn btn-sm" style="pointer-events:none;">Ubah Pengaturan</span>
      </summary>
      <div class="grid-4" style="margin-top:16px;">
        <div>
          <label class="field-label" for="setup-name">Nama Peserta</label>
          <input id="setup-name" class="input" type="text" value="${escapeHtml(setup.participantName)}" />
        </div>
        <div>
          <label class="field-label" for="setup-jalur">Jalur Formasi</label>
          <select id="setup-jalur" class="select">
            ${Object.values(reg.jalur).map((j) => `<option value="${j.key}" ${j.key === setup.jalurKey ? 'selected' : ''}>${escapeHtml(j.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="field-label" for="setup-duration">Mode Durasi Resmi</label>
          <select id="setup-duration" class="select">
            <option value="standard" ${setup.durationMode === 'standard' ? 'selected' : ''}>Standar (100 Menit Penuh)</option>
            <option value="disabilitas" ${setup.durationMode === 'disabilitas' ? 'selected' : ''}>Disabilitas Netra (130 Menit)</option>
          </select>
        </div>
        <div>
          <label class="field-label" for="setup-strict">Disiplin Simpan CAT BKN</label>
          <select id="setup-strict" class="select">
            <option value="true" ${setup.strictBknSave ? 'selected' : ''}>Ketat: Wajib Klik Simpan &amp; Lanjutkan</option>
            <option value="false" ${!setup.strictBknSave ? 'selected' : ''}>Fleksibel: Peringatan Nonaktif</option>
          </select>
        </div>
      </div>
    </details>

    <div class="tabs" role="tablist">
      <button class="tab-btn ${activeTab === 'gdrive' ? 'is-active' : ''}" data-tryout-tab="gdrive">Soal Asli Drive (${gdrivePacks.length})</button>
      <button class="tab-btn ${activeTab === 'curated' ? 'is-active' : ''}" data-tryout-tab="curated">Paket Standar (${packs.length})</button>
      <button class="tab-btn ${activeTab === 'subtest' ? 'is-active' : ''}" data-tryout-tab="subtest">Latihan Subtes &amp; Import</button>
      <button class="tab-btn ${activeTab === 'history' ? 'is-active' : ''}" data-tryout-tab="history">Riwayat Nilai (${state.examHistory.length})</button>
    </div>

    ${activeTab === 'gdrive' ? renderPackList(gdrivePacks, getPackStats, setup, reg, true) : ''}
    ${activeTab === 'curated' ? renderPackList(packs, getPackStats, setup, reg, false) : ''}
    ${activeTab === 'subtest' ? renderSubtestAndImport(packs, subtestPackId, state, ui) : ''}
    ${activeTab === 'history' ? renderHistoryTab(state) : ''}
  `;
}

function renderPackList(packList, getPackStats, setup, reg, isGdrive) {
  if (packList.length === 0) {
    return `<div class="surface-card"><p style="margin:0;color:var(--ink-muted);">Belum ada paket pada kategori ini.</p></div>`;
  }
  return `
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${packList.map((pack, i) => {
        const stats = getPackStats(pack.id);
        const baseMins = Math.max(10, Math.round((pack.questions.length / 110) * reg.regulation.durationMinutes));
        const mins = setup.durationMode === 'disabilitas' ? Math.round(baseMins * 1.3) : baseMins;
        const maxPts = pack.questions.length * 5;
        return `
          <div class="surface-card" style="${isGdrive ? 'border-color:var(--accent-emerald-border);' : (i === 0 ? 'border-color:var(--bg-navy);' : '')}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
              <div style="flex:1;min-width:260px;">
                <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
                  <span class="badge ${isGdrive ? 'badge-emerald' : 'badge-navy'}">${escapeHtml(pack.code)}</span>
                  <span class="badge">${escapeHtml(pack.difficulty)}</span>
                  <span class="badge tabular-nums">${pack.questions.length} Soal &middot; ${mins} Menit</span>
                  ${stats ? `
                    <span class="badge ${stats.best.result.passed ? 'badge-emerald' : 'badge-crimson'} tabular-nums">
                      Terbaik: ${stats.best.result.total}/${maxPts} (${stats.best.result.passed ? 'LULUS' : 'BELUM LULUS'})
                    </span>
                  ` : `<span class="badge">${isGdrive ? 'Sumber Asli Drive' : 'Belum Dikerjakan'}</span>`}
                </div>
                <h3 style="margin:0;font-size:1.12rem;">${escapeHtml(pack.title)}</h3>
                <p style="margin:4px 0 0;color:var(--ink-secondary);font-size:0.88rem;">${escapeHtml(pack.subtitle)}</p>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                ${stats ? `<button class="btn btn-sm" data-open-review="${stats.best.id}">Pembahasan</button>` : ''}
                <button class="btn ${isGdrive ? 'btn-emerald' : (stats ? '' : 'btn-primary')}" data-launch-pack="${pack.id}">
                  ${ICONS.exam} ${stats ? `Ulangi ${escapeHtml(pack.code)}` : `Mulai ${escapeHtml(pack.code)}`}
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderSubtestAndImport(packs, subtestPackId, state, ui) {
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
      <h2 style="margin:0;font-size:1.12rem;">Latihan Fokus per Subtes</h2>
      <div style="display:flex;align-items:center;gap:8px;">
        <label class="field-label" for="subtest-pack-select" style="margin:0;">Sumber Paket:</label>
        <select id="subtest-pack-select" class="select" style="width:auto;">
          ${packs.map((p) => `<option value="${p.id}" ${p.id === subtestPackId ? 'selected' : ''}>${escapeHtml(p.code)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="grid-3" style="margin-bottom:24px;">
      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Latihan TWK</strong>
          <span class="badge tabular-nums">30 Soal &middot; 27 Menit</span>
        </div>
        <p style="margin:0 0 14px;font-size:0.88rem;color:var(--ink-muted);">
          Nasionalisme, Integritas, Bela Negara, Pilar Negara, &amp; Bahasa Indonesia (EYD V).
        </p>
        <button class="btn btn-sm btn-primary" data-launch-subtest="TWK">Mulai Subtes TWK</button>
      </div>
      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Latihan TIU</strong>
          <span class="badge tabular-nums">35 Soal &middot; 35 Menit</span>
        </div>
        <p style="margin:0 0 14px;font-size:0.88rem;color:var(--ink-muted);">
          Analogi, Silogisme, Analitis, Berhitung, Deret, Kuantitatif, Soal Cerita, &amp; Figural.
        </p>
        <button class="btn btn-sm btn-primary" data-launch-subtest="TIU">Mulai Subtes TIU</button>
      </div>
      <div class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Latihan TKP</strong>
          <span class="badge tabular-nums">45 Soal &middot; 38 Menit</span>
        </div>
        <p style="margin:0 0 14px;font-size:0.88rem;color:var(--ink-muted);">
          Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, &amp; Anti-Radikalisme.
        </p>
        <button class="btn btn-sm btn-primary" data-launch-subtest="TKP">Mulai Subtes TKP</button>
      </div>
    </div>

    <div class="surface-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
        <div style="max-width:60ch;">
          <h3 style="margin:0 0 4px;font-size:1.05rem;">Import Paket Soal Tambahan (JSON)</h3>
          <p style="margin:0;font-size:0.88rem;color:var(--ink-secondary);">
            Unggah file <code>.json</code> sesuai templat untuk langsung dikerjakan di simulator CAT BKN.
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm" id="btn-download-template">${ICONS.download} Unduh Templat JSON</button>
          <label class="btn btn-sm btn-primary" style="cursor:pointer;">
            ${ICONS.upload} Pilih File JSON
            <input id="import-json-input" type="file" accept=".json,application/json" style="display:none;" />
          </label>
        </div>
      </div>
      ${ui.importError ? `<div class="banner-error">${escapeHtml(ui.importError)}</div>` : ''}
      ${state.customPacks.length > 0 ? `
        <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px;">
          ${state.customPacks.map((p) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--border-subtle);border-radius:8px;">
              <div>
                <strong>${escapeHtml(p.title)}</strong>
                <span class="badge tabular-nums" style="margin-left:8px;">${p.questions.length} Soal</span>
              </div>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-sm btn-primary" data-launch-custom="${p.id}">Kerjakan</button>
                <button class="btn btn-sm" data-delete-custom="${p.id}">Hapus</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderHistoryTab(state) {
  return `
    <div class="surface-card">
      ${state.examHistory.length > 0 ? `
        <div class="data-table-wrap">
          <table class="data-table tabular-nums">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Paket Ujian</th>
                <th>Jalur</th>
                <th>TWK</th>
                <th>TIU</th>
                <th>TKP</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${state.examHistory.map((h) => `
                <tr>
                  <td>${escapeHtml(new Date(h.finishedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}</td>
                  <td><strong>${escapeHtml(h.title)}</strong></td>
                  <td>${escapeHtml(h.result.jalurLabel)}</td>
                  <td>${h.result.twk}</td>
                  <td>${h.result.tiu}</td>
                  <td>${h.result.tkp}</td>
                  <td><strong>${h.result.total}</strong> / ${h.result.maxScores.total}</td>
                  <td><span class="badge ${h.result.passed ? 'badge-emerald' : 'badge-crimson'}">${h.result.passed ? 'LULUS' : 'BELUM LULUS'}</span></td>
                  <td><button class="btn btn-sm" data-open-review="${h.id}">Pembahasan</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">Belum ada riwayat ujian yang tersimpan di peramban ini. Mulai dari tab Soal Asli Drive atau Paket Standar.</p>
      `}
    </div>
  `;
}

export function bindTryoutHubEvents(root, ctx) {
  const { data, state, ui, onUpdateState, onStartExam, onNavigate, onOpenReview, rerender } = ctx;
  const packs = data.tryoutPacks || [
    { id: 'paket-1', code: 'Paket 1', title: 'Simulasi Penuh SKD CPNS 2026 — Paket 1', questions: data.tryoutQuestions }
  ];
  const allKnownPacks = [...(data.gdrivePacks || []), ...packs];

  if (!ui.examSetup) {
    ui.examSetup = {
      participantName: state.participantName || 'Peserta CPNS 2026',
      jalurKey: state.jalurKey || 'umum',
      durationMode: 'standard',
      strictBknSave: true
    };
  }

  root.querySelectorAll('[data-tryout-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.tryoutTab = btn.getAttribute('data-tryout-tab');
      rerender();
    });
  });

  const syncSetup = () => {
    const nameEl = root.querySelector('#setup-name');
    const jalurEl = root.querySelector('#setup-jalur');
    const durEl = root.querySelector('#setup-duration');
    const strictEl = root.querySelector('#setup-strict');
    if (nameEl) {
      ui.examSetup.participantName = nameEl.value.trim() || 'Peserta CPNS 2026';
      state.participantName = ui.examSetup.participantName;
    }
    if (jalurEl) {
      ui.examSetup.jalurKey = jalurEl.value;
      state.jalurKey = jalurEl.value;
    }
    if (durEl) ui.examSetup.durationMode = durEl.value;
    if (strictEl) ui.examSetup.strictBknSave = strictEl.value === 'true';
    onUpdateState(false);
  };

  ['#setup-name', '#setup-jalur', '#setup-duration', '#setup-strict'].forEach((sel) => {
    const el = root.querySelector(sel);
    if (el) el.addEventListener('change', syncSetup);
  });

  const subPackSel = root.querySelector('#subtest-pack-select');
  if (subPackSel) {
    subPackSel.addEventListener('change', () => {
      ui.subtestPackId = subPackSel.value;
    });
  }

  const resumeBtn = root.querySelector('#hub-resume-active');
  if (resumeBtn) resumeBtn.addEventListener('click', () => onNavigate('cat-exam'));

  const discardBtn = root.querySelector('#hub-discard-active');
  if (discardBtn) {
    discardBtn.addEventListener('click', () => {
      state.activeExam = null;
      onUpdateState();
    });
  }

  root.querySelectorAll('[data-launch-pack]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncSetup();
      const pid = btn.getAttribute('data-launch-pack');
      const pack = allKnownPacks.find((p) => p.id === pid) || packs[0];
      const baseMins = Math.max(10, Math.round((pack.questions.length / 110) * data.regulation.regulation.durationMinutes));
      const mins = ui.examSetup.durationMode === 'disabilitas'
        ? Math.round(baseMins * 1.3)
        : baseMins;
      onStartExam({
        packId: pack.id,
        title: pack.title,
        questions: pack.questions,
        durationMinutes: mins,
        setup: { ...ui.examSetup }
      });
    });
  });

  root.querySelectorAll('[data-launch-subtest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncSetup();
      const code = btn.getAttribute('data-launch-subtest');
      const sub = data.regulation.subtests[code];
      const pid = ui.subtestPackId || packs[0].id;
      const pack = packs.find((p) => p.id === pid) || packs[0];
      const qs = pack.questions.filter((q) => q.type === code);
      const mins = ui.examSetup.durationMode === 'disabilitas'
        ? Math.round(sub.recommendedMinutes * 1.3)
        : sub.recommendedMinutes;
      onStartExam({
        packId: pack.id,
        title: `Latihan Subtes ${code} — ${pack.code} (${qs.length} Soal)`,
        questions: qs,
        durationMinutes: mins,
        setup: { ...ui.examSetup }
      });
    });
  });

  const dlBtn = root.querySelector('#btn-download-template');
  if (dlBtn) {
    dlBtn.addEventListener('click', () => {
      const sample = {
        title: 'Contoh Paket Tambahan SKD',
        questions: [
          {
            id: 'EX-TWK-1',
            type: 'TWK',
            subtopic: 'Pilar Negara',
            stem: 'Pasal berapakah dalam UUD 1945 yang menegaskan Indonesia adalah negara hukum?',
            options: { A: 'Pasal 1 Ayat (1)', B: 'Pasal 1 Ayat (2)', C: 'Pasal 1 Ayat (3)', D: 'Pasal 2 Ayat (1)', E: 'Pasal 3 Ayat (1)' },
            answer: 'C',
            explanation: 'Pasal 1 Ayat (3) UUD 1945 menyatakan Negara Indonesia adalah negara hukum.'
          }
        ]
      };
      const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'templat_soal_cpns_2026.json';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  const fileInput = root.querySelector('#import-json-input');
  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const res = validateImportedPack(parsed);
        if (!res.ok) {
          ui.importError = res.error;
          rerender();
          return;
        }
        ui.importError = null;
        state.customPacks.unshift(res.pack);
        onUpdateState();
      } catch (err) {
        ui.importError = `Gagal membaca JSON: ${err.message}`;
        rerender();
      }
    });
  }

  root.querySelectorAll('[data-launch-custom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncSetup();
      const pid = btn.getAttribute('data-launch-custom');
      const pack = state.customPacks.find((p) => p.id === pid);
      if (!pack) return;
      const mins = Math.max(5, Math.round((pack.questions.length / 110) * 100));
      onStartExam({
        packId: pack.id,
        title: pack.title,
        questions: pack.questions,
        durationMinutes: mins,
        setup: { ...ui.examSetup }
      });
    });
  });

  root.querySelectorAll('[data-delete-custom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-delete-custom');
      state.customPacks = state.customPacks.filter((p) => p.id !== pid);
      onUpdateState();
    });
  });

  root.querySelectorAll('[data-open-review]').forEach((btn) => {
    btn.addEventListener('click', () => onOpenReview(btn.getAttribute('data-open-review')));
  });
}
