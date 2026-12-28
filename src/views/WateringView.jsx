import { useMemo, useState } from 'react';
import {
  Droplets,
  Clock,
  AlertTriangle,
  Plane,
  Copy,
  Trash2,
  Bug,
  CheckCircle2,
} from 'lucide-react';
import { Badge, Button, Card, Field, Segmented, Sheet, inputClass, useToast } from '../components/ui.jsx';
import { PlantAvatar } from '../components/PlantAvatar.jsx';
import { update, useStore, useToday } from '../store.jsx';
import {
  newId,
  removeHistory,
  restorePlant,
  setTrip,
  snoozePlant,
  updatePlant,
  updateSettings,
  waterPlant,
} from '../logic/state.js';
import {
  currentSeason,
  needsAttention,
  sortByUrgency,
  waterAmount,
  wateringStatus,
} from '../logic/watering.js';
import { planTrip, tripError } from '../logic/vacation.js';
import { daysText, formatDate, formatShort } from '../logic/dates.js';
import { METHOD, PETS, SEASON } from '../data/labels.js';

const STATUS_TONE = {
  overdue: 'danger',
  today: 'warn',
  unknown: 'neutral',
  soon: 'warn',
  ok: 'safe',
};

function buildSitterText(plan, trip, plants, cupMl) {
  const lines = [];
  lines.push(`הוראות השקיה לצמחים (${formatDate(trip.from)} – ${formatDate(trip.to)})`);
  lines.push('');

  if (plan.sitter.length === 0) {
    lines.push('אין צורך בהשקיה במהלך החופשה.');
  } else {
    lines.push('צמחים שצריכים השקיה:');
    for (const item of plan.sitter) {
      const amt = waterAmount(item.plant, cupMl);
      const dates = item.visits.map(formatShort).join(', ');
      lines.push(
        `• ${item.plant.name}${item.plant.nickname ? ` (${item.plant.nickname})` : ''} – תאריכים: ${dates}`,
      );
      lines.push(`  כמות: ${amt.headline} (${amt.cups})`);
      lines.push(`  איך: ${amt.how}`);
      if (item.checkSoil) lines.push('  הערה: לבדוק קודם שהאדמה יבשה.');
    }
  }

  if (plan.treatments.length > 0) {
    lines.push('');
    lines.push('סבבי טיפול מזיקים שנופלים בזמן החופשה:');
    for (const t of plan.treatments) {
      lines.push(`• ${t.plant.name}: ${t.dates.map(formatShort).join(', ')}`);
    }
  }

  const toxicPlants = plants.filter((p) => p.toxic);
  if (toxicPlants.length > 0) {
    lines.push('');
    lines.push(
      `חשוב לבטיחות של ${PETS.dog} ו${PETS.cat}: הצמחים הבאים רעילים לחיות מחמד, לא להשאיר בהישג יד ולא להשאיר מים בצלוחית:`,
    );
    lines.push(toxicPlants.map((p) => p.name).join(', '));
  }

  return lines.join('\n');
}

