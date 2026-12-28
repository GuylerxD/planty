import { PETS } from '../data/labels.js';

const LIGHT_PENALTY = [0, 35, 65, 90, 100];

/**
 * Scores one plant (or catalog candidate) in one spot.
 * verdict: 'great' | 'ok' | 'poor' | 'danger' (light may suit, but a pet can reach a toxic plant).
 * plants: the current collection, used to keep healthy plants away from sick ones.
 */
export function scoreSpot(plant, spot, plants = []) {
  const { min, max } = plant.light;
  const reasons = [];
  let gap = 0;
  let penalty = 0;
  if (spot.light < min) {
    gap = min - spot.light;
    penalty = LIGHT_PENALTY[gap];
    reasons.push({ ok: false, text: gap === 1 ? 'קצת חשוך מדי' : 'חשוך מדי' });
  } else if (spot.light > max) {
    gap = spot.light - max;
    penalty = LIGHT_PENALTY[gap] + (spot.light >= 4 && max <= 3 ? 20 : 0); // direct sun burns: worse than mild shade
    reasons.push({ ok: false, text: spot.light >= 4 ? 'שמש ישירה חזקה מדי, סכנת כוויות' : 'מואר מדי' });
  } else {
    reasons.push({ ok: true, text: 'האור מתאים' });
  }

  const humGap = Math.abs(plant.humidity - spot.humidity);
  if (humGap === 0) reasons.push({ ok: true, text: 'הלחות מתאימה' });
  else reasons.push({ ok: false, text: spot.humidity < plant.humidity ? 'יבש מהרצוי' : 'לח מהרצוי' });

  const reach = Object.keys(PETS).filter((k) => spot[k]);
  const petRisk = plant.lethal === true || (plant.toxic && reach.length > 0);
  if (plant.lethal) {
    reasons.unshift({ ok: false, danger: true, text: 'קטלני לחיות מחמד: לא להכניס הביתה בכלל' });
  } else if (petRisk) {
    reasons.unshift({ ok: false, danger: true, text: `רעיל, ובהישג של ${reach.map((k) => PETS[k]).join(' ו')}` });
  } else if (plant.toxic) {
    reasons.push({ ok: true, text: 'רעיל, אבל מחוץ להישג החיות' });
  }

  const isSick = (x) => x.isolated || Boolean(x.treatment);
  const neighbours = plants.filter((x) => x.id !== plant.id && x.spotId === spot.id);
  const sick = neighbours.filter(isSick);
  if (sick.length) {
    penalty += 40;
    reasons.push({ ok: false, text: `יש כאן צמח בבידוד או בטיפול: ${sick.map((x) => x.name).join(', ')}` });
  } else if (neighbours.length && isSick(plant)) {
    penalty += 40;
    reasons.push({ ok: false, text: 'הצמח בבידוד או בטיפול, ויש כאן צמחים אחרים' });
  }

  const score = Math.max(0, 100 - penalty - humGap * 10);
  const fit = score >= 80 ? 'great' : score >= 50 ? 'ok' : 'poor';
  return { spot, score, fit, petRisk, verdict: petRisk ? 'danger' : fit, reasons };
}

/** Best first. Spots where a pet can reach a toxic plant always come after pet-safe ones. */
export function rankSpots(plant, spots, plants = []) {
  return spots
    .map((s) => scoreSpot(plant, s, plants))
    .sort((a, b) => Number(a.petRisk) - Number(b.petRisk) || b.score - a.score);
}
