import { Check, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { getTodayIsoDate } from '../../services/userWorkspace.service';
import { GoalItem, HabitItem, MetricLogItem } from '../../types/system';

interface MetricasViewProps {
  habits: HabitItem[];
  goals: GoalItem[];
  metricLogs: MetricLogItem[];
  onCreateHabit: (habit: HabitItem) => Promise<void>;
  onToggleHabit: (habitId: string) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
  onCreateGoal: (goal: GoalItem) => Promise<void>;
  onUpdateGoalProgress: (goalId: string, progress: number) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onSaveMetricLog: (log: MetricLogItem) => Promise<void>;
}

export function MetricasView({
  habits,
  goals,
  metricLogs,
  onCreateHabit,
  onToggleHabit,
  onDeleteHabit,
  onCreateGoal,
  onUpdateGoalProgress,
  onDeleteGoal,
  onSaveMetricLog,
}: MetricasViewProps) {
  const today = getTodayIsoDate();
  const todayExisting = metricLogs.find((l) => l.date === today);

  const [energy, setEnergy] = useState<number>(todayExisting?.energy ?? 3);
  const [focus, setFocus] = useState<number>(todayExisting?.focus ?? 3);
  const [mood, setMood] = useState<string>(todayExisting?.mood ?? '');
  const [observation, setObservation] = useState<string>(
    todayExisting?.observation ?? ''
  );
  const [savingLog, setSavingLog] = useState(false);

  const [chartRange, setChartRange] = useState<'week' | 'month'>('week');

  // New habit state
  const [habitName, setHabitName] = useState('');
  const [habitFrequency, setHabitFrequency] = useState('Diario');

  // New goal state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] =
    useState<GoalItem['category']>('Personal');
  const [goalDueDate, setGoalDueDate] = useState('2026-12-31');

  const chartLogs = useMemo(() => {
    const limit = chartRange === 'week' ? 7 : 30;
    return [...metricLogs]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-limit);
  }, [metricLogs, chartRange]);

  const averages = useMemo(() => {
    if (chartLogs.length === 0) return null;
    const sumE = chartLogs.reduce((acc, item) => acc + item.energy, 0);
    const sumF = chartLogs.reduce((acc, item) => acc + item.focus, 0);
    return {
      energy: (sumE / chartLogs.length).toFixed(1),
      focus: (sumF / chartLogs.length).toFixed(1),
    };
  }, [chartLogs]);

  const handleSaveToday = async (e: FormEvent) => {
    e.preventDefault();
    setSavingLog(true);
    try {
      await onSaveMetricLog({
        id: `log_${today}`,
        date: today,
        energy,
        focus,
        mood: mood.trim(),
        observation: observation.trim(),
        createdAt: todayExisting?.createdAt || new Date().toISOString(),
      });
    } finally {
      setSavingLog(false);
    }
  };

  const handleAddHabit = async (e: FormEvent) => {
    e.preventDefault();
    if (!habitName.trim()) return;
    await onCreateHabit({
      id: `hab_${Date.now()}`,
      name: habitName.trim(),
      targetFrequency: habitFrequency.trim() || 'Diario',
      streakDays: 0,
      completedToday: false,
      lastCompletedDate: '',
      active: true,
    });
    setHabitName('');
  };

  const handleAddGoal = async (e: FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    await onCreateGoal({
      id: `goal_${Date.now()}`,
      code: `OBJ-${String(goals.length + 1).padStart(2, '0')}`,
      title: goalTitle.trim(),
      dueDate: goalDueDate,
      progressPercent: 0,
      category: goalCategory,
    });
    setGoalTitle('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <span className="font-mono text-[11px] text-[#F5C400] tracking-[0.12em]">
          OBSERVACIÓN CUANTITATIVA PERSONAL
        </span>
        <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
          Métricas, hábitos y objetivos
        </h2>
        <p className="mt-1 text-xs text-[#777777]">
          Indicadores basados exclusivamente en tus registros reales, sin proyecciones ni diagnósticos.
        </p>
      </section>

      {/* Fila superior: Check-in diario + Gráfico real */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Registro diario de energía y concentración */}
        <section className="xl:col-span-5 border border-[#F2F0E9]/10 bg-[#111111] p-6 flex flex-col justify-between">
          <SectionHeader
            index="01."
            title="Bitácora de hoy"
            subtitle={`Fecha: ${today}`}
          />

          <form onSubmit={handleSaveToday} className="mt-5 space-y-5 flex-1">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[11px] text-[#777777]">
                  NIVEL DE ENERGÍA
                </span>
                <span className="font-mono text-xs text-[#F5C400] tabular-nums">
                  {energy}/5
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setEnergy(val)}
                    className={`py-2.5 text-xs font-mono tabular-nums border transition-colors ${
                      energy === val
                        ? 'bg-[#F5C400] text-[#0A0A0A] border-[#F5C400] font-bold'
                        : 'bg-[#0A0A0A] text-[#F2F0E9] border-[#F2F0E9]/15 hover:border-[#F5C400]'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[11px] text-[#777777]">
                  CONCENTRACIÓN
                </span>
                <span className="font-mono text-xs text-[#F2F0E9] tabular-nums">
                  {focus}/5
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setFocus(val)}
                    className={`py-2.5 text-xs font-mono tabular-nums border transition-colors ${
                      focus === val
                        ? 'bg-[#F2F0E9] text-[#0A0A0A] border-[#F2F0E9] font-bold'
                        : 'bg-[#0A0A0A] text-[#F2F0E9] border-[#F2F0E9]/15 hover:border-[#F2F0E9]/40'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="metric-mood"
                  className="block font-mono text-[11px] text-[#777777] mb-1.5"
                >
                  ESTADO GENERAL
                </label>
                <input
                  id="metric-mood"
                  type="text"
                  maxLength={40}
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  placeholder="Ej. Estable, Lúcido"
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                />
              </div>

              <div>
                <label
                  htmlFor="metric-obs"
                  className="block font-mono text-[11px] text-[#777777] mb-1.5"
                >
                  OBSERVACIÓN BREVE
                </label>
                <input
                  id="metric-obs"
                  type="text"
                  maxLength={600}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Nota factual del día..."
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingLog}
              className="w-full py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] disabled:opacity-50 transition-colors"
            >
              {savingLog
                ? 'Registrando...'
                : todayExisting
                  ? 'Actualizar registro de hoy'
                  : 'Registrar observación de hoy'}
            </button>
          </form>
        </section>

        {/* Evolución histórica (Gráfico SVG minimalista) */}
        <section className="xl:col-span-7 border border-[#F2F0E9]/10 bg-[#111111] p-6 flex flex-col justify-between">
          <SectionHeader
            index="02."
            title="Evolución histórica"
            subtitle={
              averages
                ? `Promedio del periodo · Energía ${averages.energy}/5 · Concentración ${averages.focus}/5`
                : 'Energía y concentración registradas por día'
            }
            action={
              <div className="inline-flex p-0.5 bg-[#0A0A0A] border border-[#F2F0E9]/10">
                <button
                  type="button"
                  onClick={() => setChartRange('week')}
                  className={`px-2.5 py-1 text-[11px] font-mono ${
                    chartRange === 'week'
                      ? 'bg-[#1A1A1A] text-[#F5C400]'
                      : 'text-[#777777]'
                  }`}
                >
                  7 días
                </button>
                <button
                  type="button"
                  onClick={() => setChartRange('month')}
                  className={`px-2.5 py-1 text-[11px] font-mono ${
                    chartRange === 'month'
                      ? 'bg-[#1A1A1A] text-[#F5C400]'
                      : 'text-[#777777]'
                  }`}
                >
                  30 días
                </button>
              </div>
            }
          />

          <div className="mt-5 flex-1 flex flex-col justify-center">
            {chartLogs.length === 0 ? (
              <EmptyState
                compact
                nodoVariant="observing"
                title="Sin datos históricos todavía"
                description="Registra tu nivel de energía y concentración hoy para comenzar a trazar tu serie real."
              />
            ) : (
              <div className="space-y-4">
                <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4">
                  <svg
                    viewBox="0 0 600 180"
                    className="w-full h-44 overflow-visible"
                    role="img"
                    aria-label="Gráfico de energía y concentración"
                  >
                    {[1, 2, 3, 4, 5].map((level) => {
                      const y = 160 - (level - 1) * 35;
                      return (
                        <g key={level}>
                          <line
                            x1="32"
                            y1={y}
                            x2="585"
                            y2={y}
                            stroke="#F2F0E9"
                            strokeOpacity="0.08"
                            strokeDasharray="2 4"
                          />
                          <text
                            x="10"
                            y={y + 4}
                            fill="#777777"
                            fontSize="10"
                            fontFamily="Space Mono, monospace"
                          >
                            {level}
                          </text>
                        </g>
                      );
                    })}

                    {/* Energía (#F5C400) */}
                    {chartLogs.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#F5C400"
                        strokeWidth="2"
                        points={chartLogs
                          .map((log, i) => {
                            const x =
                              48 +
                              (i / Math.max(1, chartLogs.length - 1)) * 520;
                            const y = 160 - (log.energy - 1) * 35;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />
                    )}

                    {/* Concentración (#F2F0E9) */}
                    {chartLogs.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#F2F0E9"
                        strokeWidth="1.75"
                        strokeDasharray="4 3"
                        points={chartLogs
                          .map((log, i) => {
                            const x =
                              48 +
                              (i / Math.max(1, chartLogs.length - 1)) * 520;
                            const y = 160 - (log.focus - 1) * 35;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />
                    )}

                    {chartLogs.map((log, i) => {
                      const x =
                        chartLogs.length === 1
                          ? 300
                          : 48 + (i / (chartLogs.length - 1)) * 520;
                      const yE = 160 - (log.energy - 1) * 35;
                      const yF = 160 - (log.focus - 1) * 35;
                      return (
                        <g key={log.id}>
                          <circle cx={x} cy={yE} r="4" fill="#F5C400" />
                          <circle cx={x} cy={yF} r="3.5" fill="#F2F0E9" />
                          <text
                            x={x}
                            y="178"
                            textAnchor="middle"
                            fill="#777777"
                            fontSize="9"
                            fontFamily="Space Mono, monospace"
                          >
                            {log.date.slice(5)}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[#777777]">
                  <div className="flex items-center gap-4">
                    <span className="text-[#F5C400]">— Energía</span>
                    <span className="text-[#F2F0E9]">-- Concentración</span>
                  </div>
                  <span className="tabular-nums">
                    {chartLogs.length} sesiones registradas
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Fila inferior: Hábitos + Objetivos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Hábitos */}
        <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
          <SectionHeader
            index="03."
            title="Hábitos y rutinas"
            subtitle="Marca tus hábitos completados hoy"
          />

          <form onSubmit={handleAddHabit} className="mt-4 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={120}
              value={habitName}
              onChange={(e) => setHabitName(e.target.value)}
              placeholder="Nuevo hábito (ej. Lectura documental)"
              className="flex-1 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 min-h-[40px] text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
            <input
              type="text"
              maxLength={40}
              value={habitFrequency}
              onChange={(e) => setHabitFrequency(e.target.value)}
              placeholder="Frecuencia"
              className="sm:w-28 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 min-h-[40px] text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Añadir</span>
            </button>
          </form>

          <div className="mt-4">
            {habits.length === 0 ? (
              <EmptyState
                compact
                nodoVariant="idle"
                title="Sin hábitos activos"
                description="Añade hábitos cotidianos arriba para seguir tu constancia diaria."
              />
            ) : (
              <ul className="divide-y divide-[#F2F0E9]/10">
                {habits.map((habit) => (
                  <li
                    key={habit.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleHabit(habit.id)}
                      className="flex items-center gap-3 min-w-0 text-left flex-1 group"
                    >
                      <span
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
                      <div className="min-w-0">
                        <p
                          className={`text-sm truncate ${
                            habit.completedToday
                              ? 'text-[#777777] line-through'
                              : 'text-[#F2F0E9]'
                          }`}
                        >
                          {habit.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#777777] tabular-nums">
                          {habit.targetFrequency} · Racha {habit.streakDays}d
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Eliminar hábito ${habit.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center text-[#777777] hover:text-[#F5C400] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Objetivos */}
        <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
          <SectionHeader
            index="04."
            title="Objetivos"
            subtitle="Metas con fecha objetivo y avance manual"
          />

          <form onSubmit={handleAddGoal} className="mt-4 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={160}
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Nuevo objetivo..."
                className="flex-1 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 min-h-[40px] text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span>Crear objetivo</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Categoría del objetivo"
                value={goalCategory}
                onChange={(e) =>
                  setGoalCategory(e.target.value as GoalItem['category'])
                }
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              >
                <option value="Personal">Personal</option>
                <option value="Audiovisual">Audiovisual</option>
                <option value="Sistema">Sistema</option>
              </select>
              <input
                type="date"
                aria-label="Fecha límite del objetivo"
                value={goalDueDate}
                onChange={(e) => setGoalDueDate(e.target.value)}
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>
          </form>

          <div className="mt-4">
            {goals.length === 0 ? (
              <EmptyState
                compact
                nodoVariant="observing"
                title="Sin objetivos definidos"
                description="Define un objetivo concreto con fecha para seguir su progreso real."
              />
            ) : (
              <ul className="space-y-4">
                {goals.map((goal) => (
                  <li
                    key={goal.id}
                    className="pb-4 border-b border-[#F2F0E9]/10 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] text-[#777777]">
                          <span className="text-[#F5C400]">{goal.code}</span> ·{' '}
                          {goal.category} · Límite {goal.dueDate}
                        </p>
                        <h3 className="mt-1 text-sm font-medium text-[#F2F0E9]">
                          {goal.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGoalProgress(
                              goal.id,
                              Math.max(0, goal.progressPercent - 10)
                            )
                          }
                          className="px-2 py-1 border border-[#F2F0E9]/15 text-[11px] font-mono text-[#777777] hover:text-[#F2F0E9]"
                        >
                          -10%
                        </button>
                        <span className="font-mono text-xs font-bold text-[#F2F0E9] tabular-nums w-10 text-center">
                          {goal.progressPercent}%
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGoalProgress(
                              goal.id,
                              Math.min(100, goal.progressPercent + 10)
                            )
                          }
                          className="px-2 py-1 border border-[#F2F0E9]/15 text-[11px] font-mono text-[#F5C400] hover:border-[#F5C400]"
                        >
                          +10%
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(goal.id)}
                          aria-label={`Eliminar objetivo ${goal.title}`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#777777] hover:text-[#F5C400]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 w-full bg-[#0A0A0A] border border-[#F2F0E9]/10">
                      <div
                        className="h-full bg-[#F5C400] transition-all duration-200"
                        style={{ width: `${goal.progressPercent}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
