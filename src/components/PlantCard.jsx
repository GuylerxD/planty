import { Droplets, MapPin, ShieldAlert, ShieldCheck, Bug, AlertTriangle } from 'lucide-react';
import { Badge, Button, Card } from './ui.jsx';
import { PlantAvatar } from './PlantAvatar.jsx';
import { waterAmount, wateringStatus } from '../logic/watering.js';
import { treatmentStatus } from '../logic/treatment.js';

const STATUS_TONE = {
  overdue: 'danger',
  today: 'warn',
  unknown: 'neutral',
  soon: 'warn',
  ok: 'safe',
};

export function PlantCard({ plant, spotName, season, cupMl, today, onOpen, onWater }) {
  const st = wateringStatus(plant, season, today);
  const amount = waterAmount(plant, cupMl);
  const treat = treatmentStatus(plant.treatment, today);

  return (
    <Card
      padded={false}
      className="overflow-hidden flex flex-col justify-between transition-colors hover:border-primary/40"
    >
      <button
        type="button"
        onClick={() => onOpen(plant)}
        className="w-full text-start p-4 pb-3 flex flex-col gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary rounded-t-2xl"
      >
        <div className="flex items-start gap-3">
          <PlantAvatar
            plant={plant}
            className={
              plant.photo
                ? 'w-20 h-20 rounded-2xl border border-border bg-primary-soft/80 text-2xl'
                : 'w-13 h-13 rounded-2xl bg-primary-soft/80 border border-primary/15 text-2xl'
            }
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <h3 className="text-base font-bold text-ink truncate">{plant.name}</h3>
              {plant.nickname && (
                <span className="text-sm text-ink-muted truncate">({plant.nickname})</span>
              )}
            </div>
            {plant.latin && (
              <p className="text-xs text-ink-muted truncate">
                <bdi dir="ltr">{plant.latin}</bdi>
              </p>
            )}
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{spotName ?? 'מיקום לא הוגדר'}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge tone={STATUS_TONE[st.status] ?? 'neutral'}>
            <Droplets className="w-3 h-3" aria-hidden="true" />
            {st.label}
          </Badge>

          {plant.toxic ? (
            <Badge tone="danger">
              <ShieldAlert className="w-3 h-3" aria-hidden="true" />
              רעיל לכלבים וחתולים
            </Badge>
          ) : (
            <Badge tone="safe">
              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
              בטוח לבעלי חיים
            </Badge>
          )}

          {plant.isolated && (
            <Badge tone="warn">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              בבידוד
            </Badge>
          )}

          {treat && (
            <Badge tone="accent">
              <Bug className="w-3 h-3" aria-hidden="true" />
              {`בטיפול מזיקים · סבב ${treat.index + 1}/${treat.totalRounds}`}
            </Badge>
          )}
        </div>

        <p className="text-sm text-ink-muted leading-relaxed">
          <span className="font-medium text-ink">{amount.headline}</span>
          {' · '}
          {amount.cups}
        </p>
      </button>

      <div className="px-4 pb-3 pt-2 border-t border-border/70 bg-bg/40">
        <Button
          variant="primary"
          size="sm"
          onClick={() => onWater(plant)}
          className="w-full"
        >
          <Droplets className="w-4 h-4" aria-hidden="true" />
          השקיתי עכשיו
        </Button>
      </div>
    </Card>
  );
}
