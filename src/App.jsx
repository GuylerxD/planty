import { useEffect, useMemo, useState } from 'react';
import {
  Sprout,
  Droplets,
  MapPin,
  Stethoscope,
  Bug,
  Settings,
  AlertTriangle,
  Download,
  Upload,
  Trash2,
} from 'lucide-react';
import { Button, ConfirmDialog, ToastProvider, useToast } from './components/ui.jsx';
import { PlantsView } from './views/PlantsView.jsx';
import { WateringView } from './views/WateringView.jsx';
import { PlacementView } from './views/PlacementView.jsx';
import { DiagnoseView } from './views/DiagnoseView.jsx';
import { TreatmentsView } from './views/TreatmentsView.jsx';
import { SettingsView } from './views/SettingsView.jsx';
import {
  dismissCorrupt,
  downloadCorrupt,
  exportBackup,
  useStore,
  useToday,
} from './store.jsx';
import { currentSeason, needsAttention, wateringStatus } from './logic/watering.js';
import { treatmentStatus } from './logic/treatment.js';

const VALID_TABS = new Set(['plants', 'water', 'place', 'diagnose', 'treat', 'settings']);

function readHashTab() {
  const raw = window.location.hash.replace(/^#/, '');
  return VALID_TABS.has(raw) ? raw : 'plants';
}

function navigateTab(tab) {
  const target = `#${tab}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

const NAV_ITEMS = [
  { id: 'plants', label: 'צמחים', icon: Sprout },
  { id: 'water', label: 'השקיה', icon: Droplets },
  { id: 'place', label: 'מיקום', icon: MapPin },
  { id: 'diagnose', label: 'אבחון', icon: Stethoscope },
  { id: 'treat', label: 'טיפולים', icon: Bug },
];

function AppShell() {
  const { data, saveFailed, corrupt } = useStore();
  const today = useToday();
  const { showToast } = useToast();

  const [tab, setTab] = useState(readHashTab);
  const [diagnosePrefill, setDiagnosePrefill] = useState({ plantId: null, seq: 0 });
  const [confirmDismissCorrupt, setConfirmDismissCorrupt] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      const next = readHashTab();
      setTab(next);
      if (next !== 'diagnose') {
        setDiagnosePrefill((prev) => (prev.plantId ? { plantId: null, seq: prev.seq + 1 } : prev));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const season = currentSeason(data.settings, today);

  const waterBadge = useMemo(
    () => data.plants.filter((p) => needsAttention(wateringStatus(p, season, today).status)).length,
    [data.plants, season, today],
  );

  const treatBadge = useMemo(
    () =>
      data.plants.filter((p) => {
        const ts = treatmentStatus(p.treatment, today);
        return Boolean(ts && ts.ready);
      }).length,
    [data.plants, today],
  );

  const badges = { water: waterBadge, treat: treatBadge };

  const handleOpenDiagnoseForPlant = (plantId) => {
    setDiagnosePrefill({ plantId, seq: Date.now() });
    navigateTab('diagnose');
  };

  const handleGoTab = (nextTab) => {
    if (nextTab === tab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextTab === 'diagnose') {
      setDiagnosePrefill((prev) => ({ plantId: null, seq: prev.seq + 1 }));
    }
    navigateTab(nextTab);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-bg text-ink">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-bg/92 backdrop-blur-sm border-b border-border/80">
        <div className="max-w-[960px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleGoTab('plants')}
            className="min-h-11 flex items-center gap-2 font-bold text-base text-primary-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-primary rounded-xl px-1"
          >
            <span aria-hidden="true" className="text-xl leading-none">
              🪴
            </span>
            <span>Planty</span>
          </button>

          <Button
            variant={tab === 'settings' ? 'secondary' : 'ghost'}
            size="icon"
            aria-label="הגדרות"
            aria-current={tab === 'settings' ? 'page' : undefined}
            onClick={() => handleGoTab('settings')}
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Banners & Main content */}
      <main className="flex-1 w-full max-w-[960px] mx-auto px-4 pt-4 pb-safe-nav space-y-4">
        {saveFailed && (
          <div
            role="alert"
            className="rounded-2xl bg-danger-soft border border-danger/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-danger-ink"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-danger" aria-hidden="true" />
              <span className="font-medium">השמירה נכשלה. כדאי לייצא גיבוי עכשיו.</span>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                exportBackup();
                showToast('קובץ הגיבוי הורד');
              }}
              className="shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              ייצוא גיבוי
            </Button>
          </div>
        )}

        {corrupt && (
          <div
            role="alert"
            className="rounded-2xl bg-warn-soft border border-warn/35 p-4 space-y-3 text-sm text-warn-ink"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-warn" aria-hidden="true" />
              <div>
                <p className="font-bold">הנתונים השמורים לא נקראו כראוי</p>
                <p className="mt-0.5 text-sm leading-relaxed">
                  שמרנו עותק שלהם בצד וטענו נתוני ברירת מחדל. אפשר להוריד את העותק הפגום, לייבא
                  גיבוי תקין, או למחוק את העותק.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={downloadCorrupt}>
                <Download className="w-4 h-4" aria-hidden="true" />
                הורדת העותק
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleGoTab('settings')}>
                <Upload className="w-4 h-4" aria-hidden="true" />
                ייבוא גיבוי
              </Button>
              <Button
                variant="dangerSoft"
                size="sm"
                onClick={() => setConfirmDismissCorrupt(true)}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                מחיקת העותק
              </Button>
            </div>
          </div>
        )}

        {tab === 'plants' && <PlantsView onDiagnose={handleOpenDiagnoseForPlant} />}
        {tab === 'water' && <WateringView />}
        {tab === 'place' && <PlacementView />}
        {tab === 'diagnose' && (
          <DiagnoseView
            key={diagnosePrefill.seq}
            initialPlantId={diagnosePrefill.plantId}
            onGoTreat={() => handleGoTab('treat')}
          />
        )}
        {tab === 'treat' && <TreatmentsView onGoDiagnose={() => handleGoTab('diagnose')} />}
        {tab === 'settings' && <SettingsView />}
      </main>

      {/* Bottom Navigation */}
      <nav
        aria-label="ניווט ראשי"
        className="fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border pb-safe"
      >
        <div className="max-w-[960px] mx-auto grid grid-cols-5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            const count = badges[id] ?? 0;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleGoTab(id)}
                className={`relative min-h-14 py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary ${
                  active ? 'text-primary font-bold' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span className="relative inline-flex items-center justify-center mt-0.5">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  {count > 0 && (
                    <span
                      aria-label={`${count} דורשים תשומת לב`}
                      className="absolute -top-2 -end-3.5 min-w-4.5 h-4.5 px-1 rounded-full bg-accent text-white text-[11px] font-bold flex items-center justify-center leading-none"
                    >
                      {count}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ConfirmDialog
        open={confirmDismissCorrupt}
        title="מחיקת העותק הפגום"
        message="למחוק לצמיתות את העותק של הנתונים הפגומים ולהסתיר את ההודעה?"
        confirmLabel="מחיקה"
        danger
        onConfirm={() => {
          dismissCorrupt();
          showToast('העותק הפגום נמחק');
        }}
        onClose={() => setConfirmDismissCorrupt(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}
