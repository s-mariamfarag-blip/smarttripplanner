const DATA_KEY = 'smartTrip.data.v1';
const PREFS_KEY = 'smartTrip.prefs.v1';

export async function loadTrip() {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveTrip(snapshot) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY)) ?? {};
  } catch {
    return {};
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    return;
  }
}

export function clearAllStorage() {
  try {
    localStorage.removeItem(DATA_KEY);
    localStorage.removeItem(PREFS_KEY);
  } catch {
    return;
  }
}
