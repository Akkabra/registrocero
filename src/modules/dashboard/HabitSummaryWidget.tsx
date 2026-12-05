import { Check } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { HabitItem } from '../../types/system';

interface HabitSummaryWidgetProps {
  habits: HabitItem[];
  onToggleHabit: (id: string) => void;
  onOpenMetrics: () => void;
}

export function HabitSummaryWidget({
  habits,
  onToggleHabit,
  onOpenMetrics,
}: HabitSummaryWidgetProps) {
  const completedCount = habits.filter((h) => h.completedToday).length;
  const pct =
    habits.length > 0 ? Math.round((completedCount / habits.length) * 100) : 0;

  return (
    <section
      aria-label="Resumen de hábitos"
      className="bg-[#111111] border border-[#F2F0E9]/10 p-6 flex flex-col h-full"
    >
      <SectionHeader
        index="01."
        title="Hábitos de hoy"
        subtitle={
          habits.length > 0
            ? `${completedCount} de ${habits.length} completados (${pct}%)`
            : 'Rutinas cotidianas de observación'
        }
        action={
          <button
            type="button"
            onClick={onOpenMetrics}
            className="font-mono text-[11px] text-[#777777] hover:text-[#F5C400] transition-colors whitespace-nowrap"
          >
            Métricas →
          </button>
        }
      />

      {habits.length > 0 && (
        <div className="mt-3 h-1 w-full bg-[#0A0A0A]">
          <div
            className="h-full bg-[#F5C400] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      <div className="mt-4 flex-1">
        {habits.length === 0 ? (
          <EmptyState
            compact
            nodoVariant="idle"
            title="Sin hábitos configurados"
            description="Los hábitos diarios aparecerán aquí cuando los definas en el módulo de Métricas."
            actionLabel="Configurar hábitos"
            onAction={onOpenMetrics}
          />
        ) : (
          <ul className="divide-y divide-[#F2F0E9]/10">
            {habits.map((habit) => (
              <li key={habit.id} className="py-2.5 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => onToggleHabit(habit.id)}
                  className="w-full flex items-center justify-between gap-4 text-left group min-h-[40px] focus-visible:outline-2 focus-visible:outline-[#F5C400]"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 shrink-0 border flex items-center justify-center transition-colors ${
                        habit.completedToday
                          ? 'bg-[#F5C400] border-[#F5C400] text-[#0A0A0A]'
                          : 'border-[#F2F0E9]/30 group-hover:border-[#F5C400]'
                      }`}
                    >
                      {habit.completedToday && (
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </span>
                    <span
                      className={`text-sm truncate transition-colors ${
                        habit.completedToday
                          ? 'text-[#777777] line-through'
                          : 'text-[#F2F0E9] group-hover:text-[#F5C400]'
                      }`}
                    >
                      {habit.name}
                    </span>
                  </span>

                  <span className="font-mono text-[11px] text-[#777777] tabular-nums whitespace-nowrap shrink-0">
                    {habit.targetFrequency} · {habit.streakDays}d
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
