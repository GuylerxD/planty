import { describe, expect, it } from 'vitest';
import { addDays, diffDays, isDate, relativeDay } from '../src/logic/dates.js';
import { cupsText, currentSeason, intervalDays, lastWatered, sortByUrgency, waterAmount, wateringStatus } from '../src/logic/watering.js';
import { planTrip, tripError } from '../src/logic/vacation.js';
import { rankSpots } from '../src/logic/placement.js';
import { diagnose } from '../src/logic/diagnosis.js';
import { nextRound, stepsFor } from '../src/logic/treatment.js';
import * as S from '../src/logic/state.js';
import { CATALOG } from '../src/data/catalog.js';
import { createSeed } from '../src/data/seed.js';

const T = '2026-12-28';
const seed = () => createSeed(T);
const get = (s, id) => s.plants.find((p) => p.id === id);
const watered = (id, date) => get(S.waterPlant(seed(), id, date), id);

describe('dates', () => {
  it('crosses years, leap days and Israeli DST changes', () => {
    expect(addDays('2026-12-30', 5)).toBe('2027-01-04');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(diffDays('2026-03-26', '2026-03-28')).toBe(2);
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2);
  });
  it('rejects impossible dates', () => {
    expect(isDate('2026-02-30')).toBe(false);
    expect(isDate('2026-99-99')).toBe(false);
    expect(isDate(null)).toBe(false);
  });
  it('labels relative days', () => {
    expect(relativeDay('2026-12-30', T)).toBe('בעוד יומיים');
    expect(relativeDay('2026-12-27', T)).toBe('אתמול');
  });
});

describe('watering', () => {
  it('uses the season, with a manual override', () => {
    expect(currentSeason({ seasonMode: 'auto' }, T)).toBe('winter');
    expect(currentSeason({ seasonMode: 'auto' }, '2026-04-01')).toBe('summer');
    expect(currentSeason({ seasonMode: 'summer' }, T)).toBe('summer');
    const p = get(seed(), 'croton');
    expect(intervalDays(p, 'winter')).toBe(9);
    expect(intervalDays(p, 'summer')).toBe(6);
  });
  it('never invents a watering date', () => {
    expect(wateringStatus(get(seed(), 'croton'), 'winter', T).status).toBe('unknown');
  });
  it('counts down, turns due, then overdue', () => {
    const p = watered('croton', T);
    expect(wateringStatus(p, 'winter', T)).toMatchObject({ status: 'ok', days: 9 });
    expect(wateringStatus(p, 'winter', addDays(T, 9)).status).toBe('today');
    expect(wateringStatus(p, 'winter', addDays(T, 11))).toMatchObject({ status: 'overdue', days: -2 });
  });
  it('ignores a backdated entry older than the last one, and undo restores', () => {
    let s = S.waterPlant(seed(), 'croton', T, 'a');
    s = S.waterPlant(s, 'croton', '2026-12-01', 'b');
    expect(lastWatered(get(s, 'croton'))).toBe(T);
    s = S.removeHistory(s, 'croton', 'a');
    expect(lastWatered(get(s, 'croton'))).toBe('2026-12-01');
  });
  it('does not log the same day twice', () => {
    const s = S.waterPlant(S.waterPlant(seed(), 'croton', T), 'croton', T);
    expect(get(s, 'croton').history).toHaveLength(1);
  });
  it('saves a date as it is picked, replacing the earlier pick and keeping other entries', () => {
    const last = (s) => lastWatered(get(s, 'croton'));
    let s = S.waterPlant(seed(), 'croton', '2026-12-10', 'old');
    s = S.snoozePlant(s, 'croton', T);
    const before = get(s, 'croton');
    s = S.setPickedWatering(s, 'croton', '2026-12-20', 'pick', before.snoozedUntil);
    s = S.setPickedWatering(s, 'croton', '2026-12-15', 'pick', before.snoozedUntil);
    expect(last(s)).toBe('2026-12-15');
    expect(get(s, 'croton').history.filter((h) => h.type === 'water')).toHaveLength(2);
    expect(get(s, 'croton').snoozedUntil).toBeNull();
    s = S.setPickedWatering(s, 'croton', '2026-12-10', 'pick', before.snoozedUntil);
    expect(get(s, 'croton').history.map((h) => h.id)).toContain('old');
    expect(get(S.setPickedWatering(s, 'croton', null, 'pick', before.snoozedUntil), 'croton')).toEqual(before);
  });
  it('accepts only real, past or present picked dates', () => {
    expect(['', '0002-12-20', '2026-12-29', '2026-12-28', '2026-12-01'].map((d) => S.checkPickedDate(d, '2026-12-28')))
      .toEqual(['incomplete', 'incomplete', 'future', 'ok', 'ok']);
  });
  it('snoozes an overdue plant and watering clears it', () => {
    let s = S.waterPlant(seed(), 'croton', '2026-12-01');
    s = S.snoozePlant(s, 'croton', T);
    expect(wateringStatus(get(s, 'croton'), 'winter', T).days).toBe(2);
    expect(get(S.waterPlant(s, 'croton', T), 'croton').snoozedUntil).toBeNull();
  });
  it('sorts the most urgent first', () => {
    let s = S.waterPlant(seed(), 'croton', '2026-12-01');
    s = S.waterPlant(s, 'rosemary', T);
    const order = sortByUrgency(s.plants, 'winter', T).map((p) => p.id);
    expect(order[0]).toBe('croton');
    expect(order.at(-1)).toBe('rosemary');
  });
  it('gives sane amounts', () => {
    const p = get(seed(), 'croton');
    expect(waterAmount(p).ml).toBe(350);
    const closed = waterAmount({ ...p, water: { ...p.water, drainage: false } });
    expect(closed.ml).toBeLessThan(350);
    expect(closed.warnings).toHaveLength(1);
    expect(waterAmount(get(seed(), 'guzmania')).headline).toContain('הגביע');
    expect(cupsText(200, 200)).toBe('כוס תמי4');
    expect(cupsText(350, 200)).toBe('כוס תמי4 ושלושת רבעי');
    expect(cupsText(500, 200)).toBe('2 כוסות תמי4 וחצי');
  });
});

