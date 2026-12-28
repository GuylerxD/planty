import { useMemo, useState } from 'react';
import {
  Check,
  AlertTriangle,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Sun,
  Droplets,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Segmented,
  Sheet,
  inputClass,
  useToast,
} from '../components/ui.jsx';
import { update, useStore } from '../store.jsx';
import { newId, removeSpot, saveSpot, updatePlant } from '../logic/state.js';
import { rankSpots } from '../logic/placement.js';
import { CATALOG, catalogByKey } from '../data/catalog.js';
import { HUMIDITY, LIGHT, PETS } from '../data/labels.js';

const VERDICT_META = {
  great: { label: 'מתאים מאוד', tone: 'safe' },
  ok: { label: 'אפשרי', tone: 'warn' },
  poor: { label: 'לא מתאים', tone: 'neutral' },
  danger: { label: 'לא בטוח לחיות', tone: 'danger' },
};

function makeSpotDraft(spot) {
  if (spot) {
    return {
      id: spot.id,
      name: spot.name,
      light: spot.light,
      humidity: spot.humidity,
      dog: spot.dog,
      cat: spot.cat,
      note: spot.note ?? '',
    };
  }
  return {
    id: newId(),
    name: '',
    light: 2,
    humidity: 2,
    dog: true,
    cat: true,
    note: '',
  };
}

