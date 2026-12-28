// Pure state transitions, plus normalization of anything that comes from storage or an imported file.
import { addDays, formatDate, isDate, maxDate } from './dates.js';
import { SNOOZE_DAYS } from './watering.js';
import { createTreatment, nextRound } from './treatment.js';
import { PESTS } from '../data/labels.js';

export const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const mapPlant = (state, id, fn) => ({ ...state, plants: state.plants.map((p) => (p.id === id ? fn(p) : p)) });
const log = (plant, date, type, text, id = newId()) => ({
  ...plant,
  history: [{ id, date, type, text }, ...plant.history].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
});

/** entryId is chosen by the caller so the UI can offer undo. */
export function waterPlant(state, id, date, entryId = newId()) {
  return mapPlant(state, id, (p) => {
    if (p.history.some((h) => h.type === 'water' && h.date === date)) return { ...p, snoozedUntil: null };
    return { ...log(p, date, 'water', 'הושקה', entryId), snoozedUntil: null };
  });
}

/**
 * Saves a watering while its date is still being picked: each call replaces the entry made by the previous one.
 * A null date takes the entry back and restores the snooze that was set before picking started.
 */
export function setPickedWatering(state, id, date, entryId, snoozedBefore) {
  const cleared = mapPlant(removeHistory(state, id, entryId), id, (p) => ({ ...p, snoozedUntil: snoozedBefore }));
  return date ? waterPlant(cleared, id, date, entryId) : cleared;
}

/** Can this picked date be saved? 'ok' | 'future' | 'incomplete' (empty, or a year still being typed). */
export function checkPickedDate(value, today) {
  if (!isDate(value) || value < '2000-01-01') return 'incomplete';
  return value > today ? 'future' : 'ok';
}

export const snoozePlant =(state, id, today) =>
  mapPlant(state, id, (p) => ({ ...p, snoozedUntil: addDays(today, SNOOZE_DAYS) }));

export const addNote = (state, id, date, text) => mapPlant(state, id, (p) => log(p, date, 'note', text));

export const removeHistory = (state, id, entryId) =>
  mapPlant(state, id, (p) => ({ ...p, history: p.history.filter((h) => h.id !== entryId) }));

/** Undo: puts back the plant object captured before an action, but keeps a photo that was changed since. */
export const restorePlant = (state, plant) => mapPlant(state, plant.id, (p) => ({ ...plant, photo: p.photo }));

/** patch holds only edited fields; never history or treatment, which another tab may have changed. */
export const updatePlant = (state, id, patch) => mapPlant(state, id, (p) => cleanPlant({ ...p, ...patch }));
/** photo: a small data URL from shrinkPhoto(), or null to go back to the emoji. */
export const setPhoto = (state, id, photo) => updatePlant(state, id, { photo });
export const addPlant = (state, plant) => ({ ...state, plants: [...state.plants, cleanPlant(plant)] });
export const removePlant = (state, id) => ({ ...state, plants: state.plants.filter((p) => p.id !== id) });

export function startTreatment(state, id, pests, today) {
  const names = pests.map((x) => PESTS[x]).join(', ');
  return mapPlant(state, id, (p) => ({
    ...log(p, today, 'treatment', `התחיל טיפול: ${names}`),
    isolated: true,
    treatment: createTreatment(newId(), pests, today),
  }));
}

export function toggleStep(state, id, roundIndex, stepId) {
  return mapPlant(state, id, (p) => {
    if (!p.treatment) return p;
    const rounds = p.treatment.rounds.map((r, i) =>
      i === roundIndex ? { ...r, checks: { ...r.checks, [stepId]: !r.checks[stepId] } } : r);
    return { ...p, treatment: { ...p.treatment, rounds } };
  });
}

const roundText = (n, total) => `סבב ${n} מתוך ${total} הושלם`;

/**
 * Can this date be set for round `index` (0-based)? 'ok' | 'incomplete' | 'future' | 'beforePrevious' | 'afterNext'.
 * The last round is not set this way: finishing it ends the treatment (completeRound).
 */
export function checkRoundDate(treatment, index, value, today) {
  const picked = checkPickedDate(value, today);
  if (picked !== 'ok') return picked;
  const before = treatment.rounds.slice(0, index).findLast((r) => r.completedOn)?.completedOn;
  const after = treatment.rounds[index + 1]?.completedOn;
  if (before && value < before) return 'beforePrevious';
  if (after && value > after) return 'afterNext';
  return 'ok';
}

