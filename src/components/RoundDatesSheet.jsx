import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button, Field, Sheet, inputClass } from './ui.jsx';
import { update } from '../store.jsx';
import { checkRoundDate, setRoundDate } from '../logic/state.js';
import { treatmentStatus } from '../logic/treatment.js';
import { formatDate, relativeDay } from '../logic/dates.js';

const ERROR_TEXT = {
  future: 'אי אפשר לבחור תאריך עתידי. לא נשמר.',
  beforePrevious: 'התאריך מוקדם מהסבב הקודם. לא נשמר.',
  afterNext: 'התאריך מאוחר מהסבב הבא. לא נשמר.',
};

export function RoundDatesSheet({ open, onClose, plant, today }) {
  const [drafts, setDrafts] = useState({});

  const treatment = plant?.treatment ?? null;
  const ts = treatmentStatus(treatment, today);
  if (!plant || !treatment || !ts) return null;

  const handleClose = () => {
    setDrafts({});
    onClose();
  };

  const handleDateChange = (index, value) => {
    const status = checkRoundDate(treatment, index, value, today);
    if (status === 'ok') {
      update((s) => setRoundDate(s, plant.id, index, value));
      setDrafts({});
    } else {
      setDrafts((prev) => ({ ...prev, [index]: { value } }));
    }
  };

  const handleUnmark = (index) => {
    update((s) => setRoundDate(s, plant.id, index, null));
    setDrafts({});
  };

  const editableRounds = treatment.rounds.slice(0, treatment.totalRounds - 1);

  return (
    <Sheet
      open={open}
      onClose={handleClose}
      title="תאריכי הסבבים"
      subtitle={`${plant.emoji} ${plant.name}`}
      footer={
        <Button variant="primary" onClick={handleClose} className="w-full">
          סיום
        </Button>
      }
    >
      <p className="text-sm text-ink-muted leading-relaxed">
        בוחרים מתי נעשה כל סבב, והתאריך נשמר מיד. אפשר להתחיל מהסבב האחרון שעשית: הסבבים שלפניו
        יתמלאו לפי מרווח של {treatment.intervalDays} ימים, ואפשר לתקן אותם.
      </p>

      <div className="space-y-3">
        {editableRounds.map((round, i) => {
          const saved = round.completedOn ?? '';
          const hasDraft = Object.hasOwn(drafts, i);
          const inputValue = hasDraft ? drafts[i].value : saved;
          const status = hasDraft
            ? checkRoundDate(treatment, i, drafts[i].value, today)
            : saved
              ? 'saved'
              : 'incomplete';
          const isError = Object.hasOwn(ERROR_TEXT, status);
          const canUnmark = Boolean(saved) && !treatment.rounds[i + 1]?.completedOn;
          const inputId = `round-date-${plant.id}-${i}`;

          return (
            <div
              key={i}
              className="rounded-xl bg-surface border border-border p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={inputId} className="text-sm font-bold text-ink">
                  סבב {i + 1}
                </label>
                {canUnmark && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleUnmark(i)}
                    className="shrink-0"
                  >
                    ביטול הסימון
                  </Button>
                )}
              </div>

              <Field htmlFor={inputId}>
                <input
                  id={inputId}
                  type="date"
                  max={today}
                  value={inputValue}
                  aria-invalid={isError || undefined}
                  onChange={(e) => handleDateChange(i, e.target.value)}
                  className={inputClass}
                />
              </Field>

              <p
                role="status"
                className={`text-sm leading-snug ${
                  status === 'saved'
                    ? 'text-safe-ink font-medium'
                    : isError
                      ? 'text-danger font-medium'
                      : 'text-ink-muted'
                }`}
              >
                {status === 'saved' ? (
                  <>
                    <Check
                      className="w-4 h-4 text-safe inline-block align-text-bottom me-1"
                      aria-hidden="true"
                    />
                    נשמר: <bdi>{formatDate(saved)}</bdi>
                  </>
                ) : isError ? (
                  ERROR_TEXT[status]
                ) : saved ? (
                  <>
                    עדיין שמור: <bdi>{formatDate(saved)}</bdi>
                  </>
                ) : (
                  'עוד לא סומן'
                )}
              </p>
            </div>
          );
        })}

        <p className="text-sm text-ink-muted px-1">
          סבב {treatment.totalRounds}: מסיימים בכפתור ״סיום הסבב האחרון״ במסך הטיפולים.
        </p>
      </div>

      <div className="rounded-xl bg-primary-soft border border-primary/20 p-3 text-sm font-medium text-primary-ink">
        הסבב הבא: סבב {ts.index + 1}, ב-<bdi>{formatDate(ts.due)}</bdi> ({relativeDay(ts.due, today)})
      </div>
    </Sheet>
  );
}
