import { ICONS } from '../icons.js';
import { escapeHtml } from '../store.js';
import { formatCountdown } from '../engine.js';
import { renderFiguralPrompt, renderFiguralTile } from '../figural.js';

export function renderCatExamView(ctx) {
  const { state, ui } = ctx;
  const exam = state.activeExam;
  if (!exam) {
    return `<div class="main-container"><div class="surface-card"><p>Tidak ada sesi ujian aktif.</p><button class="btn btn-primary" id="cat-back-hub">Kembali ke Tryout Hub</button></div></div>`;
  }

  const questions = exam.questions;
  const idx = Math.min(Math.max(0, exam.currentIndex || 0), questions.length - 1);
  const q = questions[idx];
  const savedChoice = exam.savedAnswers[q.id] || null;
  const draftChoice = ui.catDraftChoice !== undefined ? ui.catDraftChoice : savedChoice;
  const isFlagged = Boolean(exam.flagged[q.id]);
  const hasUnsavedDraft = Boolean(draftChoice && draftChoice !== savedChoice);

  const savedCount = Object.keys(exam.savedAnswers).length;
  const unansweredCount = questions.length - savedCount;
  const remainingSec = Math.max(0, Math.floor((exam.endTimeMs - Date.now()) / 1000));
  const timerClass = remainingSec <= 300 ? 'is-critical' : (remainingSec <= 900 ? 'is-warn' : '');

  const navFilter = ui.catNavFilter || 'all';
  const fontSize = ui.catFontSize || 16;

  const firstTwk = questions.findIndex((item) => item.type === 'TWK');
  const firstTiu = questions.findIndex((item) => item.type === 'TIU');
  const firstTkp = questions.findIndex((item) => item.type === 'TKP');
  const hasAllSubtests = firstTwk >= 0 && firstTiu >= 0 && firstTkp >= 0;

  return `
    <div class="cat-shell" style="--cat-font-size:${fontSize}px;">
      <header class="cat-header">
        <div class="cat-brand">
          <div class="cat-brand-title">CAT BKN &mdash; ${escapeHtml(exam.title)}</div>
          <div class="cat-participant">Peserta: ${escapeHtml(exam.participantName)} &middot; Jalur: ${escapeHtml(exam.jalurLabel)}</div>
        </div>
        <div class="cat-telemetry tabular-nums">
          <div class="cat-stat-pill">Subtes: <strong>${q.type}</strong></div>
          <div class="cat-stat-pill">Jumlah Soal: <strong>${questions.length}</strong></div>
          <div class="cat-stat-pill">Dijawab: <strong>${savedCount}</strong></div>
          <div class="cat-stat-pill">Belum: <strong>${unansweredCount}</strong></div>
          <div class="cat-timer ${timerClass}" id="cat-timer-display">${formatCountdown(remainingSec)}</div>
          <button class="btn btn-sm" id="cat-pause-exit" style="background:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.28);color:#fff;">Keluar Sementara</button>
          <button class="btn btn-crimson btn-sm" id="cat-open-finish">Selesai Ujian</button>
        </div>
      </header>

      <div class="cat-workspace">
        <main class="cat-question-pane">
          <div class="cat-q-topbar">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:1.05rem;">Soal No. ${idx + 1}</strong>
              <span class="badge badge-navy">${q.type}</span>
              ${savedChoice ? '<span class="badge badge-emerald">Sudah Disimpan</span>' : '<span class="badge badge-crimson">Belum Disimpan</span>'}
              ${isFlagged ? '<span class="badge badge-amber">Ditandai Ragu</span>' : ''}
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button class="btn btn-sm" data-font-delta="-1" title="Perkecil Teks">A-</button>
              <button class="btn btn-sm" data-font-delta="1" title="Perbesar Teks">A+</button>
              <button class="btn btn-sm cat-mobile-drawer-btn" id="cat-toggle-grid">Daftar Nomor</button>
            </div>
          </div>

          <div class="cat-q-stem">${escapeHtml(q.stem)}</div>

          ${q.figureSpec ? renderFiguralPrompt(q.figureSpec) : ''}

          <div class="cat-options-list" role="radiogroup" aria-label="Pilihan Jawaban">
            ${['A', 'B', 'C', 'D', 'E'].map((k) => {
              const checked = draftChoice === k;
              const figOpt = q.optionFigures?.[k];
              return `
                <label class="cat-option-row ${checked ? 'is-selected' : ''}">
                  <input type="radio" name="cat-opt" value="${k}" ${checked ? 'checked' : ''} />
                  <span class="cat-option-key">${k}.</span>
                  <div class="cat-option-body">
                    ${figOpt ? renderFiguralTile(figOpt, 68) : ''}
                    <span>${escapeHtml(q.options[k])}</span>
                  </div>
                </label>
              `;
            }).join('')}
          </div>

          ${hasUnsavedDraft ? `
            <div class="cat-draft-note">
              Pilihan "${draftChoice}" belum disimpan ke sistem. Klik "Simpan dan Lanjutkan" untuk merekam jawaban Anda.
            </div>
          ` : ''}

          ${ui.catNavWarning ? `
            <div class="banner-error">${escapeHtml(ui.catNavWarning)}</div>
          ` : ''}

          <div class="cat-actions-bar">
            <div class="cat-actions-left">
              <button class="btn" id="cat-prev-q">
                ${ICONS.chevronLeft} Sebelumnya
              </button>
              <button class="btn btn-emerald" id="cat-save-next">
                ${ICONS.check} Simpan dan Lanjutkan
              </button>
              <button class="btn" id="cat-skip-next">
                Lewatkan Soal Ini ${ICONS.chevronRight}
              </button>
            </div>
            <button class="btn ${isFlagged ? 'btn-primary' : ''}" id="cat-toggle-flag">
              ${ICONS.flag} ${isFlagged ? 'Hapus Tanda Ragu' : 'Tandai Ragu-Ragu'}
            </button>
          </div>
          <div class="cat-shortcut-hint">Pintasan: A–E atau 1–5 = Pilih Jawaban &middot; Enter = Simpan &amp; Lanjutkan &middot; Panah Kiri/Kanan = Pindah Soal</div>
        </main>

        <aside class="cat-nav-panel ${ui.catMobileGridOpen ? '' : 'is-collapsed'}" aria-label="Navigasi Nomor Soal">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.92rem;">Navigasi Nomor Soal</strong>
            <span class="tabular-nums" style="font-size:0.8rem;color:var(--ink-muted);">${savedCount}/${questions.length}</span>
          </div>

          <div class="cat-legend">
            <span class="cat-legend-item"><i class="cat-dot green"></i> Dijawab</span>
            <span class="cat-legend-item"><i class="cat-dot red"></i> Belum</span>
            <span class="cat-legend-item"><i class="cat-dot yellow"></i> Ragu</span>
          </div>

          ${hasAllSubtests ? `
            <div class="cat-subtest-jumps">
              <button class="btn btn-sm ${q.type === 'TWK' ? 'btn-primary' : ''}" data-jump-idx="${firstTwk}">TWK (${firstTwk + 1})</button>
              <button class="btn btn-sm ${q.type === 'TIU' ? 'btn-primary' : ''}" data-jump-idx="${firstTiu}">TIU (${firstTiu + 1})</button>
              <button class="btn btn-sm ${q.type === 'TKP' ? 'btn-primary' : ''}" data-jump-idx="${firstTkp}">TKP (${firstTkp + 1})</button>
            </div>
          ` : ''}

          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <button class="btn btn-sm ${navFilter === 'all' ? 'btn-primary' : ''}" data-nav-filter="all">Semua</button>
            <button class="btn btn-sm ${navFilter === 'unanswered' ? 'btn-primary' : ''}" data-nav-filter="unanswered">Belum</button>
            <button class="btn btn-sm ${navFilter === 'flagged' ? 'btn-primary' : ''}" data-nav-filter="flagged">Ragu</button>
          </div>

          <div class="cat-grid">
            ${questions.map((item, i) => {
              const saved = Boolean(exam.savedAnswers[item.id]);
              const flagged = Boolean(exam.flagged[item.id]);
              if (navFilter === 'unanswered' && saved) return '';
              if (navFilter === 'flagged' && !flagged) return '';
              const cls = flagged ? 'is-flagged' : (saved ? 'is-saved' : '');
              const cur = i === idx ? 'is-current' : '';
              return `<button class="cat-num-btn ${cls} ${cur}" data-jump-idx="${i}" title="Soal ${i + 1}">${i + 1}</button>`;
            }).join('')}
          </div>
        </aside>
      </div>

      ${ui.catFinishModal ? `
        <div class="cat-modal-backdrop" role="dialog" aria-modal="true">
          <div class="cat-modal">
            <h2 style="margin:0 0 8px;font-size:1.18rem;">Konfirmasi Selesai Ujian</h2>
            <p style="margin:0 0 12px;color:var(--ink-secondary);font-size:0.92rem;">
              Apakah Anda yakin ingin mengakhiri simulasi CAT BKN sekarang?
            </p>
            <div class="surface-card-tight tabular-nums" style="margin-bottom:16px;background:var(--bg-muted);">
              <div>Dijawab &amp; Tersimpan: <strong>${savedCount}</strong> soal</div>
              <div>Belum Dijawab: <strong>${unansweredCount}</strong> soal</div>
              <div>Ditandai Ragu-Ragu: <strong>${Object.keys(exam.flagged).filter((k) => exam.flagged[k]).length}</strong> soal</div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button class="btn" id="cat-cancel-finish">Tidak, Kembali Mengerjakan</button>
              <button class="btn btn-crimson" id="cat-confirm-finish">Ya, Selesai &amp; Lihat Skor</button>
            </div>
          </div>
        </div>
      ` : ''}
      ${ui.catToast ? `<div class="toast-banner" role="status">${escapeHtml(ui.catToast)}</div>` : ''}
    </div>
  `;
}

