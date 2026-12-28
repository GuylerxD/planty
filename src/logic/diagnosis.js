export const SYMPTOMS = [
  { group: 'leaves', title: 'עלים', items: [
    { id: 'yellow', label: 'הצהבה', emoji: '🟡' },
    { id: 'crispy', label: 'קצוות חומים או פריכים', emoji: '🍂' },
    { id: 'wilt', label: 'נפילה או נבילה', emoji: '🥀' },
    { id: 'pale', label: 'נקודות בהירות או דהייה', emoji: '⚪' },
    { id: 'holes', label: 'חורים, קרעים או כוויות', emoji: '🕳️' },
  ] },
  { group: 'soil', title: 'אדמה', items: [
    { id: 'dry', label: 'יבשה ומתכווצת', emoji: '🏜️' },
    { id: 'wet', label: 'רטובה מדי או ריח רע', emoji: '💧' },
    { id: 'gnats', label: 'חרקים שחורים קטנים', emoji: '🪰' },
    { id: 'springtails', label: 'יצורים לבנים קופצים', emoji: '🦗' },
  ] },
  { group: 'pests', title: 'מזיקים נראים לעין', items: [
    { id: 'webs', label: 'קורים דקים', emoji: '🕸️' },
    { id: 'cotton', label: 'נקודות לבנות צמריריות', emoji: '☁️' },
  ] },
];

const SOAP = 'ריסוס סבון: כפית סבון כלים עדין, ללא ריח, בליטר מים פושרים. אפשר להוסיף חצי כפית שמן צמחי. לרסס בערב, לא בשמש. לשטוף אחרי שעתיים.';
const ALCOHOL = 'אלכוהול 70% על מקלון אוזניים, ישירות על המזיקים בלבד. לבדוק קודם על עלה אחד.';
const PEROXIDE = 'השקיה במי חמצן: חלק אחד מי חמצן 3% על 4 חלקים מים, פעם אחת במקום השקיה רגילה.';

