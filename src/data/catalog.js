// Common houseplants for "thinking of buying" and for adding a plant.
// toxic = toxic to dogs and/or cats (ASPCA classification).
// lethal = never recommended anywhere at home (even fallen pollen or leaves can kill a pet).
// light 1 shade .. 5 full sun; humidity 1 dry .. 3 humid.
const p = (key, name, latin, emoji, toxic, light, humidity, water, note = '') => ({
  key, name, latin, emoji, toxic,
  light: { min: light[0], max: light[1] },
  humidity,
  water: { baseDays: water[0], winterFactor: water[1], method: water[2] ?? 'top' },
  note,
});

export const CATALOG = [
  p('croton', 'קרוטון', 'Codiaeum variegatum', '🍂', true, [3, 4], 3, [6, 1.5], 'צריך אור חזק כדי לשמור על הצבעים. לא אוהב שמזיזים אותו.'),
  p('parlor-palm', 'דקל החמדוראה', 'Chamaedorea elegans', '🌴', false, [2, 3], 2, [8, 1.6], 'העלים רגישים לסבון: לבדוק על עלה אחד לפני ריסוס מלא.'),
  p('syngonium', 'סינגוניום', 'Syngonium podophyllum', '🍃', true, [2, 3], 3, [7, 1.5], 'אור מסונן. שמש ישירה שורפת את העלים.'),
  p('rosemary', 'רוזמרין', 'Salvia rosmarinus', '🌿', false, [4, 5], 1, [6, 1.8], 'אוהב שמש מלאה ואדמה שמתייבשת בין השקיות. עציץ עם ניקוז חובה.'),
  p('guzmania', 'גוזמניה', 'Guzmania', '🌺', false, [2, 3], 3, [7, 1.5, 'cup'], 'להחליף את המים בגביע לפחות פעם בחודש. לא לרסס סבון או שמן לתוך הגביע.'),
  p('dieffenbachia', 'דיפנבכיה', 'Dieffenbachia', '🪴', true, [2, 3], 2, [8, 1.6], 'המוהל מגרה מאוד עור, עיניים ופה: ללבוש כפפות בגיזום.'),
  p('calamondin', 'עץ קלמונדין', 'Citrus × microcarpa', '🍊', true, [4, 5], 2, [5, 1.7], 'הרבה אור ישיר. נשירת עלים שכיחה אחרי שינוי מיקום.'),
  p('monstera', 'מונסטרה', 'Monstera deliciosa', '🌿', true, [2, 3], 2, [8, 1.6]),
  p('pothos', 'פוטוס', 'Epipremnum aureum', '🍃', true, [1, 3], 2, [8, 1.6]),
  p('philodendron', 'פילודנדרון', 'Philodendron', '💚', true, [2, 3], 2, [8, 1.6]),
  p('sansevieria', 'סנסיווריה (לשון החותנת)', 'Dracaena trifasciata', '🗡️', true, [1, 4], 1, [16, 1.8]),
  p('zz', 'זמיה (ZZ)', 'Zamioculcas zamiifolia', '🌱', true, [1, 3], 1, [18, 1.7]),
  p('spathiphyllum', 'ספטיפיליום', 'Spathiphyllum', '🤍', true, [1, 3], 3, [6, 1.4]),
  p('anthurium', 'אנטוריום', 'Anthurium', '❤️', true, [2, 3], 3, [7, 1.5]),
  p('dracaena', 'דרצנה', 'Dracaena', '🌴', true, [2, 3], 2, [10, 1.6]),
  p('rubber-plant', 'פיקוס אלסטיקה', 'Ficus elastica', '🌳', true, [3, 4], 2, [8, 1.6]),
  p('fiddle-leaf', 'פיקוס כינורי', 'Ficus lyrata', '🎻', true, [3, 4], 2, [8, 1.6]),
  p('aloe', 'אלוורה', 'Aloe vera', '🌵', true, [4, 5], 1, [14, 2]),
  p('jade', 'קרסולה (עץ הכסף)', 'Crassula ovata', '🪙', true, [4, 5], 1, [14, 2]),
  p('lavender', 'לבנדר', 'Lavandula', '💜', true, [5, 5], 1, [6, 1.8]),
  p('spider-plant', 'כלורופיטום (ירקה)', 'Chlorophytum comosum', '🕷️', false, [2, 3], 2, [7, 1.6]),
  p('calathea', 'קלתאה', 'Goeppertia', '🦚', false, [2, 3], 3, [5, 1.4]),
  p('boston-fern', 'שרך נפרולפיס', 'Nephrolepis exaltata', '🌿', false, [2, 3], 3, [4, 1.4]),
  p('peperomia', 'פפרומיה', 'Peperomia', '🍀', false, [2, 3], 2, [9, 1.6]),
  p('pilea', 'פיליאה', 'Pilea peperomioides', '🟢', false, [2, 3], 2, [7, 1.6]),
  p('phalaenopsis', 'סחלב פלנופסיס', 'Phalaenopsis', '🌸', false, [2, 3], 3, [7, 1.4, 'bottom']),
  p('hoya', 'הויה', 'Hoya', '🌟', false, [3, 4], 2, [10, 1.7]),
  p('haworthia', 'הוורתיה', 'Haworthia', '🌵', false, [3, 4], 1, [14, 2]),
  p('african-violet', 'סיגלית אפריקאית', 'Saintpaulia', '💜', false, [2, 3], 3, [6, 1.4, 'bottom']),
  p('areca', 'דקל ארקה', 'Dypsis lutescens', '🌴', false, [3, 3], 3, [6, 1.5]),
  p('basil', 'בזיליקום', 'Ocimum basilicum', '🌿', false, [4, 5], 2, [2, 1.5]),
  { ...p('lily', 'שושן (ליליום)', 'Lilium', '⚱️', true, [4, 5], 2, [5, 1.5], 'כל חלקי הצמח, כולל האבקה והמים באגרטל, גורמים לכשל כליות בחתולים.'), lethal: true },
  { ...p('sago', 'ציקס (דקל סאגו)', 'Cycas revoluta', '☠️', true, [4, 5], 1, [12, 1.8], 'גורם לכשל כבד בכלבים ובחתולים, בעיקר הזרעים.'), lethal: true },
];

export const catalogByKey = (key) => CATALOG.find((c) => c.key === key);
