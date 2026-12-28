import { useRef, useState } from 'react';
import {
  Droplets,
  Calendar,
  Camera,
  Check,
  Clock,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Stethoscope,
  AlertTriangle,
  Plus,
  ShieldAlert,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, Field, Sheet, inputClass, useToast } from './ui.jsx';
import { tryUpdate, update } from '../store.jsx';
import { shrinkPhoto } from '../photo.js';
import {
  addNote,
  checkPickedDate,
  newId,
  removeHistory,
  removePlant,
  restorePlant,
  setPhoto,
  setPickedWatering,
  snoozePlant,
  updatePlant,
  waterPlant,
} from '../logic/state.js';
import { currentSeason, waterAmount, wateringStatus } from '../logic/watering.js';
import { daysText, formatDate, relativeDay } from '../logic/dates.js';
import { HUMIDITY, LIGHT, METHOD } from '../data/labels.js';

const HISTORY_TYPE = {
  water: { label: 'השקיה', tone: 'primary' },
  treatment: { label: 'טיפול', tone: 'accent' },
  note: { label: 'הערה', tone: 'neutral' },
};

export function PlantSheet({ plant, spots, settings, today, open, onClose, onEdit, onDiagnose }) {
  const { showToast } = useToast();
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [pickSession, setPickSession] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [deleteEntryId, setDeleteEntryId] = useState(null);
  const [confirmDeletePlant, setConfirmDeletePlant] = useState(false);

  if (!plant) return null;

  const season = currentSeason(settings, today);
  const st = wateringStatus(plant, season, today);
  const amount = waterAmount(plant, settings.cupMl);
  const pickStatus = pickSession ? checkPickedDate(pickSession.value, today) : null;

  const openPicker = (ref) => {
    setPhotoError('');
    ref.current?.click();
  };

  const handlePhotoFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const prevPhoto = plant.photo ?? null;
    const plantId = plant.id;
    setPhotoError('');
    setPhotoBusy(true);
    try {
      const shrunk = await shrinkPhoto(file);
      const saved = tryUpdate((s) => setPhoto(s, plantId, shrunk));
      if (saved) {
        showToast('התמונה נשמרה', {
          actionLabel: 'ביטול',
          onAction: () => update((s) => setPhoto(s, plantId, prevPhoto)),
        });
      } else {
        setPhotoError('אין מספיק מקום במכשיר לשמירת התמונה. שאר הנתונים לא השתנו.');
      }
    } catch (err) {
      setPhotoError(err?.message || 'לא ניתן לשמור את התמונה.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = () => {
    const prevPhoto = plant.photo ?? null;
    const plantId = plant.id;
    setPhotoError('');
    update((s) => setPhoto(s, plantId, null));
    showToast('התמונה הוסרה', {
      actionLabel: 'ביטול',
      onAction: () => update((s) => setPhoto(s, plantId, prevPhoto)),
    });
  };

  const handleWaterNow = () => {
    const entryId = newId();
    const prevSnoozed = plant.snoozedUntil;
    const hadWaterToday = plant.history.some((h) => h.type === 'water' && h.date === today);
    update((s) => waterPlant(s, plant.id, today, entryId));
    showToast(`${plant.name} הושקה`, {
      actionLabel: 'ביטול',
      onAction: () => {
        update((s) => {
          const next = hadWaterToday ? s : removeHistory(s, plant.id, entryId);
          return updatePlant(next, plant.id, { snoozedUntil: prevSnoozed });
        });
      },
    });
  };

  const handleTogglePickDate = () => {
    setPickSession((prev) =>
      prev ? null : { entryId: newId(), snoozedBefore: plant.snoozedUntil, value: '' },
    );
  };

  const handlePickDateChange = (e) => {
    if (!pickSession) return;
    const value = e.target.value;
    setPickSession((prev) => (prev ? { ...prev, value } : prev));
    const status = checkPickedDate(value, today);
    if (status === 'ok') {
      update((s) =>
        setPickedWatering(s, plant.id, value, pickSession.entryId, pickSession.snoozedBefore),
      );
    } else {
      update((s) =>
        setPickedWatering(s, plant.id, null, pickSession.entryId, pickSession.snoozedBefore),
      );
    }
  };

  const handleSnooze = () => {
    const before = plant;
    update((s) => snoozePlant(s, plant.id, today));
    showToast(`ההשקיה של ${plant.name} נדחתה ביומיים`, {
      actionLabel: 'ביטול',
      onAction: () => update((s) => restorePlant(s, before)),
    });
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    const text = noteText.trim();
    if (!text) return;
    update((s) => addNote(s, plant.id, today, text));
    setNoteText('');
    showToast('ההערה נוספה');
  };

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title={`${plant.photo ? '' : `${plant.emoji} `}${plant.name}${plant.nickname ? ` (${plant.nickname})` : ''}`}
        subtitle={plant.latin ? <bdi dir="ltr">{plant.latin}</bdi> : undefined}
        footer={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onEdit(plant)} className="flex-1">
              <Pencil className="w-4 h-4" aria-hidden="true" />
              עריכה
            </Button>
            <Button
              variant="dangerSoft"
              onClick={() => setConfirmDeletePlant(true)}
              aria-label="מחיקת צמח"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              מחיקה
            </Button>
          </div>
        }
      >
        {/* Photo */}
        <div className="space-y-2.5">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoFile}
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoFile}
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />

          {plant.photo ? (
            <div className="space-y-2.5">
              <img
                src={plant.photo}
                alt={`תמונה של ${plant.name}`}
                className="w-full max-h-64 object-contain rounded-2xl bg-surface-muted border border-border"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={photoBusy}
                  onClick={() => openPicker(cameraInputRef)}
                  className="flex-1 min-w-28"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  {photoBusy ? 'שומר תמונה...' : 'צילום חדש'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={photoBusy}
                  onClick={() => openPicker(galleryInputRef)}
                  className="flex-1 min-w-28"
                >
                  <ImageIcon className="w-4 h-4" aria-hidden="true" />
                  מהגלריה
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={photoBusy}
                  onClick={handleRemovePhoto}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  הסרת תמונה
                </Button>
              </div>
            </div>
          ) : (
            <Card className="space-y-2.5">
              <p className="text-sm font-bold text-ink">תמונה של הצמח</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={photoBusy}
                  onClick={() => openPicker(cameraInputRef)}
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  {photoBusy ? 'שומר תמונה...' : 'צילום'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={photoBusy}
                  onClick={() => openPicker(galleryInputRef)}
                >
                  <ImageIcon className="w-4 h-4" aria-hidden="true" />
                  מהגלריה
                </Button>
              </div>
              <p className="text-sm text-ink-muted">
                כדי לזהות בדיוק איזה צמח זה. התמונה נשמרת רק במכשיר הזה.
              </p>
            </Card>
          )}

          {photoError && (
            <p role="alert" className="text-sm font-medium text-danger bg-danger-soft rounded-xl px-3 py-2">
              {photoError}
            </p>
          )}
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-1.5">
          {plant.toxic ? (
            <Badge tone="danger">
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              רעיל לכלבים וחתולים
            </Badge>
          ) : (
            <Badge tone="safe">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              בטוח לבעלי חיים
            </Badge>
          )}
          {plant.edible && <Badge tone="primary">צמח מאכל</Badge>}
          {plant.isolated && <Badge tone="warn">בבידוד</Badge>}
          {!plant.water.drainage && <Badge tone="warn">ללא חורי ניקוז</Badge>}
        </div>

        {/* Quick watering actions */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-primary" aria-hidden="true" />
              השקיה
            </h3>
            <Badge
              tone={
                st.status === 'overdue'
                  ? 'danger'
                  : st.status === 'ok'
                    ? 'safe'
                    : st.status === 'unknown'
                      ? 'neutral'
                      : 'warn'
              }
            >
              {st.label}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm bg-bg rounded-xl p-3 border border-border/70">
            <div>
              <span className="text-xs text-ink-muted block">כמות מומלצת</span>
              <span className="font-semibold text-ink">{amount.headline}</span>
              <span className="text-xs text-ink-muted block">{amount.cups}</span>
            </div>
            <div>
              <span className="text-xs text-ink-muted block">תדירות בעונה הזו</span>
              <span className="font-semibold text-ink">כל {daysText(st.interval)}</span>
              <span className="text-xs text-ink-muted block">{METHOD[plant.water.method]}</span>
            </div>
            <div>
              <span className="text-xs text-ink-muted block">הושקה לאחרונה</span>
              <span className="font-medium text-ink">
                {st.last ? `${formatDate(st.last)} (${relativeDay(st.last, today)})` : 'לא ידוע'}
              </span>
            </div>
            <div>
              <span className="text-xs text-ink-muted block">השקיה הבאה</span>
              <span className="font-medium text-ink">
                {st.due ? `${formatDate(st.due)} (${relativeDay(st.due, today)})` : 'לא ידוע'}
              </span>
            </div>
          </div>

          <p className="text-sm text-ink-muted">{amount.how}</p>

          {amount.warnings.length > 0 && (
            <div className="space-y-1.5">
              {amount.warnings.map((w, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 rounded-xl bg-warn-soft border border-warn/25 p-2.5 text-sm text-warn-ink"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <Button variant="primary" onClick={handleWaterNow} className="w-full">
              <Droplets className="w-4 h-4" aria-hidden="true" />
              השקיתי עכשיו
            </Button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                variant="outline"
                aria-expanded={Boolean(pickSession)}
                onClick={handleTogglePickDate}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                השקיתי בתאריך אחר
              </Button>
              <Button variant="secondary" onClick={handleSnooze}>
                <Clock className="w-4 h-4" aria-hidden="true" />
                האדמה עדיין לחה, לדחות ביומיים
              </Button>
            </div>

            {pickSession && (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  setPickSession(null);
                }}
                className="flex flex-col gap-2 bg-bg p-3 rounded-xl border border-border"
              >
                <div className="flex items-end gap-2">
                  <Field label="תאריך השקיה" htmlFor="sheet-other-date" className="flex-1 min-w-0">
                    <input
                      id="sheet-other-date"
                      type="date"
                      max={today}
                      value={pickSession.value}
                      aria-invalid={pickStatus === 'future' || undefined}
                      onChange={handlePickDateChange}
                      className={inputClass}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setPickSession(null)}
                    className="shrink-0"
                  >
                    סיום
                  </Button>
                </div>

                <p
                  role="status"
                  className={`text-sm leading-snug ${
                    pickStatus === 'ok'
                      ? 'text-safe-ink font-medium'
                      : pickStatus === 'future'
                        ? 'text-danger font-medium'
                        : 'text-ink-muted'
                  }`}
                >
                  {pickStatus === 'ok' ? (
                    <>
                      <Check
                        className="w-4 h-4 text-safe inline-block align-text-bottom me-1"
                        aria-hidden="true"
                      />
                      נשמר: <bdi>{formatDate(pickSession.value)}</bdi>
                      {st.last && st.last > pickSession.value && (
                        <>
                          {' '}
                          יש ביומן השקיה מאוחרת יותר, ולכן הספירה ממשיכה ממנה.
                        </>
                      )}
                    </>
                  ) : pickStatus === 'future' ? (
                    'אי אפשר לבחור תאריך עתידי. לא נשמר.'
                  ) : (
                    'בוחרים תאריך והוא נשמר מיד.'
                  )}
                </p>
              </form>
            )}
          </div>
        </Card>

        {/* Spot, Isolation & Care Note */}
        <Card className="space-y-3">
          <Field label="מיקום בבית" htmlFor="sheet-spot-select">
            <div className="relative flex items-center">
              <MapPin className="w-4 h-4 text-ink-muted absolute start-3 pointer-events-none" aria-hidden="true" />
              <select
                id="sheet-spot-select"
                value={plant.spotId ?? ''}
                onChange={(e) =>
                  update((s) => updatePlant(s, plant.id, { spotId: e.target.value || null }))
                }
                className={`${inputClass} ps-9`}
              >
                <option value="">מיקום לא הוגדר</option>
                {spots.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>
          </Field>

          <label className="flex items-center justify-between gap-3 min-h-11 px-3 py-2 rounded-xl bg-bg border border-border cursor-pointer">
            <span className="text-sm font-medium text-ink">הצמח בבידוד (רחוק מצמחים אחרים)</span>
            <input
              type="checkbox"
              checked={plant.isolated}
              onChange={(e) =>
                update((s) => updatePlant(s, plant.id, { isolated: e.target.checked }))
              }
              className="w-5 h-5 accent-primary cursor-pointer"
            />
          </label>

          <div className="text-xs text-ink-muted flex flex-wrap gap-x-4 gap-y-1">
            <span>
              אור: {LIGHT[plant.light.min]}
              {plant.light.min !== plant.light.max ? ` – ${LIGHT[plant.light.max]}` : ''}
            </span>
            <span>לחות: {HUMIDITY[plant.humidity]}</span>
            <span>עציץ: {plant.water.potCm} ס״מ</span>
          </div>

          {plant.careNote && (
            <div className="rounded-xl bg-primary-soft/50 border border-primary/15 p-3 text-sm text-ink">
              <span className="text-xs font-bold text-primary-ink block mb-0.5">הערת טיפול</span>
              {plant.careNote}
            </div>
          )}

          <Button
            variant="outline"
            onClick={() => {
              onClose();
              onDiagnose(plant.id);
            }}
            className="w-full"
          >
            <Stethoscope className="w-4 h-4" aria-hidden="true" />
            משהו לא בסדר? לאבחון הצמח
          </Button>
        </Card>

        {/* Add Note */}
        <Card className="space-y-2.5">
          <h3 className="text-sm font-bold text-ink">הוספת הערה ליומן</h3>
          <form onSubmit={handleAddNote} className="flex gap-2">
            <label htmlFor="sheet-new-note" className="sr-only">
              הערה חדשה
            </label>
            <input
              id="sheet-new-note"
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="למשל: הועבר לעציץ גדול יותר, עלה חדש..."
              className={`${inputClass} flex-1`}
            />
            <Button type="submit" variant="secondary" disabled={!noteText.trim()} aria-label="הוספת הערה">
              <Plus className="w-4 h-4" aria-hidden="true" />
              הוספה
            </Button>
          </form>
        </Card>

        {/* History */}
        <Card className="space-y-3">
          <h3 className="text-sm font-bold text-ink">היסטוריה ({plant.history.length})</h3>
          {plant.history.length === 0 ? (
            <p className="text-sm text-ink-muted">עדיין אין רשומות ביומן של הצמח.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {plant.history.map((entry) => {
                const meta = HISTORY_TYPE[entry.type] ?? HISTORY_TYPE.note;
                return (
                  <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <span className="text-xs text-ink-muted">
                          <bdi>{formatDate(entry.date)}</bdi>
                        </span>
                      </div>
                      <p className="text-sm text-ink break-words">{entry.text}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="מחיקת רשומה מההיסטוריה"
                      onClick={() => setDeleteEntryId(entry.id)}
                      className="text-ink-muted hover:text-danger shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteEntryId)}
        title="מחיקת רשומה"
        message="למחוק את הרשומה הזאת מההיסטוריה?"
        confirmLabel="מחיקה"
        danger
        onConfirm={() => {
          if (deleteEntryId) {
            update((s) => removeHistory(s, plant.id, deleteEntryId));
            showToast('הרשומה נמחקה');
          }
        }}
        onClose={() => setDeleteEntryId(null)}
      />

      <ConfirmDialog
        open={confirmDeletePlant}
        title="מחיקת צמח"
        message={`למחוק את "${plant.name}" ואת כל ההיסטוריה שלו? הפעולה לא ניתנת לביטול.`}
        confirmLabel="מחיקה"
        danger
        onConfirm={() => {
          update((s) => removePlant(s, plant.id));
          showToast(`${plant.name} נמחק`);
          onClose();
        }}
        onClose={() => setConfirmDeletePlant(false)}
      />
    </>
  );
}
