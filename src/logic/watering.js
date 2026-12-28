import { addDays, diffDays, maxDate, daysText } from './dates.js';

export const SNOOZE_DAYS = 2;

/** Season in effect: manual override, or by month in Israel (April-October = summer). */
export function currentSeason(settings, today) {
  if (settings.seasonMode === 'summer' || settings.seasonMode === 'winter') return settings.seasonMode;
  const month = Number(today.slice(5, 7));
  return month >= 4 && month <= 10 ? 'summer' : 'winter';
}

export function intervalDays(plant, season) {
  const { baseDays, winterFactor } = plant.water;
  return Math.max(1, Math.round(season === 'winter' ? baseDays * winterFactor : baseDays));
}

export function lastWatered(plant) {
  return maxDate(...plant.history.filter((h) => h.type === 'water').map((h) => h.date));
}

/**
 * status: 'unknown' | 'overdue' | 'today' | 'soon' (1-2 days) | 'ok'
 * days: days until due (negative = late), null when unknown.
 */
export function wateringStatus(plant, season, today) {
  const last = lastWatered(plant);
  const interval = intervalDays(plant, season);
  const snoozed = plant.snoozedUntil && plant.snoozedUntil > today ? plant.snoozedUntil : null;
  if (!last && !snoozed) {
    return { status: 'unknown', days: null, due: null, last: null, interval, label: 'לא ידוע מתי הושקה' };
  }
  const due = maxDate(last && addDays(last, interval), plant.snoozedUntil);
  const days = diffDays(today, due);
  let status = 'ok';
  let label = `בעוד ${daysText(days)}`;
  if (days < 0) {
    status = 'overdue';
    label = `באיחור של ${daysText(-days)}`;
  } else if (days === 0) {
    status = 'today';
    label = 'להשקות היום';
  } else if (days === 1) {
    status = 'soon';
    label = 'להשקות מחר';
  } else if (days === 2) {
    status = 'soon';
  }
  return { status, days, due, last, interval, label };
}

/** Most urgent first; unknown sits with the plants that need attention today. */
export function sortByUrgency(plants, season, today) {
  const key = (p) => {
    const s = wateringStatus(p, season, today);
    return s.status === 'unknown' ? 0.5 : s.days;
  };
  return [...plants].sort((a, b) => key(a) - key(b));
}

export const needsAttention = (status) => ['unknown', 'overdue', 'today'].includes(status);

const roundMl = (ml) => (ml < 200 ? Math.max(10, Math.round(ml / 10) * 10) : Math.round(ml / 50) * 50);

/** Hebrew text for a number of cups, in quarter steps. */
export function cupsText(ml, cupMl) {
  const quarters = Math.max(1, Math.round((ml / cupMl) * 4));
  const whole = Math.floor(quarters / 4);
  const frac = ['', 'רבע', 'חצי', 'שלושת רבעי'][quarters % 4];
  if (!whole) return `${frac} כוס תמי4`;
  const base = whole === 1 ? 'כוס תמי4' : `${whole} כוסות תמי4`;
  if (!frac) return base;
  return `${base} ${quarters % 4 === 3 ? 'ושלושת רבעי' : `ו${frac}`}`;
}

/** Practical amount: about 20% of the pot's volume with drainage, 10% without. */
export function waterAmount(plant, cupMl = 200) {
  const { potCm, drainage, method } = plant.water;
  const volume = 0.55 * potCm ** 3;
  const share = method === 'cup' ? 0.05 : drainage ? 0.2 : 0.1;
  const ml = roundMl(volume * share);
  const cups = cupsText(ml, cupMl);
  const warnings = [];
  if (!drainage) {
    warnings.push('אין חורי ניקוז: לא לחרוג מהכמות, ולוודא שלא נשארים מים בתחתית. עדיף להעביר לעציץ עם ניקוז.');
  }
  if (!drainage && method !== 'cup' && ml > 400) warnings.push('כמות גדולה לעציץ סגור: לחלק ל-2-3 מנות ולבדוק לחות ביניהן.');
  if (method === 'cup') {
    return {
      ml, cups, warnings,
      headline: `למלא את הגביע + ${ml} מ״ל לאדמה`,
      how: 'למלא את הגביע המרכזי במים עד כ-2-3 ס״מ, ולהרטיב קלות את האדמה. פעם בחודש לרוקן את הגביע ולמלא במים נקיים.',
    };
  }
  if (method === 'bottom') {
    if (!drainage) {
      warnings.push('השקיה מלמטה דורשת חורי ניקוז. כאן צריך להשקות מלמעלה.');
      return { ml, cups, warnings, headline: `כ-${ml} מ״ל`, how: 'להשקות לאט מלמעלה, סביב כל שטח האדמה.' };
    }
    return {
      ml, cups, warnings,
      headline: `קערה עם 3-4 ס״מ מים, 20-30 דקות`,
      how: `הצמח יספוג בערך ${ml} מ״ל. כשפני האדמה לחים, להוציא ולתת לעודפים להתנקז.`,
    };
  }
  return {
    ml, cups, warnings,
    headline: `כ-${ml} מ״ל`,
    how: drainage
      ? 'להשקות לאט סביב האדמה עד שיוצאים מים מחורי הניקוז, ולרוקן את הצלוחית אחרי 15 דקות.'
      : 'להשקות לאט ובמנות קטנות, סביב כל שטח האדמה.',
  };
}