export function PlacementView() {
  const { data } = useStore();
  const { showToast } = useToast();

  const [mode, setMode] = useState('match');
  const [selectedTarget, setSelectedTarget] = useState(() => data.plants[0]?.id ?? 'new');
  const [newSource, setNewSource] = useState('catalog');
  const [catalogKey, setCatalogKey] = useState(CATALOG[0].key);
  const [manual, setManual] = useState({ lightMin: 2, lightMax: 3, humidity: 2, toxic: true });

  const [dangerMove, setDangerMove] = useState(null);
  const [spotForm, setSpotForm] = useState({ open: false, spot: null });
  const [spotDraft, setSpotDraft] = useState(() => makeSpotDraft(null));
  const [spotNameError, setSpotNameError] = useState('');
  const [deleteSpotTarget, setDeleteSpotTarget] = useState(null);

  const selectedPlant = useMemo(
    () => (selectedTarget === 'new' ? null : data.plants.find((p) => p.id === selectedTarget) ?? null),
    [selectedTarget, data.plants],
  );

  const candidate = useMemo(() => {
    if (selectedPlant) return selectedPlant;
    if (newSource === 'catalog') {
      const c = catalogByKey(catalogKey) ?? CATALOG[0];
      return {
        id: '__candidate__',
        name: c.name,
        light: c.light,
        humidity: c.humidity,
        toxic: c.toxic,
        lethal: c.lethal === true,
      };
    }
    const min = Math.min(manual.lightMin, manual.lightMax);
    const max = Math.max(manual.lightMin, manual.lightMax);
    return {
      id: '__candidate__',
      name: 'צמח חדש',
      light: { min, max },
      humidity: manual.humidity,
      toxic: manual.toxic,
      lethal: false,
    };
  }, [selectedPlant, newSource, catalogKey, manual]);

  const ranked = useMemo(
    () => rankSpots(candidate, data.spots, data.plants),
    [candidate, data.spots, data.plants],
  );

  const allDangerForToxic =
    ranked.length > 0 && candidate.toxic && !candidate.lethal && ranked.every((r) => r.verdict === 'danger');

  const movePlant = (plant, spot) => {
    update((s) => updatePlant(s, plant.id, { spotId: spot.id }));
    showToast(`${plant.name} הועבר אל "${spot.name}"`);
  };

  const openSpotSheet = (spot) => {
    setSpotDraft(makeSpotDraft(spot));
    setSpotNameError('');
    setSpotForm({ open: true, spot });
  };

  const handleSaveSpot = (e) => {
    e.preventDefault();
    if (!spotDraft.name.trim()) {
      setSpotNameError('צריך להזין שם למקום');
      return;
    }
    update((s) => saveSpot(s, { ...spotDraft, name: spotDraft.name.trim(), note: spotDraft.note.trim() }));
    showToast(spotForm.spot ? 'המקום עודכן' : 'מקום חדש נוסף');
    setSpotForm({ open: false, spot: null });
  };

  return (
    <section className="space-y-4">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold text-ink">איפה למקם בבית?</h1>
        <Segmented
          ariaLabel="מצב תצוגת מיקום"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'match', label: 'התאמת צמח' },
            { value: 'spots', label: `המקומות שלי (${data.spots.length})` },
          ]}
        />
      </div>

      {mode === 'match' ? (
        <div className="space-y-4">
          <Card className="space-y-3">
            <Field label="איזה צמח לבדוק?" htmlFor="place-plant-select">
              <select
                id="place-plant-select"
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value)}
                className={inputClass}
              >
                {data.plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.emoji} {p.name}
                    {p.nickname ? ` (${p.nickname})` : ''}
                  </option>
                ))}
                <option value="new">✨ צמח חדש שאני שוקל/ת לקנות</option>
              </select>
            </Field>

            {selectedTarget === 'new' && (
              <div className="space-y-3 pt-2 border-t border-border">
                <Segmented
                  ariaLabel="מקור נתוני צמח חדש"
                  value={newSource}
                  onChange={setNewSource}
                  options={[
                    { value: 'catalog', label: 'מהקטלוג' },
                    { value: 'manual', label: 'הזנה ידנית' },
                  ]}
                />

                {newSource === 'catalog' ? (
                  <Field label="בחירה מהקטלוג" htmlFor="place-catalog-select">
                    <select
                      id="place-catalog-select"
                      value={catalogKey}
                      onChange={(e) => setCatalogKey(e.target.value)}
                      className={inputClass}
                    >
                      {CATALOG.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.emoji} {c.name} ({c.latin})
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="אור מינימלי" htmlFor="place-min-light">
                        <select
                          id="place-min-light"
                          value={manual.lightMin}
                          onChange={(e) => setManual((m) => ({ ...m, lightMin: Number(e.target.value) }))}
                          className={inputClass}
                        >
                          {Object.entries(LIGHT).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="אור מקסימלי" htmlFor="place-max-light">
                        <select
                          id="place-max-light"
                          value={manual.lightMax}
                          onChange={(e) => setManual((m) => ({ ...m, lightMax: Number(e.target.value) }))}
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
                    <Field label="לחות רצויה" htmlFor="place-humidity">
                      <select
                        id="place-humidity"
                        value={manual.humidity}
                        onChange={(e) => setManual((m) => ({ ...m, humidity: Number(e.target.value) }))}
                        className={inputClass}
                      >
                        {Object.entries(HUMIDITY).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <label className="flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl bg-bg border border-border cursor-pointer">
                      <span className="text-sm font-medium text-ink">רעיל לכלבים וחתולים</span>
                      <input
                        type="checkbox"
                        checked={manual.toxic}
                        onChange={(e) => setManual((m) => ({ ...m, toxic: e.target.checked }))}
                        className="w-5 h-5 accent-danger cursor-pointer"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}
          </Card>

          {allDangerForToxic && (
            <div className="rounded-2xl bg-danger-soft border border-danger/30 p-4 space-y-2.5 text-sm text-danger-ink">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  כל המקומות מסומנים כרגע כנגישים ל{PETS.dog} או ל{PETS.cat}. אם יש בבית מדף גבוה או
                  חדר סגור, אפשר לעדכן את הגדרות המקומות.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setMode('spots')}>
                עריכת המקומות שלי
              </Button>
            </div>
          )}

          {ranked.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="אין עדיין מקומות בבית"
              description="הוסיפו חדרים או פינות כדי לבדוק התאמה."
              action={
                <Button variant="primary" onClick={() => setMode('spots')}>
                  הוספת מקום
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {ranked.map((r) => {
                const meta = VERDICT_META[r.verdict] ?? VERDICT_META.poor;
                const isDanger = r.verdict === 'danger';
                const isCurrent = selectedPlant && selectedPlant.spotId === r.spot.id;
                return (
                  <Card
                    key={r.spot.id}
                    className={`space-y-3 ${isDanger ? 'border-danger/50 bg-danger-soft/35' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-ink">{r.spot.name}</h3>
                          {isCurrent && <Badge tone="primary">המיקום הנוכחי</Badge>}
                        </div>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {LIGHT[r.spot.light]} · לחות {HUMIDITY[r.spot.humidity]}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {!isDanger && (
                          <span className="text-xs font-bold text-ink-muted">{r.score}/100</span>
                        )}
                      </div>
                    </div>

                    <ul className="space-y-1.5">
                      {r.reasons.map((reason, idx) => (
                        <li
                          key={idx}
                          className={`text-sm flex items-start gap-2 ${
                            reason.danger
                              ? 'text-danger-ink font-semibold'
                              : reason.ok
                                ? 'text-ink'
                                : 'text-warn-ink'
                          }`}
                        >
                          {reason.ok ? (
                            <Check className="w-4 h-4 text-safe shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 mt-0.5 ${reason.danger ? 'text-danger' : 'text-warn'}`}
                              aria-hidden="true"
                            />
                          )}
                          <span>{reason.text}</span>
                        </li>
                      ))}
                    </ul>

                    {selectedPlant && !isCurrent && (
                      <div className="pt-1">
                        <Button
                          variant={isDanger ? 'dangerSoft' : 'outline'}
                          size="sm"
                          onClick={() => {
                            if (isDanger) setDangerMove({ plant: selectedPlant, spot: r.spot });
                            else movePlant(selectedPlant, r.spot);
                          }}
                          className="w-full"
                        >
                          להעביר לכאן
                        </Button>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => openSpotSheet(null)}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              הוספת מקום
            </Button>
          </div>

          {data.spots.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="אין מקומות שמורים"
              description="הוסיפו חלונות, מדפים או חדרים בבית."
            />
          ) : (
            <div className="space-y-3">
              {data.spots.map((spot) => {
                const plantsHere = data.plants.filter((p) => p.spotId === spot.id);
                const reachList = [spot.dog && PETS.dog, spot.cat && PETS.cat].filter(Boolean);
                return (
                  <Card key={spot.id} className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-ink">{spot.name}</h3>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                            {LIGHT[spot.light]}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                            לחות {HUMIDITY[spot.humidity]}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`עריכת ${spot.name}`}
                          onClick={() => openSpotSheet(spot)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`מחיקת ${spot.name}`}
                          onClick={() => setDeleteSpotTarget(spot)}
                          className="text-ink-muted hover:text-danger"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {reachList.length > 0 ? (
                        <Badge tone="warn">
                          <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                          בהישג של {reachList.join(' ו')}
                        </Badge>
                      ) : (
                        <Badge tone="safe">
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          מחוץ להישג החיות
                        </Badge>
                      )}
                    </div>

                    {spot.note && <p className="text-sm text-ink-muted">{spot.note}</p>}

                    {plantsHere.length > 0 && (
                      <div className="pt-2 border-t border-border/70 flex flex-wrap gap-1.5">
                        {plantsHere.map((p) => (
                          <Badge key={p.id} tone="neutral">
                            {p.emoji} {p.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Sheet
        open={spotForm.open}
        onClose={() => setSpotForm({ open: false, spot: null })}
        title={spotForm.spot ? `עריכת ${spotForm.spot.name}` : 'הוספת מקום בבית'}
        footer={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setSpotForm({ open: false, spot: null })} className="flex-1">
              ביטול
            </Button>
            <Button type="submit" form="spot-form" variant="primary" className="flex-1">
              שמירה
            </Button>
          </div>
        }
      >
        <form id="spot-form" onSubmit={handleSaveSpot} noValidate className="space-y-4">
          <Field label="שם המקום" htmlFor="spot-name" error={spotNameError}>
            <input
              id="spot-name"
              type="text"
              value={spotDraft.name}
              onChange={(e) => {
                setSpotDraft((d) => ({ ...d, name: e.target.value }));
                setSpotNameError('');
              }}
              placeholder="למשל: מדף גבוה בסלון"
              className={inputClass}
              required
            />
          </Field>

          <Field label="רמת אור" htmlFor="spot-light">
            <select
              id="spot-light"
              value={spotDraft.light}
              onChange={(e) => setSpotDraft((d) => ({ ...d, light: Number(e.target.value) }))}
              className={inputClass}
            >
              {Object.entries(LIGHT).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="לחות" htmlFor="spot-humidity">
            <select
              id="spot-humidity"
              value={spotDraft.humidity}
              onChange={(e) => setSpotDraft((d) => ({ ...d, humidity: Number(e.target.value) }))}
              className={inputClass}
            >
              {Object.entries(HUMIDITY).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </Field>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">מי מגיע למקום הזה?</p>
            <label className="flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl bg-surface border border-border cursor-pointer">
              <span className="text-sm text-ink">{PETS.dog} (כלב)</span>
              <input
                type="checkbox"
                checked={spotDraft.dog}
                onChange={(e) => setSpotDraft((d) => ({ ...d, dog: e.target.checked }))}
                className="w-5 h-5 accent-primary cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl bg-surface border border-border cursor-pointer">
              <span className="text-sm text-ink">{PETS.cat} (חתול)</span>
              <input
                type="checkbox"
                checked={spotDraft.cat}
                onChange={(e) => setSpotDraft((d) => ({ ...d, cat: e.target.checked }))}
                className="w-5 h-5 accent-primary cursor-pointer"
              />
            </label>
          </div>

          <Field label="הערה (אופציונלי)" htmlFor="spot-note">
            <input
              id="spot-note"
              type="text"
              value={spotDraft.note}
              onChange={(e) => setSpotDraft((d) => ({ ...d, note: e.target.value }))}
              placeholder="למשל: שמש בוקר ישירה, קרוב למזגן..."
              className={inputClass}
            />
          </Field>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(dangerMove)}
        title="אזהרת בטיחות לחיות מחמד"
        message={
          dangerMove
            ? `"${dangerMove.plant.name}" רעיל, והמקום "${dangerMove.spot.name}" מסומן כנגיש לבעלי החיים. להעביר לכאן בכל זאת?`
            : ''
        }
        confirmLabel="להעביר בכל זאת"
        danger
        onConfirm={() => {
          if (dangerMove) movePlant(dangerMove.plant, dangerMove.spot);
        }}
        onClose={() => setDangerMove(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteSpotTarget)}
        title="מחיקת מקום"
        message={
          deleteSpotTarget
            ? `למחוק את "${deleteSpotTarget.name}"? צמחים שמשויכים אליו יישארו ללא מיקום.`
            : ''
        }
        confirmLabel="מחיקה"
        danger
        onConfirm={() => {
          if (deleteSpotTarget) {
            update((s) => removeSpot(s, deleteSpotTarget.id));
            showToast(`"${deleteSpotTarget.name}" נמחק`);
          }
        }}
        onClose={() => setDeleteSpotTarget(null)}
      />
    </section>
  );
}
