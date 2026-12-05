import { ArrowUpRight } from 'lucide-react';
import { DashboardSnapshot, ModuleId } from '../../types/system';

interface SystemStatePanelProps {
  snapshot: DashboardSnapshot;
  loadingData?: boolean;
  onNavigate: (module: ModuleId) => void;
}

export function SystemStatePanel({
  snapshot,
  loadingData = false,
  onNavigate,
}: SystemStatePanelProps) {
  const archivedEntries = snapshot.entries.filter(
    (e) => e.status === 'archivado'
  ).length;
  const draftEntries = snapshot.entries.filter(
    (e) => e.status === 'borrador'
  ).length;
  const completedHabits = snapshot.habits.filter((h) => h.completedToday).length;
  const habitsRatio =
    snapshot.habits.length > 0
      ? Math.round((completedHabits / snapshot.habits.length) * 100)
      : 0;
  const activeProjects = snapshot.projects.filter(
    (p) => p.status === 'EN CURSO'
  ).length;
  const completedProjects = snapshot.projects.filter(
    (p) => p.status === 'COMPLETADO'
  ).length;

  const cells: Array<{
    id: ModuleId;
    label: string;
    value: string;
    subValue?: string;
    detail: string;
    highlight?: boolean;
    progress?: number;
  }> = [
    {
      id: 'diario',
      label: 'Registros privados',
      value: loadingData ? '—' : String(snapshot.entries.length),
      detail: `${archivedEntries} archivados · ${draftEntries} borrador`,
    },
    {
      id: 'metricas',
      label: 'Hábitos de hoy',
      value: loadingData ? '—' : String(completedHabits),
      subValue: loadingData ? '' : `/${snapshot.habits.length}`,
      detail:
        snapshot.habits.length === 0
          ? 'Sin hábitos definidos'
          : `${habitsRatio}% completado hoy`,
      progress: snapshot.habits.length > 0 ? habitsRatio : undefined,
    },
    {
      id: 'proyectos',
      label: 'Proyectos en curso',
      value: loadingData ? '—' : String(activeProjects),
      detail: `${snapshot.projects.length} totales · ${completedProjects} cerrados`,
      highlight: activeProjects > 0,
    },
    {
      id: 'enfoque',
      label: 'Enfoque hoy',
      value: loadingData ? '—' : `${snapshot.focusMinutesToday}`,
      subValue: loadingData ? '' : ' min',
      detail: snapshot.episodes[0]
        ? `Lab: ${snapshot.episodes[0].code} · ${snapshot.episodes[0].stage}`
        : 'Sin episodios en Lab',
    },
  ];

  return (
    <section
      aria-label="Resumen operativo del día"
      className="bg-[#111111] border border-[#F2F0E9]/10 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#F2F0E9]/10"
    >
      {cells.map((cell) => (
        <button
          key={cell.id}
          type="button"
          onClick={() => onNavigate(cell.id)}
          className="group text-left p-5 sm:p-6 hover:bg-[#161616] transition-colors duration-150 flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-[#F5C400] focus-visible:outline-offset-[-2px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] tracking-[0.08em] text-[#777777] group-hover:text-[#F2F0E9] transition-colors">
              {cell.label}
            </span>
            <ArrowUpRight
              className="w-3.5 h-3.5 text-[#777777]/60 group-hover:text-[#F5C400] transition-colors shrink-0"
              strokeWidth={1.75}
            />
          </div>

          <div>
            <p
              className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${
                cell.highlight ? 'text-[#F5C400]' : 'text-[#F2F0E9]'
              }`}
            >
              {cell.value}
              {cell.subValue && (
                <span className="text-base font-normal text-[#777777]">
                  {cell.subValue}
                </span>
              )}
            </p>

            {typeof cell.progress === 'number' && (
              <div className="mt-2.5 h-1 w-full bg-[#0A0A0A]">
                <div
                  className="h-full bg-[#F5C400] transition-all duration-300"
                  style={{ width: `${cell.progress}%` }}
                />
              </div>
            )}

            <p className="mt-2 font-mono text-[11px] text-[#777777] truncate tabular-nums">
              {cell.detail}
            </p>
          </div>
        </button>
      ))}
    </section>
  );
}
