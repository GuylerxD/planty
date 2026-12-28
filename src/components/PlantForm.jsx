import { useState } from 'react';
import { Button, Field, Sheet, inputClass, useToast } from './ui.jsx';
import { update } from '../store.jsx';
import { addPlant, newId, updatePlant } from '../logic/state.js';
import { daysText } from '../logic/dates.js';
import { CATALOG, catalogByKey } from '../data/catalog.js';
import { HUMIDITY, LIGHT, METHOD } from '../data/labels.js';

const EMOJI_PRESETS = ['🪴', '🌿', '🍃', '🌴', '🌺', '🌵', '🍊', '🍂', '🌸', '🌱', '🍀', '🌳'];

function makeDraft(plant) {
  if (plant) {
    return {
      name: plant.name ?? '',
      nickname: plant.nickname ?? '',
      latin: plant.latin ?? '',
      emoji: plant.emoji ?? '🪴',
      spotId: plant.spotId ?? '',
      toxic: plant.toxic !== false,
      edible: Boolean(plant.edible),
      baseDays: String(plant.water.baseDays),
      winterFactor: Number(plant.water.winterFactor ?? 1.5),
      potCm: String(plant.water.potCm),
      drainage: plant.water.drainage !== false,
      method: plant.water.method ?? 'top',
      lightMin: Number(plant.light.min ?? 2),
      lightMax: Number(plant.light.max ?? 3),
      humidity: Number(plant.humidity ?? 2),
      careNote: plant.careNote ?? '',
    };
  }
  return {
    name: '',
    nickname: '',
    latin: '',
    emoji: '🪴',
    spotId: '',
    toxic: true,
    edible: false,
    baseDays: '7',
    winterFactor: 1.5,
    potCm: '15',
    drainage: true,
    method: 'top',
    lightMin: 2,
    lightMax: 3,
    humidity: 2,
    careNote: '',
  };
}

