import { addDays, diffDays, isDate } from './dates.js';
import { currentSeason, intervalDays, lastWatered, wateringStatus } from './watering.js';
import { nextRound } from './treatment.js';

export function tripError(from, to, today) {
  if (!isDate(from) || !isDate(to)) return 'צריך לבחור תאריך יציאה ותאריך חזרה';
  if (to <= from) return 'תאריך החזרה צריך להיות אחרי תאריך היציאה';
  if (to < today) return 'הנסיעה הזאת כבר הסתיימה';
  return null;
}

/**
 * Sorts every plant into: safe (can wait), before (water on departure day), sitter (needs watering mid-trip).
 * A plant can be in both before and sitter. One that was watered recently is never watered again on departure day:
 * its scheduled day goes to the sitter instead. Plants with an interval of 5+ days may wait one extra day.
 * Assumes waterings that fall before departure happen on time. A trip already under way is planned from today.
 */
export function planTrip(plants, settings, from, to, today) {
  const season = currentSeason(settings, today);
  const start = from < today ? today : from;
  const result = { days: diffDays(from, to), before: [], safe: [], sitter: [], treatments: [] };

  for (const plant of plants) {
    const every = (d) => intervalDays(plant, currentSeason(settings, d)); // the season can change along the way
    const st = wateringStatus(plant, season, today);
    const unknown = st.status === 'unknown';

    let due = unknown ? start : st.due < today ? today : st.due;
    while (due < start) due = addDays(due, every(due));

    const interval = every(start);
    const latest = interval >= 5 ? addDays(to, -1) : to;
    const item = { plant, interval, unknown, due, visits: [], last: lastWatered(plant) };
    if (!unknown && due >= latest) {
      item.waterOnReturn = due <= to;
      result.safe.push(item);
    } else {
      // Watering ahead of schedule: the soil may still be moist on departure day.
      const ahead = unknown ? 0 : diffDays(start, due);
      const waterNow = ahead <= Math.ceil(interval / 2);
      item.checkSoil = unknown || (waterNow && ahead > 1);
      let d = waterNow ? addDays(start, interval) : due;
      for (; d < latest; d = addDays(d, every(d))) item.visits.push(d);
      if (waterNow) result.before.push(item);
      if (item.visits.length) result.sitter.push(item);
    }

    const round = nextRound(plant.treatment);
    if (round) {
      const dates = [];
      let d = round.due < today ? today : round.due;
      for (let i = round.index; i < plant.treatment.totalRounds && d <= to; i += 1) {
        if (d >= start) dates.push(d);
        d = addDays(d, plant.treatment.intervalDays);
      }
      if (dates.length) result.treatments.push({ plant, dates });
    }
  }
  return result;
}