/**
 * Sets or corrects the day a round was done, and its history entry. Earlier rounds without a date are filled in
 * at the treatment's interval, so they can be corrected afterwards. A null date unmarks the last completed round.
 * Validate with checkRoundDate first.
 */
export function setRoundDate(state, id, index, date) {
  return mapPlant(state, id, (p) => {
    const t = p.treatment;
    if (!t || index < 0 || index >= t.totalRounds - 1) return p;
    if (!date && (!t.rounds[index].completedOn || t.rounds[index + 1].completedOn)) return p;
    const dates = t.rounds.map((r) => r.completedOn);
    dates[index] = date;
    if (date) {
      const floor = dates.slice(0, index).findLast(Boolean);
      for (let i = index - 1; i >= 0 && !dates[i]; i--) dates[i] = maxDate(addDays(dates[i + 1], -t.intervalDays), floor);
    }
    let next = p;
    t.rounds.forEach((r, i) => {
      if (r.completedOn === dates[i]) return;
      const entryId = `${t.id}-round-${i + 1}`;
      const text = roundText(i + 1, t.totalRounds);
      const history = next.history.filter((h) =>
        h.id !== entryId && !(h.type === 'treatment' && h.text === text && h.date === r.completedOn));
      next = { ...next, history };
      if (dates[i]) next = log(next, dates[i], 'treatment', text, entryId);
    });
    const rounds = t.rounds.map((r, i) => ({ ...r, completedOn: dates[i] }));
    return { ...next, treatment: { ...t, startDate: dates[0] ?? t.startDate, rounds } };
  });
}

/** Completes the current round. After the last one the treatment is cleared; isolation stays until the user lifts it. */
export function completeRound(state, id, date) {
  return mapPlant(state, id, (p) => {
    const next = nextRound(p.treatment);
    if (!next) return p;
    const n = next.index + 1;
    const total = p.treatment.totalRounds;
    const last = n === total;
    const logged = log(p, date, 'treatment', last ? `${roundText(n, total)}, הטיפול הסתיים` : roundText(n, total));
    if (last) return { ...logged, treatment: null };
    const rounds = p.treatment.rounds.map((r, i) => (i === next.index ? { ...r, completedOn: date } : r));
    return { ...logged, treatment: { ...p.treatment, rounds } };
  });
}

export const stopTreatment = (state, id, date) =>
  mapPlant(state, id, (p) => (p.treatment ? { ...log(p, date, 'treatment', 'הטיפול הופסק'), treatment: null } : p));

export const updateSettings = (state, patch) => ({ ...state, settings: { ...state.settings, ...patch } });
export const setTrip = (state, trip) => ({ ...state, trip });
export const saveSpot = (state, spot) => {
  const clean = cleanSpot(spot);
  const exists = state.spots.some((s) => s.id === clean.id);
  return { ...state, spots: exists ? state.spots.map((s) => (s.id === clean.id ? clean : s)) : [...state.spots, clean] };
};
export const removeSpot = (state, id) => ({
  ...state,
  spots: state.spots.filter((s) => s.id !== id),
  plants: state.plants.map((p) => (p.spotId === id ? { ...p, spotId: null } : p)),
});

// ---- normalization ----

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const str = (v, fallback = '', max = 2000) => (typeof v === 'string' ? v.slice(0, max) : fallback);
const num = (v, min, max, fallback) => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const int = (...a) => Math.round(num(...a));
const date = (v) => (isDate(v) ? v : null);
const id = (v) => (typeof v === 'string' && v ? v : newId());

/** Photos live inside localStorage (about 5 MB for everything), so they must stay tiny. */
export const MAX_PHOTO_CHARS = 60000;
const photo = (v) =>
  (typeof v === 'string' && v.length <= MAX_PHOTO_CHARS && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : null);

function cleanTreatment(raw) {
  const t = obj(raw);
  const pests = Array.isArray(t.pests) ? t.pests.filter((x) => Object.hasOwn(PESTS, x)) : [];
  if (!pests.length || !isDate(t.startDate) || !Array.isArray(t.rounds)) return null;
  const totalRounds = int(t.totalRounds, 1, 12, 4);
  const rounds = Array.from({ length: totalRounds }, (_, i) => {
    const r = obj(t.rounds[i]);
    const checks = Object.fromEntries(Object.entries(obj(r.checks)).filter(([, v]) => v === true));
    return { completedOn: date(r.completedOn), checks };
  });
  // Completed rounds must be a prefix, or "next round" would have no previous date to count from.
  const open = rounds.findIndex((r) => !r.completedOn);
  if (open < 0) return null;
  rounds.forEach((r, i) => { if (i > open) r.completedOn = null; });
  return {
    id: id(t.id), pests, startDate: t.startDate,
    totalRounds, intervalDays: int(t.intervalDays, 1, 60, 5), rounds,
  };
}

