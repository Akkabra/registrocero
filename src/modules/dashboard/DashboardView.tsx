import { FolderPlus, Plus, Timer } from 'lucide-react';
import { FormattedDateInfo } from '../../hooks/useCurrentDate';
import {
  ArchiveAssetItem,
  DashboardSnapshot,
  ModuleId,
  ProjectSummary,
} from '../../types/system';
import { ActiveProjectsWidget } from './ActiveProjectsWidget';
import { DailyThoughtCard } from './DailyThoughtCard';
import { GoalsProgressWidget } from './GoalsProgressWidget';
import { HabitSummaryWidget } from './HabitSummaryWidget';
import { InboxCapture } from './InboxCapture';
import { RecentEntriesWidget } from './RecentEntriesWidget';
import { SystemStatePanel } from './SystemStatePanel';

interface DashboardViewProps {
  userName: string;
  dateInfo: FormattedDateInfo;
  snapshot: DashboardSnapshot;
  loadingData: boolean;
  isDemoMode: boolean;
  onToggleDemoMode: (useDemo: boolean) => void;
  onSaveDailyThought: (thought: string) => void;
  onToggleHabit: (habitId: string) => void;
  onCaptureClip: (asset: ArchiveAssetItem) => Promise<void>;
  onOpenCreateEntry: () => void;
  onOpenCreateProject: () => void;
  onStartFocusForProject: (project: ProjectSummary) => void;
  onNavigate: (module: ModuleId) => void;
}

export function DashboardView({
  userName,
  dateInfo,
  snapshot,
  loadingData,
  isDemoMode,
  onToggleDemoMode,
  onSaveDailyThought,
  onToggleHabit,
  onCaptureClip,
  onOpenCreateEntry,
  onOpenCreateProject,
  onStartFocusForProject,
  onNavigate,
}: DashboardViewProps) {
  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera editorial abierta sobre el lienzo negro */}
      <header
        aria-label="Bienvenida y accesos rápidos"
        className="pb-6 border-b border-[#F2F0E9]/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-xs text-[#777777] tabular-nums">
            {dateInfo.fullDate} · {dateInfo.timeShort}
          </p>
          <h2 className="font-sans text-2xl sm:text-3xl font-semibold text-[#F2F0E9] tracking-tight text-balance">
            {dateInfo.greeting}, {userName}.
          </h2>
          <p className="text-xs sm:text-sm text-[#777777] leading-relaxed">
            {loadingData
              ? 'Sincronizando archivo privado...'
              : 'Dejar de perseguir. Empezar a observar.'}
          </p>
        </div>

        {/* Selector de origen + acciones rápidas con un único CTA primario dominante */}
        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenCreateEntry}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F2F0E9]"
            >
              <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>Nuevo registro</span>
            </button>

            <button
              type="button"
              onClick={onOpenCreateProject}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] border border-[#F2F0E9]/15 bg-[#111111] text-[#F2F0E9] text-xs font-medium hover:border-[#F5C400] hover:text-[#F5C400] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5C400]"
            >
              <FolderPlus className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} />
              <span>Proyecto</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('enfoque')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] border border-[#F2F0E9]/15 bg-[#111111] text-[#F2F0E9] text-xs font-medium hover:border-[#F5C400] hover:text-[#F5C400] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5C400]"
            >
              <Timer className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} />
              <span>Enfoque</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="Origen de datos del tablero"
            className="inline-flex items-center p-1 bg-[#111111] border border-[#F2F0E9]/10 self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => onToggleDemoMode(false)}
              className={`px-3 py-1 text-[11px] font-mono transition-colors whitespace-nowrap ${
                !isDemoMode
                  ? 'bg-[#1D1D1D] text-[#F2F0E9] border border-[#F2F0E9]/20'
                  : 'text-[#777777] hover:text-[#F2F0E9]'
              }`}
            >
              Mi archivo
            </button>
            <button
              type="button"
              onClick={() => onToggleDemoMode(true)}
              className={`px-3 py-1 text-[11px] font-mono transition-colors whitespace-nowrap ${
                isDemoMode
                  ? 'bg-[#1D1D1D] text-[#F5C400] border border-[#F5C400]/30'
                  : 'text-[#777777] hover:text-[#F2F0E9]'
              }`}
            >
              Datos demo
            </button>
          </div>
        </div>
      </header>

      {/* Aviso transparente en modo demostración */}
      {isDemoMode && (
        <div className="px-4 py-2.5 border border-[#F5C400]/25 bg-[#12110C] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <span className="text-[#F2F0E9]/90">
            <span className="text-[#F5C400]">MODO DEMOSTRACIÓN:</span> Visualizando
            ejemplos iniciales. Cambia a «Mi archivo» para trabajar con tus datos
            privados en Firestore.
          </span>
          <button
            type="button"
            onClick={() => onToggleDemoMode(false)}
            className="text-[#F5C400] hover:underline whitespace-nowrap"
          >
            Ir a mi archivo →
          </button>
        </div>
      )}

      {/* Franja de indicadores interactivos en línea */}
      <SystemStatePanel
        snapshot={snapshot}
        loadingData={loadingData}
        onNavigate={onNavigate}
      />

      {/* Inbox de Captura rápida hacia Clips de Laboratorio */}
      <InboxCapture
        episodes={snapshot.episodes}
        onCaptureClip={onCaptureClip}
        onOpenLaboratorio={() => onNavigate('laboratorio')}
      />

      {/* Bloque principal asimétrico: Pensamiento + Pulso Creativo (7) / Hábitos (5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7">
          <DailyThoughtCard
            thought={snapshot.dailyThought}
            updatedAt={snapshot.dailyThoughtUpdatedAt}
            isDemoMode={isDemoMode}
            episodes={snapshot.episodes}
            metricLogs={snapshot.metricLogs}
            onSaveThought={onSaveDailyThought}
            onNavigate={onNavigate}
          />
        </div>
        <div className="xl:col-span-5">
          <HabitSummaryWidget
            habits={snapshot.habits}
            onToggleHabit={onToggleHabit}
            onOpenMetrics={() => onNavigate('metricas')}
          />
        </div>
      </div>

      {/* Bloque operativo asimétrico: Últimos registros (7) / Proyectos activos (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7">
          <RecentEntriesWidget
            entries={snapshot.entries}
            loadingData={loadingData}
            onCreateEntry={onOpenCreateEntry}
            onOpenJournal={() => onNavigate('diario')}
          />
        </div>
        <div className="lg:col-span-5">
          <ActiveProjectsWidget
            projects={snapshot.projects}
            onCreateProject={onOpenCreateProject}
            onOpenProjects={() => onNavigate('proyectos')}
            onStartFocusForProject={onStartFocusForProject}
          />
        </div>
      </div>

      {/* Base horizontal: Progreso de objetivos */}
      <GoalsProgressWidget
        goals={snapshot.goals}
        onOpenMetrics={() => onNavigate('metricas')}
      />
    </div>
  );
}