describe('vacation 30.12 - 04.01', () => {
  const trip = (plants) => planTrip(plants, { seasonMode: 'auto' }, '2026-12-30', '2027-01-04', T);
  it('safe when due on or after the return', () => {
    expect(trip([watered('croton', '2026-12-26')]).safe).toHaveLength(1); // due 04.01
    expect(trip([watered('croton', '2026-12-25')]).safe[0].waterOnReturn).toBe(true); // due 03.01, one day of grace
    expect(trip([watered('croton', '2026-12-24')]).before).toHaveLength(1); // due 02.01
  });
  it('sitter only when a departure-day watering will not last', () => {
    const p = watered('croton', '2026-12-20');
    expect(trip([p]).sitter).toHaveLength(0);
    const thirsty = { ...p, water: { ...p.water, baseDays: 2, winterFactor: 1 } };
    expect(trip([thirsty]).sitter[0].visits).toEqual(['2027-01-01', '2027-01-03']);
  });
  it('does not water wet soil on departure day', () => {
    const p = watered('croton', '2026-12-28'); // due 06.01
    const r = planTrip([p], { seasonMode: 'auto' }, '2026-12-30', '2027-01-12', T);
    expect(r.before).toHaveLength(0);
    expect(r.sitter[0].visits).toEqual(['2027-01-06']);
  });
  it('unknown plants are watered before leaving with a soil check', () => {
    const r = trip(seed().plants);
    expect(r.before).toHaveLength(7);
    expect(r.before.every((i) => i.checkSoil)).toBe(true);
  });
  it('flags treatment rounds inside the trip', () => {
    // Round 1 on 28.12, round 2 expected 02.01
    expect(trip([get(seed(), 'croton')]).treatments[0].dates).toEqual(['2027-01-02']);
  });
  it('validates dates', () => {
    expect(tripError('2026-12-30', '2026-12-30', T)).toBeTruthy();
    expect(tripError('2026-12-01', '2026-12-10', T)).toBeTruthy();
    expect(tripError('2026-12-30', '2027-01-04', T)).toBeNull();
  });
});

