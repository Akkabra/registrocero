import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { GoalItem } from '../../types/system';

interface GoalsProgressWidgetProps {
  goals: GoalItem[];
  onOpenMetrics: () => void;
}

export function GoalsProgressWidget({
  goals,
  onOpenMetrics,
}: GoalsProgressWidgetProps) {
  return (
    <section
      aria-label="Progreso de objetivos"
      className="bg-[#111111] border border-[#F2F0E9]/10 p-6 flex flex-col"
    >
      <SectionHeader
        index="04."
        title="Progreso de objetivos"
        subtitle="Metas con fecha objetivo y avance medible"
        action={
          <button
            type="button"
            onClick={onOpenMetrics}
            className="font-mono text-[11px] text-[#777777] hover:text-[#F5C400] transition-colors whitespace-nowrap"
          >
            Objetivos →
          </button>
        }
      />

      <div className="mt-5 flex-1">
        {goals.length === 0 ? (
          <EmptyState
            compact
            nodoVariant="observing"
            title="Sin objetivos trazados"
            description="Define objetivos reales con fecha límite en Métricas para visualizar su avance."
            actionLabel="Abrir Métricas"
            onAction={onOpenMetrics}
          />
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {goals.slice(0, 6).map((goal) => (
              <li
                key={goal.id}
                className="flex flex-col justify-between pt-2 md:pt-0 border-t md:border-t-0 border-[#F2F0E9]/10 first:border-t-0 first:pt-0"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#777777]">
                    <span className="truncate">
                      <span className="text-[#F5C400]">{goal.code}</span> ·{' '}
                      {goal.category}
                    </span>
                    <span className="font-bold text-[#F2F0E9] tabular-nums shrink-0">
                      {goal.progressPercent}%
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-sm font-medium text-[#F2F0E9] leading-snug">
                    {goal.title}
                  </h3>
                </div>

                <div className="mt-3">
                  <div
                    className="h-1 w-full bg-[#0A0A0A]"
                    role="progressbar"
                    aria-valuenow={goal.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progreso de ${goal.title}`}
                  >
                    <div
                      className="h-full bg-[#F5C400] transition-all duration-300"
                      style={{ width: `${goal.progressPercent}%` }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-[10px] text-[#777777] tabular-nums">
                    Límite {goal.dueDate}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
