import { addDays, diffDays } from './dates.js';

const PEST_STEPS = [
  { id: 'isolate', title: 'בידוד', text: 'הצמח רחוק מצמחים אחרים, ובמקום שמוצ׳י וצ׳ארלי לא מגיעים אליו.' },
  { id: 'alcohol', title: 'ניקוי נקודתי באלכוהול 70%', text: 'מקלון אוזניים עם אלכוהול על כל כנימה או ריכוז אקריות. לבדוק קודם על עלה אחד. לאוורר.' },
  { id: 'wipe', title: 'ניגוב או שטיפת עלים', text: 'משני הצדדים, בעיקר בצד התחתון ובחיבורי העלים. לכסות את האדמה בשקית.' },
  { id: 'spray', title: 'ריסוס סבון או נים', text: 'כפית סבון כלים עדין ללא ריח בליטר מים פושרים. בערב, לא בשמש. אם משתמשים בנים: להרחיק את החיות עד לשטיפה ולייבוש מלא.' },
  { id: 'rinse', title: 'שטיפה אחרי שעתיים', text: 'לשטוף היטב במים נקיים ולתת לעלים להתייבש לפני שהחיות חוזרות לחדר.' },
  { id: 'trap', title: 'בדיקת מלכודת צהובה', text: 'לבדוק מה נתפס, ולהחליף אם היא מלאה. לשים מחוץ להישג החיות (הדבק נתפס בפרווה).' },
  { id: 'soil', title: 'בדיקת לחות אדמה', text: 'אצבע 2-3 ס״מ לתוך האדמה. להשקות רק אם יבש.' },
];

const GNAT_STEPS = [
  { id: 'isolate', title: 'בידוד', text: 'להרחיק מצמחים אחרים כדי שהזבובונים לא יטילו בעציצים נוספים.' },
  { id: 'dry', title: 'ייבוש השכבה העליונה', text: '2-3 הס״מ העליונים של האדמה יבשים לפני שממשיכים.' },
  { id: 'peroxide', title: 'השקיה במי חמצן 1:4', text: 'חלק אחד מי חמצן 3% על 4 חלקים מים, במקום השקיה רגילה. רק אם השכבה העליונה יבשה: אם היא עדיין לחה, לדלג בסבב הזה ולסמן. התסיסה תקינה. להרחיק חיות עד שהנוזל נספג.' },
  { id: 'drain', title: 'ריקון הצלוחית', text: 'לא להשאיר נוזל בצלוחית שהחיות יכולות לשתות ממנו.' },
  { id: 'trap', title: 'בדיקת מלכודת צהובה', text: 'צמוד לאדמה, מחוץ להישג החיות. פחות זבובונים מסבב לסבב = הטיפול עובד.' },
  { id: 'soil', title: 'בדיקת לחות אדמה', text: 'אצבע 2-3 ס״מ לתוך האדמה. לא להשקות אם עדיין לח.' },
];

/** Checklist for the pests being treated; gnats together with another pest get both lists without duplicates. */
export function stepsFor({ pests }) {
  if (!pests.includes('fungusGnats')) return PEST_STEPS;
  if (pests.length === 1) return GNAT_STEPS;
  const ids = new Set(PEST_STEPS.map((s) => s.id));
  return [...PEST_STEPS, ...GNAT_STEPS.filter((s) => !ids.has(s.id))];
}

export function createTreatment(id, pests, startDate) {
  return {
    id, pests, startDate, totalRounds: 4, intervalDays: 5,
    rounds: Array.from({ length: 4 }, () => ({ completedOn: null, checks: {} })),
  };
}

/** The round to do next: { index, due }, or null when there is no active treatment. */
export function nextRound(treatment) {
  if (!treatment) return null;
  const index = treatment.rounds.findIndex((r) => !r.completedOn);
  if (index < 0) return null;
  const due = index === 0
    ? treatment.startDate
    : addDays(treatment.rounds[index - 1].completedOn, treatment.intervalDays);
  return { index, due };
}

export function treatmentStatus(treatment, today) {
  const next = nextRound(treatment);
  if (!next) return null;
  const days = diffDays(today, next.due);
  const steps = stepsFor(treatment);
  const checks = treatment.rounds[next.index].checks;
  return {
    ...next, days, steps,
    ready: days <= 0,
    doneSteps: steps.filter((s) => checks[s.id]).length,
    completedRounds: next.index,
    totalRounds: treatment.totalRounds,
  };
}