export function PlantForm({ open, onClose, plant, spots }) {
  const { showToast } = useToast();
  const [draft, setDraft] = useState(() => makeDraft(plant));
  const [catalogKey, setCatalogKey] = useState('');
  const [errors, setErrors] = useState({});

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const handleCatalogPick = (key) => {
    setCatalogKey(key);
    const c = catalogByKey(key);
    if (!c) return;
    setDraft((prev) => ({
      ...prev,
      name: c.name,
      latin: c.latin,
      emoji: c.emoji,
      toxic: c.toxic,
      baseDays: String(c.water.baseDays),
      winterFactor: c.water.winterFactor,
      method: c.water.method ?? 'top',
      lightMin: c.light.min,
      lightMax: c.light.max,
      humidity: c.humidity,
      careNote: c.note ?? '',
    }));
    setErrors({});
  };

  const parsedBase = Number(draft.baseDays);
  const validBase = draft.baseDays.trim() !== '' && Number.isFinite(parsedBase) && parsedBase >= 1;
  const winterDays = validBase ? Math.max(1, Math.round(parsedBase * draft.winterFactor)) : null;

  const validate = () => {
    const next = {};
    if (!draft.name.trim()) next.name = 'צריך להזין שם לצמח';

    const base = Number(draft.baseDays);
    if (draft.baseDays.trim() === '' || !Number.isFinite(base) || base < 1 || base > 90) {
      next.baseDays = 'להזין מספר ימים בין 1 ל-90';
    }

    const pot = Number(draft.potCm);
    if (draft.potCm.trim() === '' || !Number.isFinite(pot) || pot < 4 || pot > 80) {
      next.potCm = 'להזין קוטר עציץ בין 4 ל-80 ס״מ';
    }

    if (draft.lightMin > draft.lightMax) {
      next.light = 'האור המינימלי לא יכול להיות גבוה מהמקסימלי';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const patch = {
      name: draft.name.trim(),
      nickname: draft.nickname.trim(),
      latin: draft.latin.trim(),
      emoji: draft.emoji.trim() || '🪴',
      spotId: draft.spotId || null,
      toxic: draft.toxic,
      edible: draft.edible,
      careNote: draft.careNote.trim(),
      water: {
        baseDays: Math.round(Number(draft.baseDays)),
        winterFactor: Number(draft.winterFactor),
        potCm: Number(draft.potCm),
        drainage: draft.drainage,
        method: draft.method,
      },
      light: {
        min: Number(draft.lightMin),
        max: Number(draft.lightMax),
      },
      humidity: Number(draft.humidity),
    };

    if (plant) {
      update((s) => updatePlant(s, plant.id, patch));
      showToast(`${patch.name} עודכן`);
    } else {
      const picked = catalogKey ? catalogByKey(catalogKey) : null;
      update((s) =>
        addPlant(s, {
          id: newId(),
          ...patch,
          lethal: picked?.lethal === true,
          isolated: false,
          snoozedUntil: null,
          history: [],
          treatment: null,
        }),
      );
      showToast(`${patch.name} נוסף לאוסף`);
    }
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={plant ? `עריכת ${plant.name}` : 'הוספת צמח חדש'}
      footer={
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">
            ביטול
          </Button>
          <Button type="submit" form="plant-form" variant="primary" className="flex-1">
            {plant ? 'שמירת שינויים' : 'הוספת צמח'}
          </Button>
        </div>
      }
    >
      <form id="plant-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {!plant && (
          <Field
            label="מילוי מהיר מהקטלוג (אופציונלי)"
            htmlFor="pf-catalog"
            hint="ממלא אוטומטית תנאי אור, השקיה ורעילות"
          >
            <select
              id="pf-catalog"
              value={catalogKey}
              onChange={(e) => handleCatalogPick(e.target.value)}
              className={inputClass}
            >
              <option value="">בחירה מהרשימה...</option>
              {CATALOG.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.emoji} {c.name} ({c.latin})
                </option>
              ))}
            </select>
          </Field>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="שם הצמח" htmlFor="pf-name" error={errors.name}>
            <input
              id="pf-name"
              type="text"
              value={draft.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="למשל: מונסטרה"
              className={inputClass}
              required
            />
          </Field>

          <Field label="כינוי (אופציונלי)" htmlFor="pf-nickname">
            <input
              id="pf-nickname"
              type="text"
              value={draft.nickname}
              onChange={(e) => setField('nickname', e.target.value)}
              placeholder="למשל: מונטי"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="שם לטיני (אופציונלי)" htmlFor="pf-latin">
            <input
              id="pf-latin"
              type="text"
              dir="ltr"
              value={draft.latin}
              onChange={(e) => setField('latin', e.target.value)}
              placeholder="Monstera deliciosa"
              className={inputClass}
            />
          </Field>

          <Field label="מיקום בבית" htmlFor="pf-spot">
            <select
              id="pf-spot"
              value={draft.spotId}
              onChange={(e) => setField('spotId', e.target.value)}
              className={inputClass}
            >
              <option value="">מיקום לא הוגדר</option>
              {spots.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          label="אייקון (אימוג׳י)"
          htmlFor="pf-emoji"
          hint={!plant ? 'אחרי השמירה אפשר להוסיף תמונה: לוחצים על הצמח ברשימה.' : undefined}
        >
          <div className="flex items-center gap-2">
            <input
              id="pf-emoji"
              type="text"
              value={draft.emoji}
              onChange={(e) => setField('emoji', e.target.value)}
              className={`${inputClass} w-20 text-center text-xl`}
            />
            <div className="flex flex-wrap gap-1 flex-1">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setField('emoji', em)}
                  aria-label={`בחירת ${em}`}
                  className={`min-h-11 min-w-11 rounded-xl border text-lg flex items-center justify-center cursor-pointer ${
                    draft.emoji === em
                      ? 'bg-primary-soft border-primary'
                      : 'bg-surface border-border hover:bg-surface-muted'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl bg-surface border border-border cursor-pointer">
            <span className="text-sm font-medium text-ink">רעיל לכלבים וחתולים</span>
            <input
              type="checkbox"
              checked={draft.toxic}
              onChange={(e) => setField('toxic', e.target.checked)}
              className="w-5 h-5 accent-danger cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl bg-surface border border-border cursor-pointer">
            <span className="text-sm font-medium text-ink">צמח מאכל</span>
            <input
              type="checkbox"
              checked={draft.edible}
              onChange={(e) => setField('edible', e.target.checked)}
              className="w-5 h-5 accent-primary cursor-pointer"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="מרווח השקיה בקיץ (ימים)" htmlFor="pf-baseDays" error={errors.baseDays}>
            <input
              id="pf-baseDays"
              type="number"
              inputMode="numeric"
              min="1"
              max="90"
              value={draft.baseDays}
              onChange={(e) => setField('baseDays', e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field
            label={`מקדם חורף (×${draft.winterFactor.toFixed(1)})`}
            htmlFor="pf-winterFactor"
            hint={winterDays ? `בחורף: כל ${daysText(winterDays)}` : 'הזינו מרווח קיץ כדי לראות מרווח חורף'}
          >
            <input
              id="pf-winterFactor"
              type="range"
              min="0.5"
              max="3"
              step="0.1"
              value={draft.winterFactor}
              onChange={(e) => setField('winterFactor', Number(e.target.value))}
              className="w-full min-h-11 accent-primary cursor-pointer"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="קוטר עציץ (ס״מ)" htmlFor="pf-potCm" error={errors.potCm}>
            <input
              id="pf-potCm"
              type="number"
              inputMode="decimal"
              min="4"
              max="80"
              step="0.5"
              value={draft.potCm}
              onChange={(e) => setField('potCm', e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="שיטת השקיה" htmlFor="pf-method">
            <select
              id="pf-method"
              value={draft.method}
              onChange={(e) => setField('method', e.target.value)}
              className={inputClass}
            >
              {Object.entries(METHOD).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <label className="flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl bg-surface border border-border cursor-pointer">
          <span className="text-sm font-medium text-ink">יש חורי ניקוז בתחתית העציץ</span>
          <input
            type="checkbox"
            checked={draft.drainage}
            onChange={(e) => setField('drainage', e.target.checked)}
            className="w-5 h-5 accent-primary cursor-pointer"
          />
        </label>

        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="אור מינימלי" htmlFor="pf-lightMin">
              <select
                id="pf-lightMin"
                value={draft.lightMin}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setField('lightMin', val);
                  setErrors((prev) => ({ ...prev, light: undefined }));
                }}
                className={inputClass}
              >
                {Object.entries(LIGHT).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="אור מקסימלי" htmlFor="pf-lightMax">
              <select
                id="pf-lightMax"
                value={draft.lightMax}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setField('lightMax', val);
                  setErrors((prev) => ({ ...prev, light: undefined }));
                }}
                className={inputClass}
              >
                {Object.entries(LIGHT).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {errors.light && (
            <p role="alert" className="text-xs font-medium text-danger">
              {errors.light}
            </p>
          )}
        </div>

        <Field label="לחות רצויה" htmlFor="pf-humidity">
          <select
            id="pf-humidity"
            value={draft.humidity}
            onChange={(e) => setField('humidity', Number(e.target.value))}
            className={inputClass}
          >
            {Object.entries(HUMIDITY).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="הערות טיפול" htmlFor="pf-note">
          <textarea
            id="pf-note"
            rows={3}
            value={draft.careNote}
            onChange={(e) => setField('careNote', e.target.value)}
            placeholder="טיפים, רגישויות או תזכורות..."
            className={`${inputClass} min-h-24`}
          />
        </Field>
      </form>
    </Sheet>
  );
}