describe('placement', () => {
  it('never ranks a reachable spot first for a toxic plant when a safe one exists', () => {
    const spots = seed().spots.map((s) => (s.id === 'shady-corner' ? { ...s, dog: false, cat: false } : s));
    const r = rankSpots(get(seed(), 'dieffenbachia'), spots);
    expect(r[0].spot.id).toBe('shady-corner');
    expect(r[1].verdict).toBe('danger');
  });
  it('keeps healthy plants away from sick ones, and rejects lethal plants everywhere', () => {
    const s = seed();
    const balcony = (plant) => rankSpots(plant, s.spots, s.plants).find((r) => r.spot.id === 'service-balcony');
    expect(balcony(get(s, 'guzmania')).reasons.some((r) => r.text.includes('סינגוניום'))).toBe(true);
    expect(balcony(get(s, 'syngonium')).score).toBe(100);
    const lily = CATALOG.find((c) => c.key === 'lily');
    const shelf = [{ ...s.spots[0], dog: false, cat: false }];
    expect(rankSpots(lily, shelf)[0].verdict).toBe('danger');
  });
  it('sends rosemary to the sunny window', () => {
    expect(rankSpots(get(seed(), 'rosemary'), seed().spots)[0].spot.id).toBe('east-window');
  });
});

describe('diagnosis', () => {
  const top = (...ids) => diagnose(ids)[0]?.id;
  it('recognizes each clear picture', () => {
    expect(top('webs')).toBe('spiderMites');
    expect(top('cotton')).toBe('mealybugs');
    expect(top('gnats')).toBe('fungusGnats');
    expect(top('springtails')).toBe('springtails');
    expect(top('wet', 'yellow')).toBe('overwatering');
    expect(top('dry', 'wilt')).toBe('underwatering');
    expect(top('crispy')).toBe('lowHumidity');
  });
  it('every single symptom yields a diagnosis', () => {
    for (const id of ['yellow', 'crispy', 'wilt', 'pale', 'holes', 'dry', 'wet', 'gnats', 'springtails', 'webs', 'cotton']) {
      expect(diagnose([id]).length, id).toBeGreaterThan(0);
    }
    expect(diagnose([])).toEqual([]);
  });
  it('shows both pests when both are visible', () => {
    expect(diagnose(['webs', 'cotton']).filter((d) => d.pest)).toHaveLength(2);
  });
  it('warns about a chewed toxic plant and protects the bromeliad cup', () => {
    expect(diagnose(['holes'], get(seed(), 'dieffenbachia')).find((d) => d.id === 'chewing').warnings).toHaveLength(1);
    expect(diagnose(['holes'], get(seed(), 'rosemary')).find((d) => d.id === 'chewing').warnings).toHaveLength(0);
    expect(diagnose(['cotton'], get(seed(), 'guzmania'))[0].warnings[0]).toContain('הגביע');
  });
});

describe('treatment', () => {
  it('runs four rounds five days apart and counts from the actual day', () => {
    let s = S.startTreatment(seed(), 'rosemary', ['spiderMites'], T);
    expect(get(s, 'rosemary').isolated).toBe(true);
    s = S.completeRound(s, 'rosemary', '2026-12-30');
    expect(nextRound(get(s, 'rosemary').treatment)).toEqual({ index: 1, due: '2027-01-04' });
    for (const d of ['2027-01-04', '2027-01-09', '2027-01-14']) s = S.completeRound(s, 'rosemary', d);
    expect(get(s, 'rosemary').treatment).toBeNull();
    expect(get(s, 'rosemary').history).toHaveLength(5);
  });
});

