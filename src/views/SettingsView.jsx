import { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Smartphone, HardDrive, Check } from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  Field,
  Segmented,
  inputClass,
  useToast,
} from '../components/ui.jsx';
import {
  applyBackup,
  canUndoImport,
  exportBackup,
  lastExport,
  readBackupFile,
  undoImport,
  update,
  useStore,
  useToday,
} from '../store.jsx';
import { backupSummary, updateSettings } from '../logic/state.js';
import { currentSeason } from '../logic/watering.js';
import { formatDate } from '../logic/dates.js';
import { SEASON } from '../data/labels.js';

export function SettingsView() {
  const { data } = useStore();
  const today = useToday();
  const { showToast } = useToast();

  const fileRef = useRef(null);
  const [, setStorageTick] = useState(0);
  const [cupDraft, setCupDraft] = useState(() => String(data.settings.cupMl));
  const [cupError, setCupError] = useState('');
  const [importError, setImportError] = useState('');
  const [pendingImport, setPendingImport] = useState(null);
  const [confirmUndo, setConfirmUndo] = useState(false);

  const autoSeason = currentSeason({ seasonMode: 'auto' }, today);
  const lastExportDate = lastExport();
  const undoAvailable = canUndoImport();
  const currentPhotos = data.plants.filter((p) => Boolean(p.photo)).length;

  const handleSaveCup = (e) => {
    e.preventDefault();
    const val = Number(cupDraft);
    if (cupDraft.trim() === '' || !Number.isFinite(val) || val < 50 || val > 1000) {
      setCupError('להזין נפח כוס בין 50 ל-1000 מ״ל');
      return;
    }
    const rounded = Math.round(val);
    update((s) => updateSettings(s, { cupMl: rounded }));
    setCupDraft(String(rounded));
    setCupError('');
    showToast(`גודל כוס עודכן ל-${rounded} מ״ל`);
  };

  const handleExport = () => {
    exportBackup();
    setStorageTick((n) => n + 1);
    showToast('קובץ הגיבוי הורד');
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    try {
      const parsed = await readBackupFile(file);
      const summary = backupSummary(parsed);
      setPendingImport({ data: parsed, summary });
    } catch (err) {
      setImportError(err?.message || 'לא ניתן לקרוא את קובץ הגיבוי');
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    applyBackup(pendingImport.data);
    setCupDraft(String(pendingImport.data.settings.cupMl));
    setStorageTick((n) => n + 1);
    showToast('הגיבוי שוחזר בהצלחה');
  };

  const handleUndoImport = () => {
    undoImport();
    setStorageTick((n) => n + 1);
    showToast('הייבוא בוטל והנתונים הקודמים שוחזרו');
  };

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold text-ink">הגדרות</h1>

      {/* Local storage notice */}
      <Card className="bg-primary-soft/45 border-primary/20 flex items-start gap-3">
        <HardDrive className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm text-ink leading-relaxed">
          כל הנתונים נשמרים רק על המכשיר הזה בדפדפן, ולא נשלחים לשום שרת. מומלץ לייצא גיבוי מדי
          פעם. גם תמונות הצמחים נכללות בגיבוי.
        </p>
      </Card>

      {/* Season & Cup */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold text-ink">השקיה ומדידה</h2>

        <div className="space-y-1.5">
          <p className="text-sm font-medium text-ink">מצב עונה</p>
          <Segmented
            ariaLabel="מצב עונה"
            value={data.settings.seasonMode}
            onChange={(seasonMode) => update((s) => updateSettings(s, { seasonMode }))}
            options={[
              { value: 'auto', label: `אוטומטי (${SEASON[autoSeason]})` },
              { value: 'summer', label: 'קיץ' },
              { value: 'winter', label: 'חורף' },
            ]}
          />
        </div>

        <form onSubmit={handleSaveCup} noValidate className="flex items-end gap-2">
          <Field
            label="גודל כוס תמי4 (מ״ל)"
            htmlFor="settings-cup-ml"
            error={cupError}
            className="flex-1"
          >
            <input
              id="settings-cup-ml"
              type="number"
              inputMode="numeric"
              min="50"
              max="1000"
              value={cupDraft}
              onChange={(e) => {
                setCupDraft(e.target.value);
                setCupError('');
              }}
              className={inputClass}
            />
          </Field>
          <Button type="submit" variant="secondary">
            <Check className="w-4 h-4" aria-hidden="true" />
            שמירה
          </Button>
        </form>
      </Card>

      {/* Backup & Restore */}
      <Card className="space-y-3">
        <h2 className="text-base font-bold text-ink">גיבוי ושחזור</h2>

        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="primary" onClick={handleExport} className="flex-1">
            <Download className="w-4 h-4" aria-hidden="true" />
            ייצוא גיבוי (JSON)
          </Button>

          <Button
            variant="outline"
            onClick={() => fileRef.current?.click()}
            className="flex-1"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            ייבוא מגיבוי
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="בחירת קובץ גיבוי לייבוא"
          />
        </div>

        <p className="text-sm text-ink-muted">
          {lastExportDate ? (
            <>
              גיבוי אחרון: <bdi>{formatDate(lastExportDate)}</bdi>
            </>
          ) : (
            'עדיין לא יוצא גיבוי מהמכשיר הזה.'
          )}
        </p>

        {importError && (
          <p role="alert" className="text-sm font-medium text-danger bg-danger-soft rounded-xl px-3 py-2">
            {importError}
          </p>
        )}

        {undoAvailable && (
          <div className="pt-2 border-t border-border">
            <Button variant="secondary" size="sm" onClick={() => setConfirmUndo(true)} className="w-full">
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              ביטול הייבוא האחרון (שחזור המצב הקודם)
            </Button>
          </div>
        )}
      </Card>

      {/* Install instructions */}
      <Card className="space-y-3">
        <h2 className="text-base font-bold text-ink flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-primary" aria-hidden="true" />
          התקנה כאפליקציה על הטלפון
        </h2>
        <div className="space-y-2.5 text-sm text-ink-muted leading-relaxed">
          <div>
            <p className="font-bold text-ink">באייפון (Safari):</p>
            <p>לוחצים על כפתור השיתוף בתחתית המסך ← בוחרים ״הוספה למסך הבית״ ← ״הוסף״.</p>
          </div>
          <div>
            <p className="font-bold text-ink">באנדרואיד (Chrome):</p>
            <p>לוחצים על תפריט שלוש הנקודות למעלה ← בוחרים ״התקנת אפליקציה״ או ״הוספה למסך הבית״.</p>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="אישור ייבוא גיבוי"
        message={
          pendingImport
            ? `נמצאו ${pendingImport.summary.plants} צמחים, ${pendingImport.summary.spots} מקומות, ${
                pendingImport.summary.photos === 1
                  ? 'ותמונה אחת'
                  : pendingImport.summary.photos > 1
                    ? `ו-${pendingImport.summary.photos} תמונות`
                    : 'ללא תמונות'
              }${
                pendingImport.summary.lastEntry ? ` (רשומה אחרונה: ${pendingImport.summary.lastEntry})` : ''
              }.${
                pendingImport.summary.photos < currentPhotos
                  ? currentPhotos === 1
                    ? '\nבאפליקציה יש עכשיו תמונה אחת, והיא תוחלף.'
                    : `\nבאפליקציה יש עכשיו ${currentPhotos} תמונות, והן יוחלפו.`
                  : ''
              }\nהייבוא יחליף את כל הנתונים הקיימים באפליקציה. להמשיך?`
            : ''
        }
        confirmLabel="החלפת הנתונים"
        danger
        onConfirm={confirmImport}
        onClose={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmUndo}
        title="ביטול הייבוא האחרון"
        message="להחזיר את הנתונים שהיו שמורים לפני הייבוא האחרון?"
        confirmLabel="שחזור המצב הקודם"
        onConfirm={handleUndoImport}
        onClose={() => setConfirmUndo(false)}
      />
    </section>
  );
}
