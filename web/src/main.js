import { ICONS } from './icons.js';
import { loadState, saveState } from './store.js';
import { formatCountdown, scoreExam } from './engine.js';
import { renderDashboardView, bindDashboardEvents } from './views/dashboard.js';
import { renderStudyView, bindStudyEvents } from './views/study.js';
import { renderTryoutHubView, bindTryoutHubEvents } from './views/tryout-hub.js';
import { renderCatExamView, bindCatExamEvents } from './views/cat-exam.js';
import { renderReviewView, bindReviewEvents } from './views/review.js';

const data = window.__CPNS_DATA__;
const state = loadState();
const ui = {
  route: state.activeExam ? 'cat-exam' : 'dashboard',
  selectedModuleId: data.studyModules[0]?.id || 'twk-01',
  studyTab: 'materi',
  flashcardIndex: 0,
  flashcardFlipped: false,
  drillAnswers: {},
  catFontSize: 16
};

let catTimerInterval = null;

function onUpdateState(shouldRerender = true) {
  saveState(state);
  if (shouldRerender) renderApp();
}

function onNavigate(route) {
  ui.route = route;
  window.scrollTo({ top: 0, behavior: 'instant' });
  renderApp();
}

function onOpenReview(attemptId) {
  ui.reviewAttemptId = attemptId;
  onNavigate('review');
}

function onStartExam({ packId, title, questions, durationMinutes, setup }) {
  const now = Date.now();
  const jalur = data.regulation.jalur[setup.jalurKey] || data.regulation.jalur.umum;
  state.activeExam = {
    id: `exam-${now}`,
    packId: packId || 'paket-1',
    title,
    participantName: setup.participantName,
    jalurKey: jalur.key,
    jalurLabel: jalur.label,
    strictBknSave: Boolean(setup.strictBknSave),
    startedAt: now,
    endTimeMs: now + durationMinutes * 60 * 1000,
    currentIndex: 0,
    savedAnswers: {},
    flagged: {},
    questions
  };
  ui.catDraftChoice = undefined;
  ui.catNavWarning = null;
  ui.catFinishModal = false;
  saveState(state);
  onNavigate('cat-exam');
}

function onFinishExam() {
  const exam = state.activeExam;
  if (!exam) return;
  const finishedAt = Date.now();
  const elapsedSeconds = Math.max(1, Math.round((finishedAt - exam.startedAt) / 1000));
  const result = scoreExam(exam.questions, exam.savedAnswers, exam.jalurKey, data.regulation);

  const attempt = {
    id: exam.id,
    packId: exam.packId || 'paket-1',
    title: exam.title,
    participantName: exam.participantName,
    jalurKey: exam.jalurKey,
    startedAt: exam.startedAt,
    finishedAt,
    elapsedSeconds,
    savedAnswers: exam.savedAnswers,
    questions: exam.questions,
    result
  };

  state.examHistory.unshift(attempt);
  state.activeExam = null;
  saveState(state);
  onOpenReview(attempt.id);
}

function syncCatTimerLoop() {
  if (catTimerInterval) {
    clearInterval(catTimerInterval);
    catTimerInterval = null;
  }
  if (ui.route !== 'cat-exam' || !state.activeExam) return;

  catTimerInterval = setInterval(() => {
    if (!state.activeExam || ui.route !== 'cat-exam') {
      clearInterval(catTimerInterval);
      catTimerInterval = null;
      return;
    }
    const rem = Math.max(0, Math.floor((state.activeExam.endTimeMs - Date.now()) / 1000));
    const el = document.getElementById('cat-timer-display');
    if (el) {
      el.textContent = formatCountdown(rem);
      el.classList.toggle('is-warn', rem > 300 && rem <= 900);
      el.classList.toggle('is-critical', rem <= 300);
    }
    if (rem <= 0) {
      clearInterval(catTimerInterval);
      catTimerInterval = null;
      onFinishExam();
    }
  }, 1000);
}