describe('round dates', () => {
  const croton = (s) => get(s, 'croton');
  const dates = (s) => croton(s).treatment.rounds.map((r) => r.completedOn);
  const logged = (s) => croton(s).history.map((h) => `${h.date} ${h.text}`);
  const day = '2026-12-28';
  it('marking round 3 fills earlier rounds, and round 4 is due five days later', () => {
    const s = S.setRoundDate(seed(), 'croton', 2, day);
    expect(dates(s)).toEqual(['2026-12-18', '2026-12-23', day, null]);
    expect(nextRound(croton(s).treatment)).toEqual({ index: 3, due: '2027-01-02' });
    expect(logged(s)).toEqual([`${day} סבב 3 מתוך 4 הושלם`, '2026-12-23 סבב 2 מתוך 4 הושלם', '2026-12-18 סבב 1 מתוך 4 הושלם']);
    expect(S.normalizeState(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('corrects rounds that were all completed on one day, without duplicate history', () => {
    let s = seed();
    for (let i = 0; i < 3; i++) s = S.completeRound(s, 'croton', day);
    s = S.setRoundDate(s, 'croton', 0, '2026-12-17');
    s = S.setRoundDate(s, 'croton', 1, '2026-12-22');
    s = S.setRoundDate(s, 'croton', 1, '2026-12-21');
    expect(dates(s)).toEqual(['2026-12-17', '2026-12-21', day, null]);
    expect(logged(s)).toHaveLength(3);
  });
  it('unmarks only the last completed round, and never fills before a known one', () => {
    let s = S.setRoundDate(seed(), 'croton', 0, '2026-12-26');
    s = S.setRoundDate(s, 'croton', 2, day);
    expect(dates(s)).toEqual(['2026-12-26', '2026-12-26', day, null]);
    expect(S.setRoundDate(s, 'croton', 0, null)).toEqual(s);
    s = S.setRoundDate(s, 'croton', 2, null);
    expect(dates(s)).toEqual(['2026-12-26', '2026-12-26', null, null]);
    expect(logged(s)).toHaveLength(2);
    expect(S.setRoundDate(s, 'croton', 3, day)).toEqual(s);
  });
  it('checks order and future dates', () => {
    const t = croton(S.setRoundDate(seed(), 'croton', 2, day)).treatment;
    const check = (i, d) => S.checkRoundDate(t, i, d, day);
    expect([check(1, '2026-12-17'), check(1, '2026-12-29'), check(0, '2026-12-24'), check(0, ''), check(1, '2026-12-22')])
      .toEqual(['beforePrevious', 'future', 'afterNext', 'incomplete', 'ok']);
  });
});

describe('undo and combined pests', () => {
  it('restores a plant after its last round', () => {
    const s = seed();
    const before = get(s, 'croton');
    let n = s;
    for (let i = 0; i < 4; i += 1) n = S.completeRound(n, 'croton', T);
    expect(S.restorePlant(n, before)).toEqual(s);
  });
  it('covers both checklists without duplicate steps', () => {
    const ids = stepsFor({ pests: ['spiderMites', 'fungusGnats'] }).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['alcohol', 'peroxide', 'trap']));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('backup', () => {
  it('round-trips exactly', () => {
    let s = S.waterPlant(seed(), 'croton', T);
    s = S.setTrip(S.toggleStep(s, 'croton', 0, 'isolate'), { from: '2026-12-30', to: '2027-01-04' });
    expect(S.parseBackup(JSON.stringify(s))).toEqual(s);
  });
  it('rejects foreign, broken and future files', () => {
    for (const bad of ['', '{', '[]', 'null', '{"plants":[]}', '{"plants":[],"spots":[],"version":9}']) {
      expect(() => S.parseBackup(bad), bad).toThrow(/[א-ת]/);
    }
  });
  it('repairs damaged records instead of crashing later', () => {
    const s = S.normalizeState({
      version: 1, spots: [], plants: [null, { id: 'a', water: { baseDays: 0, potCm: 'x' }, history: [{ date: 'bad', type: 'water' }], spotId: 'gone', treatment: { pests: ['x'] } }, { id: 'a' }],
    });
    expect(s.plants).toHaveLength(3);
    expect(new Set(s.plants.map((p) => p.id)).size).toBe(3);
    expect(s.plants[1]).toMatchObject({ spotId: null, history: [], treatment: null, toxic: true, water: { baseDays: 1, potCm: 15 } });
  });
  it('keeps plant photos through edits and backup, and drops anything that is not a small image', () => {
    const pic = `data:image/jpeg;base64,${'A'.repeat(30000)}`;
    let s = S.setPhoto(seed(), 'croton', pic);
    s = S.updatePlant(s, 'croton', { name: 'קרוטון בסלון' });
    s = S.waterPlant(s, 'croton', T);
    expect(get(S.parseBackup(JSON.stringify(s)), 'croton').photo).toBe(pic);
    expect(get(S.setPhoto(s, 'croton', null), 'croton').photo).toBeNull();
    expect(S.backupSummary(s).photos).toBe(1);
    // Undoing something else must not take a newer photo away.
    const undone = get(S.restorePlant(s, get(seed(), 'croton')), 'croton');
    expect([undone.photo, undone.history]).toEqual([pic, []]);
    expect(get(S.parseBackup(JSON.stringify(seed())), 'croton').photo).toBeNull();
    for (const bad of [7, 'https://example.com/a.jpg', 'data:image/svg+xml;base64,AAAA', 'data:image/jpeg;base64,A"B', pic + 'A'.repeat(40000)]) {
      expect(S.cleanPlant({ photo: bad }).photo).toBeNull();
    }
  });
  it('removing a spot detaches its plants', () => {
    expect(get(S.removeSpot(seed(), 'service-balcony'), 'syngonium').spotId).toBeNull();
  });
});
