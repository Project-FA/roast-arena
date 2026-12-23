// Local persistence for arena mode + win/loss/best-combo progression.
// Every storage access is wrapped so private mode or quota errors never break
// the game; invalid payloads fall back to clean defaults.

export const STORAGE_KEYS = {
  mode: 'roastArenaMode',
  record: 'roastArenaRecord'
};

const toCount = (value, max = 100000) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? Math.min(max, n) : 0;
};

export function createEmptyRecord() {
  return { wins: 0, losses: 0, streak: 0, bestStreak: 0, bestCombo: 0 };
}

export function normalizeRecord(input) {
  const source = input && typeof input === 'object' ? input : {};
  return {
    wins: toCount(source.wins),
    losses: toCount(source.losses),
    streak: toCount(source.streak),
    bestStreak: toCount(source.bestStreak),
    bestCombo: toCount(source.bestCombo)
  };
}

export function loadRecord() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.record);
    if (!raw) return createEmptyRecord();
    return normalizeRecord(JSON.parse(raw));
  } catch {
    return createEmptyRecord();
  }
}

export function saveRecord(record) {
  const clean = normalizeRecord(record);
  try {
    localStorage.setItem(STORAGE_KEYS.record, JSON.stringify(clean));
  } catch {
    // Ignore storage failures.
  }
  return clean;
}

export function applyMatchResult(record, { win = false, bestCombo = 0 } = {}) {
  const next = normalizeRecord(record);
  if (win) {
    next.wins += 1;
    next.streak += 1;
    next.bestStreak = Math.max(next.bestStreak, next.streak);
  } else {
    next.losses += 1;
    next.streak = 0;
  }
  next.bestCombo = Math.max(next.bestCombo, toCount(bestCombo));
  return next;
}

export function loadMode(fallback = 'normal') {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.mode);
    return raw ? raw : fallback;
  } catch {
    return fallback;
  }
}

export function saveMode(mode) {
  try {
    localStorage.setItem(STORAGE_KEYS.mode, String(mode));
  } catch {
    // Ignore storage failures.
  }
  return mode;
}
