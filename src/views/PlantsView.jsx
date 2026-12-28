import { useMemo, useState } from 'react';
import { Plus, Sprout } from 'lucide-react';
import { Button, EmptyState, useToast } from '../components/ui.jsx';
import { PlantCard } from '../components/PlantCard.jsx';
import { PlantSheet } from '../components/PlantSheet.jsx';
import { PlantForm } from '../components/PlantForm.jsx';
import { update, useStore, useToday } from '../store.jsx';
import { newId, removeHistory, updatePlant, waterPlant } from '../logic/state.js';
import { currentSeason, needsAttention, sortByUrgency, wateringStatus } from '../logic/watering.js';

export function PlantsView({ onDiagnose }) {
  const { data } = useStore();
  const today = useToday();
  const { showToast } = useToast();

  const [selectedId, setSelectedId] = useState(null);
  const [formState, setFormState] = useState({ open: false, plant: null });

  const season = currentSeason(data.settings, today);
  const spotMap = useMemo(() => new Map(data.spots.map((s) => [s.id, s.name])), [data.spots]);
  const sorted = useMemo(() => sortByUrgency(data.plants, season, today), [data.plants, season, today]);

  const attentionCount = useMemo(
    () => data.plants.filter((p) => needsAttention(wateringStatus(p, season, today).status)).length,
    [data.plants, season, today],
  );
  const treatingCount = useMemo(() => data.plants.filter((p) => Boolean(p.treatment)).length, [data.plants]);

  const selectedPlant = selectedId ? data.plants.find((p) => p.id === selectedId) ?? null : null;

  const handleQuickWater = (plant) => {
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

  const summaryParts = [];
  if (attentionCount === 0) summaryParts.push('כל הצמחים מושקים');
  else if (attentionCount === 1) summaryParts.push('צמח אחד צריך מים או בדיקה');
  else summaryParts.push(`${attentionCount} צמחים צריכים מים או בדיקה`);

  if (treatingCount === 1) summaryParts.push('צמח אחד בטיפול');
  else if (treatingCount > 1) summaryParts.push(`${treatingCount} צמחים בטיפול`);

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-ink">הצמחים שלי</h1>
          <div className="text-sm text-ink-muted mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
            {summaryParts.map((part, i) => (
              <span key={i} className="whitespace-nowrap">
                {part}
              </span>
            ))}
          </div>
        </div>
        <Button
          variant="primary"
          onClick={() => setFormState({ open: true, plant: null })}
          className="shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          הוספת צמח
        </Button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="עדיין אין צמחים ברשימה"
          description="אפשר להוסיף צמח מהקטלוג או להזין פרטים ידנית."
          action={
            <Button variant="primary" onClick={() => setFormState({ open: true, plant: null })}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              הוספת צמח ראשון
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {sorted.map((plant) => (
            <PlantCard
              key={plant.id}
              plant={plant}
              spotName={plant.spotId ? spotMap.get(plant.spotId) : null}
              season={season}
              cupMl={data.settings.cupMl}
              today={today}
              onOpen={(p) => setSelectedId(p.id)}
              onWater={handleQuickWater}
            />
          ))}
        </div>
      )}

      <PlantSheet
        key={selectedId ?? 'none'}
        open={Boolean(selectedPlant)}
        plant={selectedPlant}
        spots={data.spots}
        settings={data.settings}
        today={today}
        onClose={() => setSelectedId(null)}
        onEdit={(p) => {
          setSelectedId(null);
          setFormState({ open: true, plant: p });
        }}
        onDiagnose={onDiagnose}
      />

      {formState.open && (
        <PlantForm
          key={formState.plant ? formState.plant.id : 'new'}
          open={formState.open}
          plant={formState.plant}
          spots={data.spots}
          onClose={() => setFormState({ open: false, plant: null })}
        />
      )}
    </section>
  );
}