// Each rule: weights per symptom; conclusive = enough alone for high confidence.
const RULES = [
  {
    id: 'spiderMites', title: 'אקריות קורים', pest: 'spiderMites',
    weights: { webs: 10, pale: 4, crispy: 1, yellow: 1 }, conclusive: ['webs'],
    about: 'אקריות זעירות שמוצצות את העלה מלמטה. מתרבות מהר באוויר חם ויבש.',
    steps: ['לבודד את הצמח מיד', 'לנער עלה מעל דף לבן ולחפש נקודות זזות', 'לשטוף את העלים במים, בעיקר מלמטה', 'לבדוק את הצמחים השכנים'],
    remedies: [SOAP, ALCOHOL, 'להעלות לחות סביב הצמח: אקריות שונאות לחות.'],
  },
  {
    id: 'mealybugs', title: 'כנימה קמחית', pest: 'mealybugs',
    weights: { cotton: 10, yellow: 1, wilt: 1 }, conclusive: ['cotton'],
    about: 'כנימות מכוסות שעווה לבנה, בעיקר בחיבורי עלים ובצד התחתון.',
    steps: ['לבודד את הצמח מיד', 'להסיר כל נקודה לבנה עם מקלון ואלכוהול', 'לבדוק חיבורי עלים, גבעולים ושולי העציץ', 'לבדוק את הצמחים השכנים'],
    remedies: [ALCOHOL, SOAP],
  },
  {
    id: 'fungusGnats', title: 'זבובוני פטריות', pest: 'fungusGnats',
    weights: { gnats: 10, wet: 2 }, conclusive: ['gnats'],
    about: 'הבוגרים רק מציקים. הזחלים חיים באדמה לחה ועלולים לפגוע בשורשים.',
    steps: ['לייבש את 2-3 הס״מ העליונים של האדמה', 'להציב מלכודת צהובה דביקה ליד האדמה, מחוץ להישג החיות', 'לרוקן צלוחיות', 'לעבור להשקיה מלמטה אם יש ניקוז'],
    remedies: [PEROXIDE],
  },
  {
    id: 'overwatering', title: 'השקיית יתר, חשש לריקבון שורשים',
    weights: { wet: 7, yellow: 3, wilt: 2, gnats: 1, springtails: 1 },
    about: 'שורשים בלי אוויר נרקבים, ואז הצמח נובל למרות שהאדמה רטובה.',
    steps: ['להפסיק להשקות עד שהאדמה מתייבשת לעומק 3-4 ס״מ', 'לרוקן את הצלוחית ולוודא שחורי הניקוז פתוחים', 'אם יש ריח רע: להוציא מהעציץ, לגזור שורשים חומים ורכים במספריים מחוטאים, ולשתול באדמה טרייה', 'להאריך את מרווח ההשקיה'],
    remedies: [PEROXIDE],
  },
  {
    id: 'underwatering', title: 'חוסר מים',
    weights: { dry: 7, wilt: 3, crispy: 3, yellow: 1 },
    about: 'אדמה שהתייבשה לגמרי מתכווצת ודוחה מים, כך שההשקיה זורמת הצידה ולא נספגת.',
    steps: ['אם יש ניקוז: להעמיד בקערה עם 3-4 ס״מ מים ל-30 דקות. אם אין: להשקות במנות קטנות', 'לתת לעודפים להתנקז', 'לגזור רק עלים יבשים לחלוטין', 'לקצר את מרווח ההשקיה'],
    remedies: ['אין צורך בחומר כלשהו. לא לדשן עד שהצמח מתאושש.'],
  },
  {
    id: 'lowHumidity', title: 'אוויר יבש או הצטברות מלחים',
    weights: { crispy: 5 },
    about: 'קצוות חומים כשהאדמה תקינה מעידים בדרך כלל על אוויר יבש (מזגן, חימום) או על מים קשים.',
    steps: ['להרחיק ממזגן, תנור ורדיאטור', 'לקבץ צמחים בריאים יחד או להעמיד על מגש חלוקים עם מים', 'אם יש ניקוז: לשטוף את האדמה בהרבה מים פעם אחת', 'להשתמש במים מסוננים'],
    remedies: ['אין צורך בחומר כלשהו.'],
  },
  {
    id: 'sunburn', title: 'כוויות שמש או עודף אור',
    weights: { holes: 4, pale: 3, crispy: 2 },
    about: 'כתמים בהירים או חומים ויבשים בצד שפונה לחלון, לרוב אחרי מעבר למקום מואר יותר.',
    steps: ['להרחיק מהחלון או לסנן עם וילון', 'לא לרסס עלים כשיש עליהם שמש', 'להשאיר עלים שנפגעו חלקית: הם עדיין עובדים', 'לחשוף לאור חזק בהדרגה, במשך שבועיים'],
    remedies: ['אין צורך בחומר כלשהו. עלה שרוף לא מתרפא, אבל העלים החדשים יהיו תקינים.'],
  },
  {
    id: 'chewing', title: 'נזק מכני או לעיסה',
    weights: { holes: 4 },
    about: 'חורים וקרעים בלי מזיקים נראים לעין: פגיעה, חיית מחמד או זחל.',
    steps: ['לבדוק בצד התחתון של העלים זחלים או סימני ריר', 'לחפש סימני שיניים', 'להעביר למקום גבוה או סגור'],
    remedies: ['להסיר זחלים ביד. אין צורך בריסוס.'],
  },
  {
    id: 'lowLight', title: 'חוסר אור או חוסר בחומרי הזנה',
    weights: { yellow: 3, pale: 2 },
    about: 'הצהבה איטית כשהאדמה תקינה. עלים תחתונים וזקנים שמצהיבים אחד אחד הם גם הזדקנות טבעית.',
    steps: ['לבדוק בלשונית "מיקום" אם יש לצמח מקום טוב יותר', 'לסובב את העציץ רבע סיבוב כל שבוע', 'לדשן בחצי ריכוז, רק באביב ובקיץ'],
    remedies: ['לנגב אבק מהעלים במטלית לחה.'],
  },
  {
    id: 'shock', title: 'הלם ממעבר או מטמפרטורה',
    weights: { wilt: 3 },
    about: 'נשירה או נבילה אחרי שינוי מקום, רוח קרה, מזגן או החלפת עציץ.',
    steps: ['להשאיר במקום קבוע שבועיים', 'להרחיק מרוחות ומזגן', 'להשקות לפי בדיקת אצבע, לא יותר'],
    remedies: ['אין צורך בחומר כלשהו. סבלנות.'],
  },
  {
    id: 'springtails', title: 'קפזנבאים (לא מזיקים)',
    weights: { springtails: 10 }, conclusive: ['springtails'],
    about: 'אוכלים חומר אורגני נרקב ולא פוגעים בצמח או בחיות. נוכחותם אומרת שהאדמה לחה מדי.',
    steps: ['לתת לשכבה העליונה להתייבש בין השקיות', 'להסיר עלים נרקבים מהאדמה'],
    remedies: ['אין צורך בטיפול. אם הם מפריעים, ייבוש האדמה מספיק.'],
  },
];

