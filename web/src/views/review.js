import { ICONS } from '../icons.js';
import { escapeHtml } from '../store.js';
import { formatCountdown } from '../engine.js';
import { renderFiguralPrompt, renderFiguralTile } from '../figural.js';

export function renderReviewView(ctx) {
  const { state, ui } = ctx;
  const attempt = state.examHistory.find((h) => h.id === ui.reviewAttemptId) || state.examHistory[0];
  if (!attempt) {
    return `
      <div class="surface-card">
        <h1 class="page-title">Belum Ada Hasil Ujian</h1>
        <p class="page-subtitle">Selesaikan satu sesi Simulasi CAT BKN untuk melihat skor langsung dan pembahasan soal.</p>
        <button class="btn btn-primary" data-nav="tryout" style="margin-top:14px;">Buka Tryout CAT BKN</button>
      </div>
    `;
  }

  const res = attempt.result;
  const typeFilter = ui.reviewTypeFilter || 'ALL';
  const statusFilter = ui.reviewStatusFilter || 'ALL';
  const revQuery = (ui.reviewQuery || '').trim().toLowerCase();

  const items = attempt.questions.filter((q) => {
    if (typeFilter !== 'ALL' && q.type !== typeFilter) return false;
    const picked = attempt.savedAnswers[q.id];
    const isPerfect = q.type === 'TKP' ? (picked && q.scores[picked] === 5) : (picked === q.answer);
    if (statusFilter === 'WRONG' && isPerfect) return false;
    if (statusFilter === 'CORRECT' && !isPerfect) return false;
    if (statusFilter === 'EMPTY' && picked) return false;
    if (revQuery) {
      const numMatch = String(q.number) === revQuery;
      const textMatch = q.stem.toLowerCase().includes(revQuery) || (q.subtopic || '').toLowerCase().includes(revQuery);
      if (!numMatch && !textMatch) return false;
    }
    return true;
  });

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Skor Langsung &amp; Pembahasan CAT BKN</h1>
        <p class="page-subtitle">${escapeHtml(attempt.title)} &middot; Peserta: ${escapeHtml(attempt.participantName)} &middot; Waktu Terpakai: ${formatCountdown(attempt.elapsedSeconds)}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" data-nav="tryout">Kembali ke Tryout Hub</button>
        <button class="btn btn-primary" data-nav="study">${ICONS.book} Pelajari Materi Lemah</button>
      </div>
    </div>

    <div class="surface-card" style="margin-bottom:20px;border-color:${res.passed ? 'var(--accent-emerald-border)' : 'var(--accent-crimson-border)'};background:${res.passed ? 'var(--accent-emerald-bg)' : 'var(--accent-crimson-bg)'};">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
        <div>
          <span class="badge ${res.passed ? 'badge-emerald' : 'badge-crimson'}" style="margin-bottom:8px;">
            ${res.passed ? 'MEMENUHI AMBANG BATAS (LULUS)' : 'BELUM MEMENUHI AMBANG BATAS'}
          </span>
          <div class="tabular-nums" style="font-size:2rem;font-weight:800;line-height:1.1;color:var(--ink-primary);">
            ${res.total} <span style="font-size:1rem;font-weight:600;color:var(--ink-muted);">/ ${res.maxScores.total} Poin</span>
          </div>
          <div style="font-size:0.9rem;color:var(--ink-secondary);margin-top:4px;">
            Jalur: ${escapeHtml(res.jalurLabel)} &middot; Dijawab: ${res.answeredCount} &middot; Kosong: ${res.unansweredCount}
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;" class="tabular-nums">
          ${res.passDetails.map((d) => `
            <div class="surface-card-tight" style="min-width:128px;">
              <div style="font-size:0.78rem;color:var(--ink-muted);font-weight:700;">${d.label}</div>
              <div style="font-size:1.3rem;font-weight:700;">${d.score}</div>
              <div style="font-size:0.78rem;color:${d.ok ? 'var(--accent-emerald)' : 'var(--accent-crimson)'};font-weight:600;">
                Ambang: &ge; ${d.target} (${d.ok ? 'Lolos' : 'Kurang'})
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <h2 class="section-heading">Rincian Akurasi per Subtopik</h2>
    <div class="surface-card" style="margin-bottom:22px;">
      <div class="grid-3">
        ${res.bySubtopic.map((s) => {
          const pct = s.maxPoints ? Math.round((s.earnedPoints / s.maxPoints) * 100) : 0;
          return `
            <div class="surface-card-tight">
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:6px;">
                <span><strong>${s.type}</strong> &middot; ${escapeHtml(s.subtopic)}</span>
                <span class="tabular-nums">${pct}%</span>
              </div>
              <div class="progress-track" style="margin-bottom:6px;">
                <div class="progress-fill ${pct >= 75 ? 'is-emerald' : (pct >= 55 ? 'is-amber' : 'is-crimson')}" style="width:${pct}%"></div>
              </div>
              <div class="tabular-nums" style="font-size:0.78rem;color:var(--ink-muted);">
                ${s.earnedPoints} / ${s.maxPoints} poin (${s.correctOrMaxCount}/${s.totalQuestions} maks)
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="surface-card-tight" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
        <h2 style="margin:0;font-size:1.12rem;">Pembahasan Soal (${items.length} Ditampilkan)</h2>
        <input id="rev-search" class="input" type="search" style="width:240px;" placeholder="Cari nomor atau kata kunci..." value="${escapeHtml(ui.reviewQuery || '')}" />
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div class="pill-group" aria-label="Filter Subtes">
          ${['ALL', 'TWK', 'TIU', 'TKP'].map((t) => `
            <button class="pill-btn ${typeFilter === t ? 'is-active' : ''}" data-rev-type="${t}">${t === 'ALL' ? 'Semua Subtes' : t}</button>
          `).join('')}
        </div>
        <div class="pill-group" aria-label="Filter Status Jawaban">
          ${[
            ['ALL', 'Semua Status'],
            ['WRONG', 'Salah / Skor < 5'],
            ['CORRECT', 'Benar / Skor 5'],
            ['EMPTY', 'Kosong']
          ].map(([k, lbl]) => `
            <button class="pill-btn ${statusFilter === k ? 'is-active' : ''}" data-rev-status="${k}">${lbl}</button>
          `).join('')}
        </div>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:14px;">
      ${items.map((q) => {
        const picked = attempt.savedAnswers[q.id];
        const pts = q.type === 'TKP'
          ? (picked && q.scores ? q.scores[picked] : 0)
          : (picked === q.answer ? 5 : 0);
        const badgeCls = pts === 5 ? 'badge-emerald' : (pts >= 3 ? 'badge-amber' : 'badge-crimson');
        return `
          <div class="surface-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <strong>No. ${q.number}</strong>
                <span class="badge badge-navy">${q.type} &middot; ${escapeHtml(q.subtopic)}</span>
              </div>
              <span class="badge ${badgeCls} tabular-nums">
                Jawaban Anda: ${picked || 'Kosong'} &middot; Skor: +${pts}
              </span>
            </div>

            <p style="margin:0 0 12px;color:var(--ink-primary);">${escapeHtml(q.stem)}</p>
            ${q.figureSpec ? renderFiguralPrompt(q.figureSpec) : ''}

            <div class="cat-options-list" style="margin-bottom:12px;">
              ${['A', 'B', 'C', 'D', 'E'].map((k) => {
                const isBest = q.answer === k;
                const isUser = picked === k;
                const figOpt = q.optionFigures?.[k];
                return `
                  <div class="cat-option-row ${isBest ? 'is-selected' : ''}" style="cursor:default;${isBest ? 'border-color:var(--accent-emerald);background:var(--accent-emerald-bg);' : (isUser && !isBest ? 'border-color:var(--accent-crimson);background:var(--accent-crimson-bg);' : '')}">
                    <span class="cat-option-key">${k}.</span>
                    <div class="cat-option-body">
                      ${figOpt ? renderFiguralTile(figOpt, 60) : ''}
                      <span>${escapeHtml(q.options[k])}</span>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;flex-shrink:0;" class="tabular-nums">
                      ${q.type === 'TKP' ? `<span class="badge ${q.scores[k] === 5 ? 'badge-emerald' : ''}">Skor ${q.scores[k]}</span>` : (isBest ? '<span class="badge badge-emerald">Kunci</span>' : '')}
                      ${isUser ? '<span class="badge badge-navy">Pilihan Anda</span>' : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="callout">
              <div>
                <div class="callout-title">Pembahasan</div>
                <div class="callout-body">${escapeHtml(q.explanation)}</div>
                ${q.sourceFile ? `
                  <div style="margin-top:8px;font-size:0.82rem;color:var(--ink-muted);">
                    Sumber Asli: <a href="${escapeHtml(q.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--bg-navy);font-weight:600;">${escapeHtml(q.sourceFile)}</a>
                    ${q.sourceFolder ? `(${escapeHtml(q.sourceFolder)})` : ''}
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
    <div class="back-to-top-wrap">
      <button class="btn btn-sm" id="rev-back-top">Kembali ke Atas</button>
    </div>
  `;
}

export function bindReviewEvents(root, ctx) {
  const { ui, onNavigate, rerender } = ctx;

  root.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => onNavigate(el.getAttribute('data-nav')));
  });

  root.querySelectorAll('[data-rev-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.reviewTypeFilter = btn.getAttribute('data-rev-type');
      rerender();
    });
  });

  root.querySelectorAll('[data-rev-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.reviewStatusFilter = btn.getAttribute('data-rev-status');
      rerender();
    });
  });

  const revSearch = root.querySelector('#rev-search');
  if (revSearch) {
    revSearch.addEventListener('input', () => {
      ui.reviewQuery = revSearch.value;
      rerender();
      const el = document.getElementById('rev-search');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }

  const topBtn = root.querySelector('#rev-back-top');
  if (topBtn) {
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
}
