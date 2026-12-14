// LocalStorage state manager for progress, 30-day plan, custom packs, active CAT session, and history

const STORAGE_KEY = 'cpns_2026_cat_state_v1';

function defaultState() {
  return {
    participantName: 'Peserta CPNS 2026',
    jalurKey: 'umum',
    completedModules: [],
    completedPlanDays: [],
    flashcardMastered: [],
    customPacks: [],
    activeExam: null,
    examHistory: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private mode fallback
  }
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
