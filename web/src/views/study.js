import { ICONS } from '../icons.js';
import { escapeHtml } from '../store.js';

export function renderStudyView(ctx) {
  const { data, state, ui } = ctx;
  const modules = data.studyModules;
  const query = (ui.studyQuery || '').trim().toLowerCase();
  const catFilter = ui.studyCatFilter || 'ALL';
  const filtered = modules.filter((m) => {
    if (catFilter !== 'ALL' && m.category !== catFilter) return false;
    if (!query) return true;
    return (
      m.title.toLowerCase().includes(query) ||
      m.subtitle.toLowerCase().includes(query) ||
      m.category.toLowerCase().includes(query)
    );
  });

  const activeIdx = Math.max(0, modules.findIndex((m) => m.id === ui.selectedModuleId));
  const activeMod = modules[activeIdx] || modules[0];
  const prevMod = activeIdx > 0 ? modules[activeIdx - 1] : null;
  const nextMod = activeIdx < modules.length - 1 ? modules[activeIdx + 1] : null;
  const isDone = state.completedModules.includes(activeMod.id);
  const tab = ui.studyTab || 'materi';
  const cardIdx = Math.min(ui.flashcardIndex || 0, activeMod.flashcards.length - 1);
  const activeCard = activeMod.flashcards[cardIdx];

  const gdriveLib = data.gdriveLibrary || [];
  const groups = ['TWK', 'TIU', 'TKP'];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Materi Lengkap & Silabus SKD 2026</h1>
        <p class="page-subtitle">17 modul terstruktur + ${gdriveLib.length} file materi &amp; soal asli dari arsip Google Drive Anda.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn ${ui.showGdriveLib ? 'btn-emerald' : ''}" id="study-toggle-gdrive">
          ${ICONS.book} Pustaka Google Drive (${gdriveLib.length})
        </button>
        <button class="btn ${ui.showCheatSheet ? 'btn-primary' : ''}" id="study-toggle-cheat">
          ${ICONS.book} Lembar Contekan Cepat
        </button>
      </div>
    </div>

    ${ui.showGdriveLib ? renderGdriveLibrary(gdriveLib, ui) : ''}
    ${ui.showCheatSheet ? renderCheatSheet() : ''}

    <div class="study-layout">
      <aside class="study-sidebar" aria-label="Daftar Modul Materi">
        <div class="pill-group" style="margin-bottom:10px;">
          ${['ALL', 'TWK', 'TIU', 'TKP'].map((c) => `
            <button class="pill-btn ${catFilter === c ? 'is-active' : ''}" data-study-cat="${c}">${c === 'ALL' ? 'Semua' : c}</button>
          `).join('')}
        </div>
        <label class="field-label" for="study-search">Cari Topik / Modul</label>
        <input id="study-search" class="input" type="search" placeholder="Misal: UUD, Silogisme, Radikalisme..." value="${escapeHtml(ui.studyQuery || '')}" />

        ${groups.map((cat) => {
          const items = filtered.filter((m) => m.category === cat);
          if (items.length === 0) return '';
          return `
            <div class="sidebar-group-title">${cat} (${items.length} Modul)</div>
            ${items.map((m) => {
              const done = state.completedModules.includes(m.id);
              const active = m.id === activeMod.id;
              return `
                <button class="sidebar-item ${active ? 'is-active' : ''}" data-mod-id="${m.id}">
                  <span>${escapeHtml(m.title)}</span>
                  ${done ? `<span style="color:var(--accent-emerald);flex-shrink:0;" title="Selesai">${ICONS.check}</span>` : ''}
                </button>
              `;
            }).join('')}
          `;
        }).join('')}
      </aside>

      <section class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
              <span class="badge badge-navy">${activeMod.category}</span>
              <span class="badge tabular-nums">${activeMod.estimatedMinutes} menit baca</span>
            </div>
            <h2 style="margin:0;font-size:1.38rem;">${escapeHtml(activeMod.title)}</h2>
            <p style="margin:4px 0 0;color:var(--ink-muted);font-size:0.92rem;">${escapeHtml(activeMod.subtitle)}</p>
          </div>
          <button class="btn ${isDone ? 'btn-emerald' : ''}" id="study-toggle-done">
            ${ICONS.check} ${isDone ? 'Selesai Dipelajari' : 'Tandai Selesai'}
          </button>
        </div>

        <div class="tabs" role="tablist">
          <button class="tab-btn ${tab === 'materi' ? 'is-active' : ''}" data-study-tab="materi">Materi Lengkap</button>
          <button class="tab-btn ${tab === 'ringkasan' ? 'is-active' : ''}" data-study-tab="ringkasan">Ringkasan &amp; Jebakan FR</button>
          <button class="tab-btn ${tab === 'flashcard' ? 'is-active' : ''}" data-study-tab="flashcard">Flashcard (${activeMod.flashcards.length})</button>
          <button class="tab-btn ${tab === 'drill' ? 'is-active' : ''}" data-study-tab="drill">Latihan Mini (${activeMod.miniDrills.length})</button>
        </div>

        ${tab === 'materi' ? renderMateriTab(activeMod) : ''}
        ${tab === 'ringkasan' ? renderRingkasanTab(activeMod) : ''}
        ${tab === 'flashcard' ? renderFlashcardTab(activeMod, activeCard, cardIdx, ui.flashcardFlipped, state) : ''}
        ${tab === 'drill' ? renderDrillTab(activeMod, ui.drillAnswers || {}) : ''}

        <div class="module-footer-nav">
          <button class="btn btn-sm" id="study-prev-mod" ${!prevMod ? 'disabled' : ''}>
            ${ICONS.chevronLeft} ${prevMod ? escapeHtml(prevMod.title) : 'Modul Pertama'}
          </button>
          <button class="btn btn-sm btn-primary" id="study-done-next">
            ${isDone ? (nextMod ? 'Lanjut Modul Berikutnya' : 'Semua Modul Selesai') : (nextMod ? 'Tandai Selesai &amp; Lanjut' : 'Tandai Selesai')} ${nextMod ? ICONS.chevronRight : ICONS.check}
          </button>
        </div>
      </section>
    </div>
  `;
}

function renderGdriveLibrary(lib, ui) {
  const sub = ui.gdSubtest || 'ALL';
  const kind = ui.gdKind || 'ALL';
  const q = (ui.gdQuery || '').trim().toLowerCase();
  const filtered = lib.filter((it) => {
    if (sub !== 'ALL' && it.subtest !== sub) return false;
    if (kind !== 'ALL' && it.kind !== kind) return false;
    if (q && !it.filename.toLowerCase().includes(q) && !(it.previewText || '').toLowerCase().includes(q)) return false;
    return true;
  });
  const selected = filtered.find((x) => x.fileId === ui.gdSelectedId) || filtered[0] || null;
  const isLocalEnv = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  return `
    <div class="surface-card" style="margin-bottom:22px;border-color:var(--accent-emerald-border);">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
        <div>
          <h2 style="margin:0;font-size:1.15rem;">Pustaka Google Drive Asli (${filtered.length} / ${lib.length} File)</h2>
          <p style="margin:2px 0 0;font-size:0.86rem;color:var(--ink-muted);">Seluruh PDF/DOCX dari 6 folder Google Drive Anda tersimpan luring dan dapat dibaca ringkasannya di sini.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="gd-search" class="input" type="search" style="width:210px;" placeholder="Cari file / isi..." value="${escapeHtml(ui.gdQuery || '')}" />
          <select id="gd-sub-filter" class="select" style="width:auto;">
            <option value="ALL" ${sub === 'ALL' ? 'selected' : ''}>Semua Subtes</option>
            <option value="TWK" ${sub === 'TWK' ? 'selected' : ''}>TWK</option>
            <option value="TIU" ${sub === 'TIU' ? 'selected' : ''}>TIU</option>
            <option value="TKP" ${sub === 'TKP' ? 'selected' : ''}>TKP</option>
          </select>
          <select id="gd-kind-filter" class="select" style="width:auto;">
            <option value="ALL" ${kind === 'ALL' ? 'selected' : ''}>Materi &amp; Soal</option>
            <option value="Materi" ${kind === 'Materi' ? 'selected' : ''}>Khusus Materi</option>
            <option value="Soal" ${kind === 'Soal' ? 'selected' : ''}>Khusus Soal</option>
          </select>
          <button class="btn btn-sm" id="gd-close-btn">Tutup Pustaka</button>
        </div>
      </div>

      <div class="grid-2" style="align-items:start;">
        <div style="max-height:360px;overflow-y:auto;border:1px solid var(--border-subtle);border-radius:8px;padding:6px;display:flex;flex-direction:column;gap:4px;">
          ${filtered.map((it) => `
            <button class="sidebar-item ${selected && selected.fileId === it.fileId ? 'is-active' : ''}" data-gd-id="${it.fileId}">
              <span style="word-break:break-word;">${escapeHtml(it.filename)}</span>
              <span class="badge ${it.isScanned ? 'badge-amber' : 'badge-emerald'}" style="flex-shrink:0;">${it.subtest} &middot; ${it.isScanned ? 'Scan' : 'Teks'}</span>
            </button>
          `).join('') || '<p style="padding:12px;color:var(--ink-muted);margin:0;">Tidak ada file yang cocok dengan filter.</p>'}
        </div>

        <div class="surface-card-tight" style="background:var(--bg-muted);">
          ${selected ? `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
              <div>
                <strong style="font-size:0.98rem;">${escapeHtml(selected.filename)}</strong>
                <div style="font-size:0.8rem;color:var(--ink-muted);" class="tabular-nums">
                  ${escapeHtml(selected.folderLabel)} &middot; ${selected.pages} halaman &middot; ${selected.isScanned ? 'PDF Gambar / Scan' : `${selected.charCount.toLocaleString('id-ID')} karakter teks`}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${isLocalEnv ? `<a class="btn btn-sm" href="${escapeHtml(selected.localRelPath)}" target="_blank" rel="noopener noreferrer">Buka File Lokal</a>` : ''}
                <a class="btn btn-sm btn-primary" href="${escapeHtml(selected.driveUrl)}" target="_blank" rel="noopener noreferrer">Buka Google Drive</a>
              </div>
            </div>
            <pre style="white-space:pre-wrap;font-family:var(--font-sans);font-size:0.85rem;line-height:1.55;max-height:270px;overflow-y:auto;margin:0;padding:10px;background:#fff;border:1px solid var(--border-subtle);border-radius:8px;color:var(--ink-secondary);">${selected.isScanned ? (isLocalEnv ? 'File ini berupa gambar/scan sehingga pratinjau teks tidak tersedia. Klik "Buka File Lokal" atau "Buka Google Drive" untuk membacanya langsung.' : 'File ini berupa gambar/scan sehingga pratinjau teks tidak tersedia. Klik "Buka Google Drive" untuk membacanya langsung.') : escapeHtml(selected.previewText)}</pre>
          ` : '<p style="margin:0;color:var(--ink-muted);">Pilih file di sebelah kiri untuk melihat ringkasan isi dan tautan dokumen.</p>'}
        </div>
      </div>
    </div>
  `;
}

function renderCheatSheet() {
  return `
    <div class="surface-card" style="margin-bottom:20px;background:var(--accent-navy-tint);border-color:var(--accent-navy-border);">
      <h2 style="margin:0 0 12px;font-size:1.1rem;">Lembar Contekan Cepat (TWK &middot; TIU &middot; TKP)</h2>
      <div class="grid-3">
        <div class="surface-card-tight">
          <strong>TWK: Pasal UUD &amp; 7 Bentuk Korupsi</strong>
          <ul style="margin:8px 0 0;padding-left:18px;font-size:0.85rem;color:var(--ink-secondary);">
            <li>Pasal 1(1-3): Kesatuan Republik, Kedaulatan Rakyat, Negara Hukum</li>
            <li>Pasal 6A &amp; 7A-7C: Pilpres &gt;50%+20% prov; Pemakzulan MK 90h &rarr; MPR 30h</li>
            <li>Pasal 8(3): Triumvirat Menlu-Mendagri-Menhan</li>
            <li>Pasal 27(3): Bela Negara; Pasal 30: Sishankamrata; 31(4): Pend. 20%</li>
            <li>7 Korupsi: Rugi Negara, Suap, Gelap, Peras, Curang, Konflik, Gratifikasi</li>
          </ul>
        </div>
        <div class="surface-card-tight">
          <strong>TIU: Rumus Serba Cepat (Drive)</strong>
          <ul style="margin:8px 0 0;padding-left:18px;font-size:0.85rem;color:var(--ink-secondary);">
            <li>Akar Berulang (&times;): &radic;(a&radic;(a...)) = a; (+/-): faktor selisih 1</li>
            <li>Metode Silang Rata-Rata: nA : nB = |xB - xGab| : |xGab - xA|</li>
            <li>Kontraposisi: P &rarr; Q &equiv; ~Q &rarr; ~P; Selisih Kuadrat: (a+b)(a-b)</li>
            <li>Proyek Terhenti: (Sisa Awal / Sisa Baru) &times; Pekerja Awal</li>
            <li>Jangkar Deret Huruf: E=5, J=10, O=15, T=20, Y=25</li>
          </ul>
        </div>
        <div class="surface-card-tight">
          <strong>TKP: UU 25/2009 &amp; SKB Anti-Radikal</strong>
          <ul style="margin:8px 0 0;padding-left:18px;font-size:0.85rem;color:var(--ink-secondary);">
            <li>Pelayanan Publik: 8 Prinsip UU 25/2009 &amp; batas wewenang jabatan</li>
            <li>Jejaring Kerja: Visi-Misi sama, Trust, Saling Menguntungkan</li>
            <li>Sosial Budaya: Difusi, Akulturasi (tetap khas), Asimilasi (lebur baru)</li>
            <li>Profesionalisme: Modifikasi kecil dulu sebelum rombak total</li>
            <li>Anti-Radikalisme: SKB 11 K/L (12 Nov 2019), Tolak &rarr; Cek &rarr; Edukasi &rarr; Lapor</li>
          </ul>
        </div>
      </div>
    </div>
  `;
}

function renderMateriTab(mod) {
  return `
    <div class="study-prose">
      <div class="callout">
        <div style="flex-shrink:0;">${ICONS.book}</div>
        <div>
          <div class="callout-title">Tujuan Kompetensi Resmi KemenPANRB</div>
          <div class="callout-body">${escapeHtml(mod.officialScope)}</div>
        </div>
      </div>
      ${mod.driveSources && mod.driveSources.length > 0 ? `
        <div class="surface-card-tight" style="margin:14px 0;background:var(--bg-muted);">
          <div style="font-size:0.84rem;font-weight:700;color:var(--ink-secondary);margin-bottom:8px;">Sumber PDF Google Drive untuk Modul Ini:</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${mod.driveSources.map((src) => `
              <a class="btn btn-sm" href="${escapeHtml(src.driveUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.filename)}</a>
            `).join('')}
          </div>
        </div>
      ` : ''}
      ${mod.sections.map((sec) => `
        <h2>${escapeHtml(sec.heading)}</h2>
        ${(sec.body || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        ${sec.table ? `
          <div class="data-table-wrap" style="margin:14px 0;border:1px solid var(--border-subtle);border-radius:10px;">
            <table class="data-table">
              <thead><tr>${sec.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
              <tbody>
                ${sec.table.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
        ${sec.callout ? `
          <div class="callout ${sec.callout.type === 'trap' ? 'is-trap' : (sec.callout.type === 'law' ? 'is-law' : '')}">
            <div style="flex-shrink:0;">${sec.callout.type === 'trap' ? ICONS.alert : ICONS.check}</div>
            <div>
              <div class="callout-title">${escapeHtml(sec.callout.title)}</div>
              <div class="callout-body">${escapeHtml(sec.callout.text)}</div>
            </div>
          </div>
        ` : ''}
      `).join('')}
    </div>
  `;
}

function renderRingkasanTab(mod) {
  return `
    <div class="grid-2">
      <div class="surface-card-tight">
        <h3 style="margin:0 0 10px;font-size:1rem;">Poin Kunci Wajib Ingat</h3>
        <ul style="margin:0;padding-left:18px;color:var(--ink-secondary);">
          ${mod.keyTakeaways.map((k) => `<li style="margin-bottom:8px;">${escapeHtml(k)}</li>`).join('')}
        </ul>
      </div>
      <div class="surface-card-tight" style="background:var(--accent-amber-bg);border-color:var(--accent-amber-border);">
        <h3 style="margin:0 0 10px;font-size:1rem;">Jebakan FR BKN yang Sering Muncul</h3>
        <ul style="margin:0;padding-left:18px;color:var(--ink-secondary);">
          ${mod.frTraps.map((t) => `<li style="margin-bottom:8px;">${escapeHtml(t)}</li>`).join('')}
        </ul>
      </div>
    </div>
  `;
}

function renderFlashcardTab(mod, card, idx, flipped, state) {
  const mastered = state.flashcardMastered.includes(card.id);
  return `
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="badge tabular-nums">Kartu ${idx + 1} dari ${mod.flashcards.length}</span>
        ${mastered ? '<span class="badge badge-emerald">Sudah Dikuasai</span>' : '<span class="badge">Perlu Latihan</span>'}
      </div>
      <div class="flashcard-stage" id="fc-stage" role="button" tabindex="0">
        <div class="flashcard-face-label">${flipped ? 'Jawaban / Penjelasan' : 'Pertanyaan (Klik untuk Balik)'}</div>
        <div class="flashcard-text">${escapeHtml(flipped ? card.back : card.front)}</div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap;">
        <div style="display:flex;gap:8px;">
          <button class="btn btn-sm" id="fc-prev" ${idx === 0 ? 'disabled' : ''}>${ICONS.chevronLeft} Sebelumnya</button>
          <button class="btn btn-sm" id="fc-next" ${idx >= mod.flashcards.length - 1 ? 'disabled' : ''}>Berikutnya ${ICONS.chevronRight}</button>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-sm" id="fc-flip">${ICONS.rotate} Balik Kartu</button>
          <button class="btn btn-sm ${mastered ? 'btn-emerald' : 'btn-primary'}" id="fc-master">
            ${ICONS.check} ${mastered ? 'Dikuasai' : 'Tandai Paham'}
          </button>
        </div>
      </div>
      <div class="cat-shortcut-hint">Pintasan: Spasi = Balik Kartu &middot; Panah Kiri/Kanan = Kartu Sebelum/Berikutnya</div>
    </div>
  `;
}

function renderDrillTab(mod, drillAnswers) {
  return `
    <div style="display:flex;flex-direction:column;gap:16px;">
      ${mod.miniDrills.map((d, idx) => {
        const picked = drillAnswers[d.id];
        const answered = Boolean(picked);
        const isCorrect = d.type === 'TKP' ? (answered && d.scores?.[picked] === 5) : (picked === d.answer);
        return `
          <div class="surface-card-tight">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <strong>Latihan ${idx + 1}</strong>
              ${answered ? `<span class="badge ${isCorrect ? 'badge-emerald' : 'badge-amber'}">
                ${d.type === 'TKP' ? `Skor Pilihan Anda: ${d.scores[picked]} / 5` : (isCorrect ? 'Benar (+5)' : `Kurang Tepat (Kunci: ${d.answer})`)}
              </span>` : ''}
            </div>
            <p style="margin:0 0 12px;color:var(--ink-primary);">${escapeHtml(d.stem)}</p>
            <div class="cat-options-list">
              ${['A', 'B', 'C', 'D', 'E'].map((k) => `
                <label class="cat-option-row ${picked === k ? 'is-selected' : ''}">
                  <input type="radio" name="drill-${d.id}" value="${k}" data-drill-id="${d.id}" ${picked === k ? 'checked' : ''} />
                  <span class="cat-option-key">${k}.</span>
                  <span>${escapeHtml(d.options[k])}</span>
                </label>
              `).join('')}
            </div>
            ${answered ? `
              <div class="callout is-law" style="margin-top:12px;">
                <div>
                  <div class="callout-title">Pembahasan</div>
                  <div class="callout-body">${escapeHtml(d.explanation)}</div>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

export function bindStudyEvents(root, ctx) {
  const { data, state, ui, onUpdateState, rerender } = ctx;
  const modules = data.studyModules;
  const activeMod = modules.find((m) => m.id === ui.selectedModuleId) || modules[0];

  const cheatBtn = root.querySelector('#study-toggle-cheat');
  if (cheatBtn) {
    cheatBtn.addEventListener('click', () => {
      ui.showCheatSheet = !ui.showCheatSheet;
      rerender();
    });
  }

  const gdClose = root.querySelector('#gd-close-btn');
  if (gdClose) {
    gdClose.addEventListener('click', () => {
      ui.showGdriveLib = false;
      rerender();
    });
  }

  root.querySelectorAll('[data-study-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.studyCatFilter = btn.getAttribute('data-study-cat');
      rerender();
    });
  });

  const activeIdx = Math.max(0, modules.findIndex((m) => m.id === ui.selectedModuleId));
  const prevMod = activeIdx > 0 ? modules[activeIdx - 1] : null;
  const nextMod = activeIdx < modules.length - 1 ? modules[activeIdx + 1] : null;

  const prevModBtn = root.querySelector('#study-prev-mod');
  if (prevModBtn && prevMod) {
    prevModBtn.addEventListener('click', () => {
      ui.selectedModuleId = prevMod.id;
      ui.flashcardIndex = 0;
      ui.flashcardFlipped = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      rerender();
    });
  }

  const doneNextBtn = root.querySelector('#study-done-next');
  if (doneNextBtn) {
    doneNextBtn.addEventListener('click', () => {
      const set = new Set(state.completedModules);
      set.add(activeMod.id);
      state.completedModules = Array.from(set);
      if (nextMod) {
        ui.selectedModuleId = nextMod.id;
        ui.flashcardIndex = 0;
        ui.flashcardFlipped = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      onUpdateState();
    });
  }

  const gdBtn = root.querySelector('#study-toggle-gdrive');
  if (gdBtn) {
    gdBtn.addEventListener('click', () => {
      ui.showGdriveLib = !ui.showGdriveLib;
      rerender();
    });
  }

  const gdSearch = root.querySelector('#gd-search');
  if (gdSearch) {
    gdSearch.addEventListener('input', () => {
      ui.gdQuery = gdSearch.value;
      rerender();
      const el = document.getElementById('gd-search');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }

  const gdSub = root.querySelector('#gd-sub-filter');
  if (gdSub) {
    gdSub.addEventListener('change', () => {
      ui.gdSubtest = gdSub.value;
      rerender();
    });
  }

  const gdKind = root.querySelector('#gd-kind-filter');
  if (gdKind) {
    gdKind.addEventListener('change', () => {
      ui.gdKind = gdKind.value;
      rerender();
    });
  }

  root.querySelectorAll('[data-gd-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.gdSelectedId = btn.getAttribute('data-gd-id');
      rerender();
    });
  });

  const searchEl = root.querySelector('#study-search');
  if (searchEl) {
    searchEl.addEventListener('input', () => {
      ui.studyQuery = searchEl.value;
      rerender();
      const nextInput = document.getElementById('study-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });
  }

  root.querySelectorAll('[data-mod-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.selectedModuleId = btn.getAttribute('data-mod-id');
      ui.flashcardIndex = 0;
      ui.flashcardFlipped = false;
      rerender();
    });
  });

  const doneBtn = root.querySelector('#study-toggle-done');
  if (doneBtn) {
    doneBtn.addEventListener('click', () => {
      const set = new Set(state.completedModules);
      if (set.has(activeMod.id)) set.delete(activeMod.id);
      else set.add(activeMod.id);
      state.completedModules = Array.from(set);
      onUpdateState();
    });
  }

  root.querySelectorAll('[data-study-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.studyTab = btn.getAttribute('data-study-tab');
      rerender();
    });
  });

  const flipFn = () => {
    ui.flashcardFlipped = !ui.flashcardFlipped;
    rerender();
  };
  const fcStage = root.querySelector('#fc-stage');
  if (fcStage) fcStage.addEventListener('click', flipFn);
  const fcFlip = root.querySelector('#fc-flip');
  if (fcFlip) fcFlip.addEventListener('click', flipFn);

  const fcPrev = root.querySelector('#fc-prev');
  if (fcPrev) {
    fcPrev.addEventListener('click', () => {
      ui.flashcardIndex = Math.max(0, (ui.flashcardIndex || 0) - 1);
      ui.flashcardFlipped = false;
      rerender();
    });
  }

  const fcNext = root.querySelector('#fc-next');
  if (fcNext) {
    fcNext.addEventListener('click', () => {
      ui.flashcardIndex = Math.min(activeMod.flashcards.length - 1, (ui.flashcardIndex || 0) + 1);
      ui.flashcardFlipped = false;
      rerender();
    });
  }

  const fcMaster = root.querySelector('#fc-master');
  if (fcMaster) {
    fcMaster.addEventListener('click', () => {
      const idx = Math.min(ui.flashcardIndex || 0, activeMod.flashcards.length - 1);
      const cid = activeMod.flashcards[idx].id;
      const set = new Set(state.flashcardMastered);
      if (set.has(cid)) set.delete(cid);
      else set.add(cid);
      state.flashcardMastered = Array.from(set);
      onUpdateState();
    });
  }

  root.querySelectorAll('[data-drill-id]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!ui.drillAnswers) ui.drillAnswers = {};
      ui.drillAnswers[radio.getAttribute('data-drill-id')] = radio.value;
      rerender();
    });
  });
}