function renderTopbar() {
  return `
    <header class="topbar">
      <div class="topbar-inner">
        <a href="#dashboard" class="brand" id="brand-home">
          <span class="brand-mark">${ICONS.shield}</span>
          <span>SKD CPNS 2026</span>
        </a>
        <nav class="nav-links" aria-label="Menu Utama">
          <button class="nav-btn ${ui.route === 'dashboard' ? 'is-active' : ''}" data-top-nav="dashboard">
            ${ICONS.dashboard} Beranda
          </button>
          <button class="nav-btn ${ui.route === 'study' ? 'is-active' : ''}" data-top-nav="study">
            ${ICONS.book} Materi Lengkap
          </button>
          <button class="nav-btn ${ui.route === 'tryout' ? 'is-active' : ''}" data-top-nav="tryout">
            ${ICONS.exam} Tryout CAT BKN
          </button>
          ${state.examHistory.length > 0 ? `
            <button class="nav-btn ${ui.route === 'review' ? 'is-active' : ''}" data-top-nav="review">
              ${ICONS.check} Pembahasan
            </button>
          ` : ''}
        </nav>
      </div>
    </header>
  `;
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  const ctx = {
    data,
    state,
    ui,
    onUpdateState,
    onNavigate,
    onOpenReview,
    onStartExam,
    onFinishExam,
    setSelectedModuleId: (id) => { ui.selectedModuleId = id; },
    rerender: renderApp
  };

  if (ui.route === 'cat-exam') {
    root.innerHTML = renderCatExamView(ctx);
    bindCatExamEvents(root, ctx);
    syncCatTimerLoop();
    return;
  }

  let bodyHtml = '';
  if (ui.route === 'study') bodyHtml = renderStudyView(ctx);
  else if (ui.route === 'tryout') bodyHtml = renderTryoutHubView(ctx);
  else if (ui.route === 'review') bodyHtml = renderReviewView(ctx);
  else bodyHtml = renderDashboardView(ctx);

  root.innerHTML = `${renderTopbar()}<main class="main-container">${bodyHtml}</main>`;

  const brand = root.querySelector('#brand-home');
  if (brand) {
    brand.addEventListener('click', (e) => {
      e.preventDefault();
      onNavigate('dashboard');
    });
  }
  root.querySelectorAll('[data-top-nav]').forEach((btn) => {
    btn.addEventListener('click', () => onNavigate(btn.getAttribute('data-top-nav')));
  });

  if (ui.route === 'study') bindStudyEvents(root, ctx);
  else if (ui.route === 'tryout') bindTryoutHubEvents(root, ctx);
  else if (ui.route === 'review') bindReviewEvents(root, ctx);
  else bindDashboardEvents(root, ctx);

  syncCatTimerLoop();
}

// Single global keyboard shortcut handler (avoids duplicate listeners on re-render)
document.addEventListener('keydown', (e) => {
  const tag = (e.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (ui.route === 'cat-exam' && state.activeExam && !ui.catFinishModal) {
    const keyUpper = e.key.toUpperCase();
    const numMap = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E' };
    const chosen = ['A', 'B', 'C', 'D', 'E'].includes(keyUpper) ? keyUpper : numMap[e.key];
    if (chosen) {
      e.preventDefault();
      ui.catDraftChoice = chosen;
      ui.catNavWarning = null;
      ui.catPendingJumpIdx = undefined;
      renderApp();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('cat-save-next')?.click();
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      document.getElementById('cat-prev-q')?.click();
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      document.getElementById('cat-skip-next')?.click();
      return;
    }
  }

  if (ui.route === 'study' && ui.studyTab === 'flashcard') {
    if (e.key === ' ') {
      e.preventDefault();
      document.getElementById('fc-flip')?.click();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      document.getElementById('fc-prev')?.click();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      document.getElementById('fc-next')?.click();
    }
  }
});

renderApp();