export function WateringView() {
  const { data } = useStore();
  const today = useToday();
  const { showToast } = useToast();

  const [tripDraft, setTripDraft] = useState({
    from: data.trip?.from ?? '',
    to: data.trip?.to ?? '',
  });
  const [fallbackText, setFallbackText] = useState(null);

  const season = currentSeason(data.settings, today);
  const autoSeason = currentSeason({ seasonMode: 'auto' }, today);

  const groups = useMemo(() => {
    const sorted = sortByUrgency(data.plants, season, today);
    const now = [];
    const soon = [];
    const later = [];
    for (const plant of sorted) {
      const st = wateringStatus(plant, season, today);
      if (needsAttention(st.status)) now.push({ plant, st });
      else if (st.status === 'soon') soon.push({ plant, st });
      else later.push({ plant, st });
    }
    return [
      { key: 'now', title: 'צריך לבדוק או להשקות היום', items: now },
      { key: 'soon', title: 'בימים הקרובים', items: soon },
      { key: 'later', title: 'בהמשך', items: later },
    ];
  }, [data.plants, season, today]);

  const handleWater = (plant) => {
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

  const handleSnooze = (plant) => {
    const before = plant;
    update((s) => snoozePlant(s, plant.id, today));
    showToast(`ההשקיה של ${plant.name} נדחתה ביומיים`, {
      actionLabel: 'ביטול',
      onAction: () => update((s) => restorePlant(s, before)),
    });
  };

  const handleTripChange = (field, value) => {
    const next = { ...tripDraft, [field]: value };
    setTripDraft(next);
    if (next.from && next.to) {
      const err = tripError(next.from, next.to, today);
      if (!err) {
        update((s) => setTrip(s, { from: next.from, to: next.to }));
      }
    }
  };

  const handleClearTrip = () => {
    setTripDraft({ from: '', to: '' });
    update((s) => setTrip(s, null));
    showToast('מצב חופשה נוקה');
  };

  const hasDraftDates = Boolean(tripDraft.from || tripDraft.to);
  const currentTripErr = hasDraftDates ? tripError(tripDraft.from, tripDraft.to, today) : null;
  const activeTrip =
    data.trip && tripError(data.trip.from, data.trip.to, today) === null ? data.trip : null;

  const plan = useMemo(() => {
    if (!activeTrip) return null;
    return planTrip(data.plants, data.settings, activeTrip.from, activeTrip.to, today);
  }, [activeTrip, data.plants, data.settings, today]);

  const handleCopySitter = async () => {
    if (!plan || !activeTrip) return;
    const text = buildSitterText(plan, activeTrip, data.plants, data.settings.cupMl);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no-clipboard');
      await navigator.clipboard.writeText(text);
      showToast('ההוראות לשומר הועתקו ללוח');
    } catch {
      setFallbackText(text);
      showToast('לא ניתן להעתיק אוטומטית – אפשר להעתיק מהחלון שנפתח');
    }
  };

  return (
    <section className="space-y-5">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold text-ink">מנהל השקיות</h1>
        <Segmented
          ariaLabel="בחירת עונה להשקיה"
          value={data.settings.seasonMode}
          onChange={(seasonMode) => update((s) => updateSettings(s, { seasonMode }))}
          options={[
            { value: 'auto', label: `אוטומטי (עכשיו: ${SEASON[autoSeason]})` },
            { value: 'summer', label: 'קיץ' },
            { value: 'winter', label: 'חורף' },
          ]}
        />
      </div>

      {/* Watering Groups */}
      <div className="space-y-5">
        {groups.map(
          (group) =>
            group.items.length > 0 && (
              <div key={group.key} className="space-y-2.5">
                <h2 className="text-base font-bold text-ink flex items-center gap-2">
                  <span>{group.title}</span>
                  <Badge tone="neutral">{group.items.length}</Badge>
                </h2>

                <div className="space-y-3">
                  {group.items.map(({ plant, st }) => {
                    const amount = waterAmount(plant, data.settings.cupMl);
                    const showSnooze = needsAttention(st.status);
                    return (
                      <Card key={plant.id} className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PlantAvatar
                              plant={plant}
                              className={
                                plant.photo
                                  ? 'w-10 h-10 rounded-xl border border-border bg-surface-muted text-2xl'
                                  : 'text-2xl'
                              }
                            />
                            <div className="min-w-0">
                              <h3 className="text-base font-bold text-ink truncate">
                                {plant.name}
                                {plant.nickname ? ` (${plant.nickname})` : ''}
                              </h3>
                              <p className="text-xs text-ink-muted">{METHOD[plant.water.method]}</p>
                            </div>
                          </div>
                          <Badge tone={STATUS_TONE[st.status] ?? 'neutral'} className="shrink-0">
                            {st.label}
                          </Badge>
                        </div>

                        {st.status === 'unknown' && (
                          <p className="text-sm text-warn-ink bg-warn-soft/60 border border-warn/25 rounded-xl px-3 py-2">
                            לא ידוע מתי הושקה. לבדוק עם אצבע, ואם יבש להשקות.
                          </p>
                        )}

                        <div className="text-sm space-y-1">
                          <p className="font-semibold text-ink">
                            {amount.headline}
                            <span className="font-normal text-ink-muted"> ({amount.cups})</span>
                          </p>
                          <p className="text-ink-muted text-sm leading-relaxed">{amount.how}</p>
                        </div>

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

                        <div className="flex flex-wrap gap-2 pt-0.5">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleWater(plant)}
                            className="flex-1 min-w-36"
                          >
                            <Droplets className="w-4 h-4" aria-hidden="true" />
                            השקיתי עכשיו
                          </Button>
                          {showSnooze && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleSnooze(plant)}
                              className="flex-1 min-w-36"
                            >
                              <Clock className="w-4 h-4" aria-hidden="true" />
                              עדיין לח (+יומיים)
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ),
        )}
      </div>

      {/* Vacation Mode */}
      <Card className="space-y-4 border-primary/25">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <Plane className="w-5 h-5 text-primary" aria-hidden="true" />
            מצב חופשה
          </h2>
          {(hasDraftDates || data.trip) && (
            <Button variant="ghost" size="sm" onClick={handleClearTrip}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              ניקוי
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="תאריך יציאה" htmlFor="trip-from">
            <input
              id="trip-from"
              type="date"
              value={tripDraft.from}
              onChange={(e) => handleTripChange('from', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="תאריך חזרה" htmlFor="trip-to">
            <input
              id="trip-to"
              type="date"
              value={tripDraft.to}
              onChange={(e) => handleTripChange('to', e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        {currentTripErr && (
          <p role="alert" className="text-sm font-medium text-danger bg-danger-soft rounded-xl px-3 py-2">
            {currentTripErr}
          </p>
        )}

        {plan && activeTrip && (
          <div className="space-y-4 pt-1 border-t border-border">
            <div className="flex items-center justify-between flex-wrap gap-2 text-sm">
              <span className="text-ink-muted">
                תכנון ל-<bdi>{formatDate(activeTrip.from)} – {formatDate(activeTrip.to)}</bdi> ({daysText(plan.days)})
              </span>
              <Button variant="accent" size="sm" onClick={handleCopySitter}>
                <Copy className="w-4 h-4" aria-hidden="true" />
                העתקת הוראות לשומר
              </Button>
            </div>

            {plan.before.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-ink">להשקות ביום היציאה</h3>
                <ul className="space-y-1.5">
                  {plan.before.map((item) => {
                    const amt = waterAmount(item.plant, data.settings.cupMl);
                    return (
                      <li
                        key={item.plant.id}
                        className="rounded-xl bg-bg border border-border/80 px-3 py-2 text-sm flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-ink">
                            {item.plant.emoji} {item.plant.name}
                          </span>
                          <span className="text-sm text-ink-muted">{amt.headline}</span>
                        </div>
                        {item.checkSoil && (
                          <span className="text-sm text-warn-ink">לבדוק קודם שהאדמה יבשה</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {plan.sitter.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-ink">צריך עזרה של חבר או פט-סיטר</h3>
                <ul className="space-y-2">
                  {plan.sitter.map((item) => {
                    const amt = waterAmount(item.plant, data.settings.cupMl);
                    return (
                      <li
                        key={item.plant.id}
                        className="rounded-xl bg-warn-soft/50 border border-warn/25 px-3 py-2.5 text-sm space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-bold text-ink">
                            {item.plant.emoji} {item.plant.name}
                          </span>
                          <Badge tone="warn">
                            <bdi>{item.visits.map(formatShort).join(', ')}</bdi>
                          </Badge>
                        </div>
                        <p className="text-sm text-ink-muted">
                          {amt.headline} ({amt.cups})
                        </p>
                        {item.checkSoil && (
                          <p className="text-sm text-warn-ink font-medium">לבדוק קודם שהאדמה יבשה</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {plan.safe.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-safe" aria-hidden="true" />
                  אפשר לחכות
                </h3>
                <ul className="space-y-1.5">
                  {plan.safe.map((item) => (
                    <li
                      key={item.plant.id}
                      className="rounded-xl bg-safe-soft/50 border border-safe/20 px-3 py-2 text-sm flex items-center justify-between gap-2"
                    >
                      <span className="text-ink">
                        {item.plant.emoji} {item.plant.name}
                      </span>
                      {item.waterOnReturn && <Badge tone="primary">להשקות כשחוזרים</Badge>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {plan.treatments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <Bug className="w-4 h-4 text-accent" aria-hidden="true" />
                  סבבי טיפול במהלך החופשה
                </h3>
                <ul className="space-y-1.5">
                  {plan.treatments.map(({ plant, dates }) => (
                    <li
                      key={plant.id}
                      className="rounded-xl bg-accent-soft/60 border border-accent/25 px-3 py-2 text-sm flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-ink">
                        {plant.emoji} {plant.name}
                      </span>
                      <Badge tone="accent">
                        <bdi>{dates.map(formatShort).join(', ')}</bdi>
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Card>

      <Sheet
        open={Boolean(fallbackText)}
        onClose={() => setFallbackText(null)}
        title="הוראות לשומר"
        subtitle="סמנו והעתיקו את הטקסט"
      >
        <textarea
          readOnly
          rows={12}
          value={fallbackText ?? ''}
          onFocus={(e) => e.target.select()}
          className={`${inputClass} min-h-60 font-normal text-sm leading-relaxed`}
        />
      </Sheet>
    </section>
  );
}
