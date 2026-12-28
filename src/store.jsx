import { useEffect, useState, useSyncExternalStore } from 'react';
import { todayStr } from './logic/dates.js';
import { normalizeState, parseBackup } from './logic/state.js';
import { createSeed } from './data/seed.js';

const KEY = 'planty.v1';
const KEY_CORRUPT = 'planty.corrupt';
const KEY_BEFORE_IMPORT = 'planty.beforeImport';
const KEY_LAST_EXPORT = 'planty.lastExport';

const read = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
};

// corrupt: unreadable data was found and set aside; stays true until the user dismisses it.
let snapshot = null; // { data, saveFailed: bool, corrupt: bool }
const listeners = new Set();
const publish = (next) => { snapshot = next; listeners.forEach((l) => l()); };

function init() {
  const text = read(KEY);
  if (text !== null) {
    try {
      return { data: normalizeState(JSON.parse(text)), saveFailed: false, corrupt: read(KEY_CORRUPT) !== null };
    } catch {
      const kept = read(KEY_CORRUPT) !== null || write(KEY_CORRUPT, text);
      const data = createSeed(todayStr());
      // Overwrite the unreadable text only once a copy of it is safe.
      const saved = kept && write(KEY, JSON.stringify(data));
      return { data, saveFailed: !saved, corrupt: true };
    }
  }
  const data = createSeed(todayStr());
  return { data, saveFailed: !write(KEY, JSON.stringify(data)), corrupt: read(KEY_CORRUPT) !== null };
}

const getSnapshot = () => (snapshot ??= init());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

/** What is on disk now; another tab may have written since we last read. Falls back to memory. */
function latest() {
  if (snapshot?.saveFailed) return snapshot.data; // disk is behind memory
  try { return normalizeState(JSON.parse(read(KEY))); } catch { return getSnapshot().data; }
}

/** The only way to change data: update((state) => newState), using the functions in logic/state.js. */
export function update(fn) {
  const data = fn(latest());
  const saveFailed = !write(KEY, JSON.stringify(data));
  publish({ data, saveFailed, corrupt: getSnapshot().corrupt });
}

/** Like update(), but when there is no room to save it changes nothing and returns false. For photos. */
export function tryUpdate(fn) {
  const data = fn(latest());
  if (!write(KEY, JSON.stringify(data))) return false;
  publish({ data, saveFailed: false, corrupt: getSnapshot().corrupt });
  return true;
}

const download = (text, name) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

/** Downloads the unreadable data that was set aside, so it can be repaired by hand. */
export const downloadCorrupt = () => download(read(KEY_CORRUPT) ?? '', `planty-damaged-${todayStr()}.json`);

/** Deletes the set-aside copy and hides the banner. Ask the user first. */
export function dismissCorrupt() {
  try { localStorage.removeItem(KEY_CORRUPT); } catch { /* ignore */ }
  publish({ ...getSnapshot(), corrupt: false });
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try { publish({ ...getSnapshot(), data: normalizeState(JSON.parse(e.newValue)), saveFailed: false }); } catch { /* keep what we have */ }
  });
}

/** { data, saveFailed, corrupt } */
export const useStore = () => useSyncExternalStore(subscribe, getSnapshot);

/** Today's date string; changes by itself at midnight and when the app comes back to the foreground. */
export function useToday() {
  const [today, setToday] = useState(() => todayStr());
  useEffect(() => {
    const tick = () => setToday(todayStr());
    const timer = setInterval(tick, 60000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, []);
  return today;
}

/** Downloads planty-backup-YYYY-MM-DD.json */
export function exportBackup() {
  download(JSON.stringify(latest(), null, 2), `planty-backup-${todayStr()}.json`);
  write(KEY_LAST_EXPORT, todayStr());
}
export const lastExport = () => read(KEY_LAST_EXPORT);

/** Validates without changing anything. Throws an Error with a Hebrew message. */
export const readBackupFile = async (file) => parseBackup(await file.text());

/** Replaces everything with an already validated backup, keeping the current data for undoImport. */
export function applyBackup(data) {
  // Without room for the copy, drop the older one: undo must never bring back the wrong data.
  if (!write(KEY_BEFORE_IMPORT, JSON.stringify(latest()))) {
    try { localStorage.removeItem(KEY_BEFORE_IMPORT); } catch { /* ignore */ }
  }
  update(() => data);
}
export const canUndoImport = () => read(KEY_BEFORE_IMPORT) !== null;
export function undoImport() {
  const text = read(KEY_BEFORE_IMPORT);
  if (!text) return;
  const data = parseBackup(text);
  update(() => data);
  try { localStorage.removeItem(KEY_BEFORE_IMPORT); } catch { /* ignore */ }
}

/** Asks the browser not to evict our data. Best effort. */
export const requestPersistence = () => navigator.storage?.persist?.().catch(() => false);
