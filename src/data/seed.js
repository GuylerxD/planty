import { catalogByKey } from './catalog.js';
import { createTreatment } from '../logic/treatment.js';

const plant = (key, extra = {}) => {
  const c = catalogByKey(key);
  return {
    id: key, name: c.name, latin: c.latin, nickname: '', emoji: c.emoji, photo: null,
    spotId: null, toxic: c.toxic, lethal: false, isolated: false, edible: false, careNote: c.note,
    water: { ...c.water, potCm: 15, drainage: true },
    light: { ...c.light }, humidity: c.humidity,
    snoozedUntil: null, history: [], treatment: null,
    ...extra,
  };
};

export function createSeed(today) {
  return {
    version: 1,
    settings: { seasonMode: 'auto', cupMl: 200 },
    spots: [
      { id: 'east-window', name: 'חלון מזרחי', light: 4, humidity: 2, dog: true, cat: true, note: 'שמש בוקר חזקה' },
      { id: 'service-balcony', name: 'מרפסת שירות', light: 3, humidity: 3, dog: true, cat: true, note: 'אור מסונן ולח' },
      { id: 'living-room', name: 'סלון', light: 2, humidity: 2, dog: true, cat: true, note: 'אור עקיף בינוני' },
      { id: 'shady-corner', name: 'פינה מוצלת', light: 1, humidity: 2, dog: true, cat: true, note: '' },
    ],
    plants: [
      plant('croton', { treatment: createTreatment('t-croton', ['spiderMites', 'mealybugs'], today) }),
      plant('parlor-palm', { treatment: createTreatment('t-parlor-palm', ['spiderMites'], today) }),
      plant('syngonium', { isolated: true, spotId: 'service-balcony' }),
      plant('rosemary', { edible: true }),
      plant('guzmania'),
      plant('dieffenbachia'),
      plant('calamondin', { edible: true }),
    ],
    trip: null,
  };
}