export function bindCatExamEvents(root, ctx) {
  const { state, ui, onUpdateState, onFinishExam, onNavigate, rerender } = ctx;
  const exam = state.activeExam;

  const backHub = root.querySelector('#cat-back-hub');
  if (backHub) {
    backHub.addEventListener('click', () => onNavigate('tryout'));
    return;
  }
  if (!exam) return;

  const questions = exam.questions;
  const idx = Math.min(Math.max(0, exam.currentIndex || 0), questions.length - 1);
  const q = questions[idx];

  const moveTo = (nextIdx) => {
    const savedChoice = exam.savedAnswers[q.id] || null;
    const draftChoice = ui.catDraftChoice !== undefined ? ui.catDraftChoice : savedChoice;
    if (exam.strictBknSave && draftChoice && draftChoice !== savedChoice && ui.catPendingJumpIdx !== nextIdx) {
      ui.catPendingJumpIdx = nextIdx;
      ui.catNavWarning = `Pilihan "${draftChoice}" belum disimpan! Klik "Simpan dan Lanjutkan", atau klik nomor tujuan sekali lagi untuk membuang pilihan sementara.`;
      rerender();
      return;
    }
    ui.catPendingJumpIdx = undefined;
    ui.catNavWarning = null;
    ui.catDraftChoice = undefined;
    exam.currentIndex = (nextIdx + questions.length) % questions.length;
    onUpdateState(true);
  };

  root.querySelectorAll('input[name="cat-opt"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      ui.catDraftChoice = radio.value;
      ui.catNavWarning = null;
      ui.catPendingJumpIdx = undefined;
      rerender();
    });
  });

  const pauseBtn = root.querySelector('#cat-pause-exit');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => onNavigate('tryout'));
  }

  const prevBtn = root.querySelector('#cat-prev-q');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => moveTo(idx - 1));
  }

  const saveNextBtn = root.querySelector('#cat-save-next');
  if (saveNextBtn) {
    saveNextBtn.addEventListener('click', () => {
      const savedChoice = exam.savedAnswers[q.id] || null;
      const draftChoice = ui.catDraftChoice !== undefined ? ui.catDraftChoice : savedChoice;
      if (!draftChoice) {
        ui.catNavWarning = 'Pilih salah satu opsi A–E terlebih dahulu sebelum menekan Simpan dan Lanjutkan.';
        rerender();
        return;
      }
      exam.savedAnswers[q.id] = draftChoice;
      ui.catDraftChoice = undefined;
      ui.catNavWarning = null;
      ui.catPendingJumpIdx = undefined;
      ui.catToast = `Jawaban Soal No. ${idx + 1} (${draftChoice}) tersimpan.`;
      setTimeout(() => {
        if (ui.catToast) {
          ui.catToast = null;
          const toastEl = document.querySelector('.toast-banner');
          if (toastEl) toastEl.remove();
        }
      }, 1800);
      exam.currentIndex = (idx + 1) % questions.length;
      onUpdateState(true);
    });
  }

  const skipBtn = root.querySelector('#cat-skip-next');
  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      ui.catDraftChoice = undefined;
      ui.catNavWarning = null;
      ui.catPendingJumpIdx = undefined;
      exam.currentIndex = (idx + 1) % questions.length;
      onUpdateState(true);
    });
  }

  const flagBtn = root.querySelector('#cat-toggle-flag');
  if (flagBtn) {
    flagBtn.addEventListener('click', () => {
      exam.flagged[q.id] = !exam.flagged[q.id];
      onUpdateState(true);
    });
  }

  root.querySelectorAll('[data-jump-idx]').forEach((btn) => {
    btn.addEventListener('click', () => moveTo(Number(btn.getAttribute('data-jump-idx'))));
  });

  root.querySelectorAll('[data-nav-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.catNavFilter = btn.getAttribute('data-nav-filter');
      rerender();
    });
  });

  root.querySelectorAll('[data-font-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = Number(btn.getAttribute('data-font-delta'));
      ui.catFontSize = Math.min(21, Math.max(13, (ui.catFontSize || 16) + d));
      rerender();
    });
  });

  const gridToggle = root.querySelector('#cat-toggle-grid');
  if (gridToggle) {
    gridToggle.addEventListener('click', () => {
      ui.catMobileGridOpen = !ui.catMobileGridOpen;
      rerender();
    });
  }

  const openFinish = root.querySelector('#cat-open-finish');
  if (openFinish) {
    openFinish.addEventListener('click', () => {
      ui.catFinishModal = true;
      rerender();
    });
  }

  const cancelFinish = root.querySelector('#cat-cancel-finish');
  if (cancelFinish) {
    cancelFinish.addEventListener('click', () => {
      ui.catFinishModal = false;
      rerender();
    });
  }

  const confirmFinish = root.querySelector('#cat-confirm-finish');
  if (confirmFinish) {
    confirmFinish.addEventListener('click', () => {
      ui.catFinishModal = false;
      ui.catDraftChoice = undefined;
      onFinishExam();
    });
  }
}