export function cleanPlant(raw) {
  const p = obj(raw);
  const w = obj(p.water);
  const l = obj(p.light);
  const min = int(l.min, 1, 5, 2);
  return {
    id: id(p.id),
    name: str(p.name, '', 80).trim() || 'צמח ללא שם',
    latin: str(p.latin, '', 80),
    nickname: str(p.nickname, '', 80),
    emoji: str(p.emoji, '', 16) || '🪴',
    photo: photo(p.photo),
    spotId: typeof p.spotId === 'string' ? p.spotId : null,
    // Unknown toxicity is treated as toxic: the safe default for the pets.
    toxic: p.toxic !== false,
    lethal: p.lethal === true,
    isolated: p.isolated === true,
    edible: p.edible === true,
    careNote: str(p.careNote),
    water: {
      baseDays: int(w.baseDays, 1, 90, 7),
      winterFactor: num(w.winterFactor, 0.5, 4, 1.5),
      potCm: num(w.potCm, 4, 80, 15),
      drainage: w.drainage !== false,
      method: ['top', 'bottom', 'cup'].includes(w.method) ? w.method : 'top',
    },
    light: { min, max: Math.max(min, int(l.max, 1, 5, 3)) },
    humidity: int(p.humidity, 1, 3, 2),
    snoozedUntil: date(p.snoozedUntil),
    history: (Array.isArray(p.history) ? p.history : [])
      .map(obj)
      .filter((h) => isDate(h.date) && ['water', 'treatment', 'note'].includes(h.type))
      .map((h) => ({ id: id(h.id), date: h.date, type: h.type, text: str(h.text) })),
    treatment: p.treatment ? cleanTreatment(p.treatment) : null,
  };
}

export function cleanSpot(raw) {
  const s = obj(raw);
  return {
    id: id(s.id),
    name: str(s.name, '', 80).trim() || 'מקום ללא שם',
    light: int(s.light, 1, 5, 2),
    humidity: int(s.humidity, 1, 3, 2),
    dog: s.dog !== false,
    cat: s.cat !== false,
    note: str(s.note, '', 200),
  };
}

const uniqueIds = (items) => {
  const seen = new Set();
  return items.map((x) => {
    const out = seen.has(x.id) ? { ...x, id: newId() } : x;
    seen.add(out.id);
    return out;
  });
};

/** Returns a safe state, or throws an Error with a Hebrew message when this isn't Planty data. */
export function normalizeState(raw) {
  const s = obj(raw);
  if (!Array.isArray(s.plants) || !Array.isArray(s.spots)) throw new Error('הקובץ הזה הוא לא גיבוי של Planty');
  if (typeof s.version !== 'number') throw new Error('חסר מספר גרסה בקובץ הגיבוי');
  if (s.version > 1) throw new Error('הגיבוי נוצר בגרסה חדשה יותר של האפליקציה');
  const settings = obj(s.settings);
  const spots = uniqueIds(s.spots.map(cleanSpot));
  const spotIds = new Set(spots.map((x) => x.id));
  const plants = uniqueIds(s.plants.map(cleanPlant)).map((p) => (spotIds.has(p.spotId) ? p : { ...p, spotId: null }));
  const trip = obj(s.trip);
  return {
    version: 1,
    settings: {
      seasonMode: ['auto', 'summer', 'winter'].includes(settings.seasonMode) ? settings.seasonMode : 'auto',
      cupMl: int(settings.cupMl, 50, 1000, 200),
    },
    spots,
    plants,
    trip: isDate(trip.from) && isDate(trip.to) && trip.from < trip.to ? { from: trip.from, to: trip.to } : null,
  };
}

export function parseBackup(text) {
  let raw;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('הקובץ פגום או שאינו קובץ JSON');
  }
  return normalizeState(raw);
}

export const backupSummary = (state) => {
  const dates = state.plants.flatMap((p) => p.history.map((h) => h.date)).sort();
  return {
    plants: state.plants.length, spots: state.spots.length, photos: state.plants.filter((p) => p.photo).length,
    lastEntry: dates.length ? formatDate(dates.at(-1)) : null,
  };
};
