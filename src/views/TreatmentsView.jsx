import { useMemo, useState } from 'react';
import { Plus, Stethoscope, ShieldCheck, AlertTriangle } from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Sheet,
  inputClass,
  useToast,
} from '../components/ui.jsx';
import { TreatmentCard } from '../components/TreatmentCard.jsx';
import { PlantAvatar } from '../components/PlantAvatar.jsx';
import { update, useStore, useToday } from '../store.jsx';
import {
  completeRound,
  restorePlant,
  startTreatment,
  stopTreatment,
  updatePlant,
} from '../logic/state.js';
import { treatmentStatus } from '../logic/treatment.js';
import { PESTS } from '../data/labels.js';

export function TreatmentsView({ onGoDiagnose }) {
  const { data } = useStore();
  const today = useToday();
  const { showToast } = useToast();

  const [manualOpen, setManualOpen] = useState(false);
  const [manualPlantId, setManualPlantId] = useState(() => data.plants[0]?.id ?? '');
  const [manualPests, setManualPests] = useState(['spiderMites']);
  const [manualError, setManualError] = useState('');
  const [confirmRestart, setConfirmRestart] = useState(null);
  const [finishedPlant, setFinishedPlant] = useState(null);

  const activePlants = useMemo(
    () =>
      data.plants
        .filter((p) => Boolean(p.treatment))
        .sort((a, b) => {
          const ta = treatmentStatus(a.treatment, today);
          const tb = treatmentStatus(b.treatment, today);
          return (ta?.days ?? 99) - (tb?.days ?? 99);
        }),
    [data.plants, today],
  );

  const isolatedOnly = useMemo(
    () => data.plants.filter((p) => !p.treatment && p.isolated),
    [data.plants],
  );

  const handleCompleteRound = (plant) => {
    const before = plant;
    const ts = treatmentStatus(plant.treatment, today);
    const isLast = ts && ts.index + 1 === ts.totalRounds;

    update((s) => completeRound(s, plant.id, today));
    if (isLast) {
      setFinishedPlant(before);
    } else {
      showToast(`סבב ${(ts?.index ?? 0) + 1} של ${plant.name} הושלם`, {
        actionLabel: 'ביטול',
        onAction: () => update((s) => restorePlant(s, before)),
      });
    }
  };

  const handleStopTreatment = (plant) => {
    const before = plant;
    update((s) => stopTreatment(s, plant.id, today));
    showToast(`הטיפול ב-${plant.name} הופסק`, {
      actionLabel: 'ביטול',
      onAction: () => update((s) => restorePlant(s, before)),
    });
  };

  const liftIsolation = (plant) => {
    update((s) => updatePlant(s, plant.id, { isolated: false }));
    showToast(`${plant.name} הוצא מבידוד`);
  };

  const toggleManualPest = (key) => {
    setManualPests((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
    setManualError('');
  };

  const openManualSheet = () => {
    setManualPlantId(data.plants[0]?.id ?? '');
    setManualPests(['spiderMites']);
    setManualError('');
    setManualOpen(true);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const plant = data.plants.find((p) => p.id === manualPlantId);
    if (!plant) {
      setManualError('צריך לבחור צמח');
      return;
    }
    if (manualPests.length === 0) {
      setManualError('צריך לבחור לפחות מזיק אחד');
      return;
    }

    if (plant.treatment) {
      const merged = [...new Set([...plant.treatment.pests, ...manualPests])];
      setConfirmRestart({
        plant,
        pests: merged,
        names: merged.map((p) => PESTS[p] ?? p).join(', '),
      });
      return;
    }

    update((s) => startTreatment(s, plant.id, manualPests, today));
    showToast(`התחיל טיפול ל-${plant.name}`);
    setManualOpen(false);
  };

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">מעקב טיפולים</h1>
          <p className="text-sm text-ink-muted">4 סבבים, כל 5 ימים</p>
        </div>
        {data.plants.length > 0 && (
          <Button variant="primary" size="sm" onClick={openManualSheet} className="shrink-0">
            <Plus className="w-4 h-4" aria-hidden="true" />
            טיפול חדש
          </Button>
        )}
      </div>

      {activePlants.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="אין כרגע טיפולים פעילים"
          description="אם זיהיתם מזיקים או סימנים חשודים, אפשר להתחיל אבחון או לפתוח סבב טיפול ידנית."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" onClick={onGoDiagnose}>
                <Stethoscope className="w-4 h-4" aria-hidden="true" />
                מעבר לאבחון
              </Button>
              {data.plants.length > 0 && (
                <Button variant="outline" onClick={openManualSheet}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  התחלת טיפול ידנית
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          {activePlants.map((plant) => (
            <TreatmentCard
              key={plant.id}
              plant={plant}
              today={today}
              onCompleteRound={handleCompleteRound}
              onStopTreatment={handleStopTreatment}
            />
          ))}
        </div>
      )}

      {isolatedOnly.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-base font-bold text-ink flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warn" aria-hidden="true" />
            צמחים עדיין בבידוד
          </h2>
          <div className="space-y-2">
            {isolatedOnly.map((plant) => (
              <Card
                key={plant.id}
                padded={false}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlantAvatar
                    plant={plant}
                    className={
                      plant.photo
                        ? 'w-10 h-10 rounded-xl border border-border bg-surface-muted text-xl'
                        : 'text-xl'
                    }
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-ink truncate">{plant.name}</div>
                    <div className="text-xs text-ink-muted">ללא טיפול פעיל</div>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => liftIsolation(plant)} className="shrink-0">
                  להוציא מבידוד
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Manual start treatment sheet */}
      <Sheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="התחלת טיפול ידנית"
        subtitle="4 סבבים כל 5 ימים, כולל בידוד"
        footer={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setManualOpen(false)} className="flex-1">
              ביטול
            </Button>
            <Button type="submit" form="manual-treat-form" variant="primary" className="flex-1">
              התחלת טיפול
            </Button>
          </div>
        }
      >
        <form id="manual-treat-form" onSubmit={handleManualSubmit} className="space-y-4">
          <Field label="איזה צמח?" htmlFor="manual-treat-plant">
            <select
              id="manual-treat-plant"
              value={manualPlantId}
              onChange={(e) => setManualPlantId(e.target.value)}
              className={inputClass}
            >
              {data.plants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.emoji} {p.name}
                  {p.nickname ? ` (${p.nickname})` : ''}
                </option>
              ))}
            </select>
          </Field>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">באילו מזיקים מטפלים?</p>
            {Object.entries(PESTS).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-2 min-h-11 px-3 py-2 rounded-xl bg-surface border border-border cursor-pointer"
              >
                <span className="text-sm text-ink">{label}</span>
                <input
                  type="checkbox"
                  checked={manualPests.includes(key)}
                  onChange={() => toggleManualPest(key)}
                  className="w-5 h-5 accent-primary cursor-pointer"
                />
              </label>
            ))}
            {manualError && (
              <p role="alert" className="text-xs font-medium text-danger">
                {manualError}
              </p>
            )}
          </div>
        </form>
      </Sheet>

      {/* Congratulation sheet after final round */}
      <Sheet
        open={Boolean(finishedPlant)}
        onClose={() => setFinishedPlant(null)}
        title="כל הכבוד! הטיפול הסתיים"
      >
        {finishedPlant && (
          <div className="space-y-4">
            <p className="text-sm text-ink leading-relaxed">
              {finishedPlant.isolated
                ? `${finishedPlant.emoji} ${finishedPlant.name} השלים את כל 4 הסבבים. הצמח עדיין מסומן בבידוד. אם הוא נראה נקי ממזיקים, אפשר להוציא אותו מבידוד עכשיו.`
                : `${finishedPlant.emoji} ${finishedPlant.name} השלים את כל 4 הסבבים בהצלחה!`}
            </p>
            <div className="flex flex-col gap-2">
              {finishedPlant.isolated ? (
                <>
                  <Button
                    variant="primary"
                    onClick={() => {
                      liftIsolation(finishedPlant);
                      setFinishedPlant(null);
                    }}
                    className="w-full"
                  >
                    להוציא מבידוד
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setFinishedPlant(null)}
                    className="w-full"
                  >
                    להשאיר בבידוד בינתיים
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      update((s) => restorePlant(s, finishedPlant));
                      showToast('סיום הטיפול בוטל');
                      setFinishedPlant(null);
                    }}
                    className="w-full"
                  >
                    טעות, לבטל את הסיום
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    onClick={() => setFinishedPlant(null)}
                    className="w-full"
                  >
                    מעולה
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      update((s) => restorePlant(s, finishedPlant));
                      showToast('סיום הטיפול בוטל');
                      setFinishedPlant(null);
                    }}
                    className="w-full"
                  >
                    טעות, לבטל את הסיום
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Sheet>

      {/* Confirm restart if plant already has treatment */}
      <ConfirmDialog
        open={Boolean(confirmRestart)}
        title="הצמח כבר בטיפול פעיל"
        message={
          confirmRestart
            ? `ל-${confirmRestart.plant.name} כבר יש טיפול פעיל. התחלת טיפול חדש תאפס את ההתקדמות הנוכחית לסבב 1, ותכלול את כל המזיקים יחד: ${confirmRestart.names}.\nלהמשיך?`
            : ''
        }
        confirmLabel="התחלת טיפול חדש"
        danger
        onConfirm={() => {
          if (confirmRestart) {
            update((s) => startTreatment(s, confirmRestart.plant.id, confirmRestart.pests, today));
            showToast(`התחיל טיפול חדש ל-${confirmRestart.plant.name}`);
            setManualOpen(false);
          }
        }}
        onClose={() => setConfirmRestart(null)}
      />
    </section>
  );
}
