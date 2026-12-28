import { useState } from 'react';
import { Calendar, Check, CheckCircle2, Circle, XCircle, Bug } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, Field, inputClass } from './ui.jsx';
import { RoundDatesSheet } from './RoundDatesSheet.jsx';
import { update } from '../store.jsx';
import { toggleStep } from '../logic/state.js';
import { treatmentStatus } from '../logic/treatment.js';
import { addDays, formatDate, formatShort, relativeDay } from '../logic/dates.js';
import { PESTS } from '../data/labels.js';

export function TreatmentCard({ plant, today, onCompleteRound, onStopTreatment }) {
  const [confirmComplete, setConfirmComplete] = useState(null);
  const [confirmStop, setConfirmStop] = useState(false);
  const [datesOpen, setDatesOpen] = useState(false);

  const treatment = plant.treatment;
  const ts = treatmentStatus(treatment, today);
  if (!treatment || !ts) return null;

  const currentRound = treatment.rounds[ts.index];
  const allChecked = ts.doneSteps === ts.steps.length;

  const dueLabel =
    ts.days < 0 ? `באיחור (${relativeDay(ts.due, today)})` : ts.days === 0 ? 'היום' : relativeDay(ts.due, today);
  const dueTone = ts.days < 0 ? 'danger' : ts.days === 0 ? 'warn' : 'safe';

  const handleStartDateChange = (newStart) => {
    if (!newStart) return;
    update((s) => ({
      ...s,
      plants: s.plants.map((p) =>
        p.id === plant.id && p.treatment
          ? { ...p, treatment: { ...p.treatment, startDate: newStart } }
          : p,
      ),
    }));
  };

  const requestComplete = () => {
    const reasons = [];
    if (!allChecked) {
      reasons.push(`סומנו ${ts.doneSteps} מתוך ${ts.steps.length} שלבים בסבב הזה.`);
    }
    if (!ts.ready) {
      reasons.push(`הסבב מתוכנן לתאריך ${formatDate(ts.due)} (${relativeDay(ts.due, today)}).`);
    }
    if (reasons.length > 0) {
      setConfirmComplete(`${reasons.join('\n')}\nלסיים את הסבב בכל זאת?`);
    } else {
      onCompleteRound(plant);
    }
  };

  const getRoundDateLabel = (idx) => {
    const r = treatment.rounds[idx];
    if (r.completedOn) return formatShort(r.completedOn);
    if (idx === ts.index) return formatShort(ts.due);
    const est = addDays(ts.due, (idx - ts.index) * treatment.intervalDays);
    return `~${formatShort(est)}`;
  };

  return (
    <>
      <Card className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="w-11 h-11 rounded-2xl bg-accent-soft border border-accent/20 flex items-center justify-center text-xl shrink-0"
            >
              {plant.emoji}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-ink truncate">
                {plant.name}
                {plant.nickname ? ` (${plant.nickname})` : ''}
              </h3>
              <div className="flex flex-wrap gap-1 mt-1">
                {treatment.pests.map((p) => (
                  <Badge key={p} tone="accent">
                    <Bug className="w-3 h-3" aria-hidden="true" />
                    {PESTS[p] ?? p}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <Badge tone={dueTone} className="shrink-0">
            {dueLabel}
          </Badge>
        </div>

        {/* 4-round timeline */}
        <div className="grid grid-cols-4 gap-1.5" aria-label="התקדמות סבבי טיפול">
          {treatment.rounds.map((r, idx) => {
            const done = Boolean(r.completedOn);
            const active = idx === ts.index;
            return (
              <div
                key={idx}
                className={`rounded-xl p-2 text-center border text-xs ${
                  done
                    ? 'bg-safe-soft border-safe/25 text-safe-ink'
                    : active
                      ? 'bg-primary-soft border-primary/40 text-primary-ink font-bold'
                      : 'bg-bg border-border text-ink-muted'
                }`}
              >
                <div className="flex items-center justify-center gap-1">
                  {done && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>סבב {idx + 1}</span>
                </div>
                <div className="text-[11px] opacity-85 mt-0.5">
                  <bdi>{getRoundDateLabel(idx)}</bdi>
                </div>
              </div>
            );
          })}
        </div>

        <Button variant="outline" onClick={() => setDatesOpen(true)} className="w-full">
          <Calendar className="w-4 h-4" aria-hidden="true" />
          כבר עשית סבבים? עדכון תאריכים
        </Button>

        {/* Next round due info + editable start date on round 1 */}
        <div className="rounded-xl bg-bg border border-border/80 p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium text-ink">
              סבב {ts.index + 1} מתוך {ts.totalRounds}
            </span>
            <span className="text-ink-muted">
              יעד: <bdi>{formatDate(ts.due)}</bdi>
            </span>
          </div>

          {ts.index === 0 && (
            <Field label="תאריך התחלת הטיפול (ניתן לעריכה)" htmlFor={`treat-start-${plant.id}`}>
              <input
                id={`treat-start-${plant.id}`}
                type="date"
                value={treatment.startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className={inputClass}
              />
            </Field>
          )}
        </div>

        {/* Checklist */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>רשימת שלבים לסבב</span>
            <span>
              {ts.doneSteps}/{ts.steps.length} הושלמו
            </span>
          </div>
          <ul className="space-y-1.5">
            {ts.steps.map((step) => {
              const checked = Boolean(currentRound.checks[step.id]);
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    aria-pressed={checked}
                    onClick={() => update((s) => toggleStep(s, plant.id, ts.index, step.id))}
                    className={`w-full text-start min-h-11 p-3 rounded-xl border flex items-start gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${
                      checked
                        ? 'bg-safe-soft/60 border-safe/25'
                        : 'bg-surface border-border hover:bg-surface-muted/60'
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-safe shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <Circle className="w-5 h-5 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div className={`text-sm font-medium ${checked ? 'line-through text-ink-muted' : 'text-ink'}`}>
                        {step.title}
                      </div>
                      <p className="text-sm text-ink-muted mt-0.5 leading-relaxed">{step.text}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <Button variant="primary" onClick={requestComplete} className="flex-1">
            <Check className="w-4 h-4" aria-hidden="true" />
            {ts.index + 1 === ts.totalRounds ? 'סיום הסבב האחרון' : `סיום סבב ${ts.index + 1}`}
          </Button>
          <Button variant="dangerSoft" onClick={() => setConfirmStop(true)}>
            <XCircle className="w-4 h-4" aria-hidden="true" />
            הפסקת טיפול
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(confirmComplete)}
        title="סיום הסבב"
        message={confirmComplete ?? ''}
        confirmLabel="סיום הסבב"
        onConfirm={() => onCompleteRound(plant)}
        onClose={() => setConfirmComplete(null)}
      />

      <ConfirmDialog
        open={confirmStop}
        title="הפסקת טיפול"
        message={`להפסיק את הטיפול ב-${plant.name}? ההתקדמות בסבבים תימחק, אבל יישמר תיעוד בהיסטוריה.`}
        confirmLabel="הפסקת טיפול"
        danger
        onConfirm={() => onStopTreatment(plant)}
        onClose={() => setConfirmStop(false)}
      />

      <RoundDatesSheet
        open={datesOpen}
        onClose={() => setDatesOpen(false)}
        plant={plant}
        today={today}
      />
    </>
  );
}