const PET_SAFETY = [
  'להרחיק את מוצ׳י וצ׳ארלי עד שהצמח יבש לגמרי.',
  'לא להשתמש בקונפידור (אימידקלופריד) או בחומרי הדברה סיסטמיים.',
  'לא להשתמש בתרסיסים עם פרמתרין או פירתרואידים: קטלניים לחתולים.',
  'לא להשתמש בשמנים אתריים (עץ התה, הדרים, מנטה, אקליפטוס): מסוכנים לחתולים ולכלבים.',
];

/** Ranked diagnoses (at most 3 beyond the conclusive ones) for the chosen symptoms. */
export function diagnose(symptomIds, plant = null) {
  const chosen = new Set(symptomIds);
  if (!chosen.size) return [];

  const results = RULES.map((rule) => {
    let score = 0;
    for (const id of chosen) score += rule.weights[id] ?? 0;
    // Context only strengthens a diagnosis that the symptoms already point to.
    if (score > 0 && plant) {
      if (rule.id === 'overwatering' && !plant.water.drainage) score += 2;
      if (rule.id === 'sunburn' && plant.light.max <= 3 && chosen.has('holes')) score += 1;
      if (plant.treatment?.pests.includes(rule.pest)) score += 3;
    }
    // Contradicting soil evidence.
    if (rule.id === 'underwatering' && chosen.has('wet')) score = chosen.has('dry') ? score - 3 : 0;
    if (rule.id === 'overwatering' && chosen.has('dry') && !chosen.has('wet')) score = 0;
    const sure = rule.conclusive?.some((id) => chosen.has(id)) ?? false;
    return { rule, score, sure };
  }).filter((r) => r.score >= 3 || r.sure);

  results.sort((a, b) => Number(b.sure) - Number(a.sure) || b.score - a.score);
  const sureCount = results.filter((r) => r.sure).length;

  return results.slice(0, Math.max(3, sureCount + 1)).map(({ rule, score, sure }) => {
    const warnings = [];
    if (rule.id === 'chewing' && (!plant || plant.toxic)) {
      warnings.push('אם ייתכן שמוצ׳י או צ׳ארלי לעסו צמח רעיל: להתקשר לווטרינר מיד, גם בלי תסמינים.');
    }
    if (rule.pest && plant?.water.method === 'cup') {
      warnings.push('לא לרסס סבון, שמן או מי חמצן לתוך הגביע המרכזי. לנגב את העלים במטלית.');
    }
    if (rule.pest && plant?.edible) {
      warnings.push('צמח מאכל: לא לאכול ממנו בזמן הטיפול, ולשטוף היטב לפני שימוש.');
    }
    const usesProduct = rule.pest || rule.id === 'overwatering';
    return {
      id: rule.id, title: rule.title, about: rule.about, steps: rule.steps, remedies: rule.remedies,
      pest: rule.pest ?? null,
      confidence: sure || score >= 9 ? 'high' : score >= 5 ? 'medium' : 'low',
      warnings,
      petSafety: usesProduct ? PET_SAFETY : [],
    };
  });
}

export const CONFIDENCE = { high: 'סבירות גבוהה', medium: 'סבירות בינונית', low: 'אפשרי' };
