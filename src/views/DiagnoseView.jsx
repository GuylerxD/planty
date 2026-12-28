import { useMemo, useState } from 'react';
import {
  ArrowRight,
  AlertTriangle,
  Bug,
  Check,
  ShieldAlert,
  Stethoscope,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, useToast } from '../components/ui.jsx';
import { PlantAvatar } from '../components/PlantAvatar.jsx';
import { update, useStore, useToday } from '../store.jsx';
import { startTreatment } from '../logic/state.js';
import { CONFIDENCE, SYMPTOMS, diagnose } from '../logic/diagnosis.js';
import { PESTS } from '../data/labels.js';

const CONF_TONE = {
  high: 'danger',
  medium: 'warn',
  low: 'neutral',
};

export function DiagnoseView({ initialPlantId = null, onGoTreat }) {
  const { data } = useStore();
  const today = useToday();
  const { showToast } = useToast();

  const [step, setStep] = useState(() => (initialPlantId ? 2 : 1));
  const [plantId, setPlantId] = useState(() => initialPlantId);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [confirmRestart, setConfirmRestart] = useState(null);

  const chosenPlant = useMemo(
    () => (plantId ? data.plants.find((p) => p.id === plantId) ?? null : null),
    [plantId, data.plants],
  );

  const results = useMemo(
    () => (step === 3 ? diagnose(selectedSymptoms, chosenPlant) : []),
    [step, selectedSymptoms, chosenPlant],
  );

  const foundPests = useMemo(
    () => [...new Set(results.map((r) => r.pest).filter(Boolean))],
    [results],
  );

  const toggleSymptom = (id) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const launchTreatment = (pestsToUse) => {
    if (!chosenPlant || !pestsToUse.length) return;
    update((s) => startTreatment(s, chosenPlant.id, pestsToUse, today));
    showToast(`התחיל טיפול ל-${chosenPlant.name}`);
    onGoTreat();
  };

  const handleStartTreatmentClick = () => {
    if (!chosenPlant || !foundPests.length) return;
    if (chosenPlant.treatment) {
      const merged = [...new Set([...chosenPlant.treatment.pests, ...foundPests])];
      setConfirmRestart({
        pests: merged,
        names: merged.map((p) => PESTS[p] ?? p).join(', '),
      });
    } else {
      launchTreatment(foundPests);
    }
  };

  const resetAll = () => {
    setStep(1);
    setPlantId(null);
    setSelectedSymptoms([]);
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-ink">מה קרה לצמח?</h1>
          <p className="text-sm text-ink-muted">שלב {step} מתוך 3</p>
        </div>
        {step > 1 && (
          <Button variant="outline" size="sm" onClick={() => setStep((s) => Math.max(1, s - 1))}>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            חזרה
          </Button>
        )}
      </div>

      {/* Progress bar */}
      <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-1.5 rounded-full transition-colors ${
              n <= step ? 'bg-primary' : 'bg-border'
            }`}
          />
        ))}
      </div>

      {/* Step 1: Choose plant */}
      {step === 1 && (
        <div className="space-y-3">
          <p className="text-sm font-medium text-ink">באיזה צמח מדובר?</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {data.plants.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPlantId(p.id);
                  setStep(2);
                }}
                className="min-h-14 p-3.5 rounded-2xl bg-surface border border-border hover:border-primary/50 hover:bg-primary-soft/30 text-start flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
              >
                <PlantAvatar
                  plant={p}
                  className={
                    p.photo
                      ? 'w-10 h-10 rounded-xl border border-border bg-surface-muted text-2xl'
                      : 'text-2xl'
                  }
                />
                <div className="min-w-0">
                  <div className="font-bold text-ink truncate">
                    {p.name}
                    {p.nickname ? ` (${p.nickname})` : ''}
                  </div>
                  {p.latin && (
                    <div className="text-xs text-ink-muted truncate">
                      <bdi dir="ltr">{p.latin}</bdi>
                    </div>
                  )}
                </div>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setPlantId(null);
                setStep(2);
              }}
              className="min-h-14 p-3.5 rounded-2xl bg-surface-muted/70 border border-dashed border-border hover:border-primary/50 text-start flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span aria-hidden="true" className="text-2xl shrink-0">
                🌿
              </span>
              <div>
                <div className="font-bold text-ink">צמח אחר</div>
                <div className="text-xs text-ink-muted">לא נמצא ברשימה שלי</div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Select symptoms */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm font-medium text-ink">
              {chosenPlant
                ? `מה רואים על ${chosenPlant.emoji} ${chosenPlant.name}?`
                : 'מה הסימנים שרואים על הצמח?'}
            </p>
            <Badge tone="primary">נבחרו {selectedSymptoms.length}</Badge>
          </div>

          <div className="space-y-4">
            {SYMPTOMS.map((group) => (
              <div key={group.group} className="space-y-2">
                <h2 className="text-sm font-bold text-ink-muted">{group.title}</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {group.items.map((item) => {
                    const active = selectedSymptoms.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleSymptom(item.id)}
                        className={`min-h-20 p-3 rounded-2xl border text-start flex flex-col justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary ${
                          active
                            ? 'bg-primary-soft border-primary text-primary-ink shadow-2xs'
                            : 'bg-surface border-border text-ink hover:bg-surface-muted/60'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span aria-hidden="true" className="text-xl">
                            {item.emoji}
                          </span>
                          {active && <Check className="w-4 h-4 text-primary" aria-hidden="true" />}
                        </div>
                        <span className="text-sm font-medium leading-snug">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Button
              variant="primary"
              disabled={selectedSymptoms.length === 0}
              onClick={() => setStep(3)}
              className="w-full"
            >
              <Stethoscope className="w-4 h-4" aria-hidden="true" />
              הצגת אבחון ({selectedSymptoms.length})
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm font-medium text-ink">
              {chosenPlant ? `תוצאות עבור ${chosenPlant.emoji} ${chosenPlant.name}` : 'תוצאות האבחון'}
            </p>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              אבחון חדש
            </Button>
          </div>

          {foundPests.length > 0 && chosenPlant && (
            <Card className="bg-accent-soft/60 border-accent/30 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <Bug className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-bold text-accent-ink">
                    נמצא חשד ל{foundPests.map((p) => PESTS[p] ?? p).join(' ו')}
                  </p>
                  <p className="text-ink-muted text-sm mt-0.5">
                    מעקב מסודר מבודד את הצמח ומזכיר על כל סבב טיפול.
                  </p>
                </div>
              </div>
              <Button variant="accent" onClick={handleStartTreatmentClick} className="w-full">
                התחל סבב טיפול (4 סבבים כל 5 ימים)
              </Button>
            </Card>
          )}

          {results.length === 0 ? (
            <Card padded={false} className="p-6 text-center space-y-2">
              <p className="font-bold text-ink">אין מספיק סימנים לאבחון ברור</p>
              <p className="text-sm text-ink-muted">
                אפשר לחזור שלב אחד אחורה ולסמן סימנים נוספים על העלים או האדמה.
              </p>
            </Card>
          ) : (
            <div className="space-y-3.5">
              {results.map((r) => (
                <Card key={r.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-ink">{r.title}</h2>
                    <Badge tone={CONF_TONE[r.confidence] ?? 'neutral'} className="shrink-0">
                      {CONFIDENCE[r.confidence]}
                    </Badge>
                  </div>

                  <p className="text-sm text-ink-muted leading-relaxed">{r.about}</p>

                  {r.warnings.length > 0 && (
                    <div className="space-y-1.5">
                      {r.warnings.map((w, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 rounded-xl bg-danger-soft border border-danger/30 p-3 text-sm font-medium text-danger-ink"
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-ink">מה עושים עכשיו</h3>
                    <ol className="list-decimal list-inside space-y-1 text-sm text-ink">
                      {r.steps.map((s, i) => (
                        <li key={i} className="leading-relaxed">
                          {s}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {r.remedies.length > 0 && (
                    <div className="space-y-1.5 bg-bg rounded-xl p-3 border border-border/80">
                      <h3 className="text-sm font-bold text-primary-ink flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                        טיפול ביתי
                      </h3>
                      <ul className="space-y-1 text-sm text-ink-muted leading-relaxed">
                        {r.remedies.map((rem, i) => (
                          <li key={i}>• {rem}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {r.petSafety.length > 0 && (
                    <div className="space-y-1.5 bg-warn-soft/70 rounded-xl p-3 border border-warn/25">
                      <h3 className="text-sm font-bold text-warn-ink flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                        בטיחות למוצ׳י וצ׳ארלי
                      </h3>
                      <ul className="space-y-1 text-sm text-warn-ink leading-relaxed">
                        {r.petSafety.map((ps, i) => (
                          <li key={i}>• {ps}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {/* Mandatory disclaimer */}
          <div className="rounded-2xl bg-surface-muted border border-border p-3.5 text-sm text-ink-muted leading-relaxed">
            המידע כאן הוא הכוונה כללית לטיפול בצמחי בית ואינו מחליף ייעוץ מקצועי. אם יש חשש
            שמוצ׳י או צ׳ארלי אכלו או לעסו צמח רעיל, יש להתקשר לווטרינר מיד.
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmRestart)}
        title="הצמח כבר בטיפול פעיל"
        message={
          confirmRestart
            ? `ל-${chosenPlant?.name} כבר יש טיפול פעיל. התחלת טיפול חדש תאפס את ההתקדמות הנוכחית לסבב 1, ותכלול את כל המזיקים יחד: ${confirmRestart.names}.\nלהמשיך?`
            : ''
        }
        confirmLabel="התחלת טיפול חדש"
        danger
        onConfirm={() => {
          if (confirmRestart) launchTreatment(confirmRestart.pests);
        }}
        onClose={() => setConfirmRestart(null)}
      />
    </section>
  );
}
