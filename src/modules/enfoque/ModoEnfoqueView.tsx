import { Pause, Play, RotateCcw, Save, Trash2, Volume2, VolumeX } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NodoFigure } from '../../components/brand/NodoFigure';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { getTodayIsoDate } from '../../services/userWorkspace.service';
import { FocusSessionItem, ProjectSummary } from '../../types/system';

interface ModoEnfoqueViewProps {
  sessions: FocusSessionItem[];
  projects: ProjectSummary[];
  defaultMinutes: number;
  initialProjectId?: string | null;
  onLogSession: (session: FocusSessionItem) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

const PRESETS = [25, 50, 90];

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playCompletionTone(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
  } catch {
    // Ignorar si el navegador bloquea Web Audio
  }
}

export function ModoEnfoqueView({
  sessions,
  projects,
  defaultMinutes,
  initialProjectId = null,
  onLogSession,
  onDeleteSession,
}: ModoEnfoqueViewProps) {
  const [durationMinutes, setDurationMinutes] = useState<number>(defaultMinutes || 50);
  const [secondsLeft, setSecondsLeft] = useState<number>((defaultMinutes || 50) * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectId || ''
  );
  const [activity, setActivity] = useState('');
  const [saving, setSaving] = useState(false);

  const endTimestampRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (initialProjectId) {
      setSelectedProjectId(initialProjectId);
    }
  }, [initialProjectId]);

  useEffect(() => {
    if (!isRunning && secondsLeft === durationMinutes * 60) {
      const next = defaultMinutes || 50;
      setDurationMinutes(next);
      setSecondsLeft(next * 60);
    }
    // Solo sincroniza cuando cambia la preferencia por defecto y el reloj está en reposo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultMinutes]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const recordSession = useCallback(
    async (minutesToLog: number) => {
      if (minutesToLog < 1 || saving) return;
      setSaving(true);
      try {
        const entry: FocusSessionItem = {
          id: `focus_${Date.now()}`,
          durationMinutes: minutesToLog,
          activity: activity.trim() || 'Bloque de observación y trabajo profundo',
          projectId: selectedProject?.id || '',
          projectTitle: selectedProject
            ? `${selectedProject.code} · ${selectedProject.title}`
            : 'Sin proyecto vinculado',
          date: getTodayIsoDate(),
          createdAt: new Date().toISOString(),
        };
        await onLogSession(entry);
      } finally {
        setSaving(false);
      }
    },
    [activity, onLogSession, saving, selectedProject]
  );

  useEffect(() => {
    if (!isRunning) {
      endTimestampRef.current = null;
      return;
    }

    completedRef.current = false;
    endTimestampRef.current = Date.now() + secondsLeft * 1000;

    const interval = window.setInterval(() => {
      if (!endTimestampRef.current) return;
      const remaining = Math.max(
        0,
        Math.ceil((endTimestampRef.current - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);

      if (remaining === 0 && !completedRef.current) {
        completedRef.current = true;
        setIsRunning(false);
        endTimestampRef.current = null;
        if (soundEnabled) playCompletionTone();
        void recordSession(durationMinutes);
      }
    }, 250);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, durationMinutes, soundEnabled]);

  const handleSelectDuration = (mins: number) => {
    if (isRunning) return;
    const clamped = Math.max(5, Math.min(180, mins));
    setDurationMinutes(clamped);
    setSecondsLeft(clamped * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    endTimestampRef.current = null;
    setSecondsLeft(durationMinutes * 60);
  };

  const elapsedSeconds = durationMinutes * 60 - secondsLeft;
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  const progressPercent = Math.min(
    100,
    Math.max(0, (elapsedSeconds / Math.max(1, durationMinutes * 60)) * 100)
  );

  const handleManualSave = async (e: FormEvent) => {
    e.preventDefault();
    const mins = elapsedMinutes >= 1 ? elapsedMinutes : durationMinutes;
    setIsRunning(false);
    await recordSession(mins);
    setSecondsLeft(durationMinutes * 60);
    setActivity('');
  };

  const today = getTodayIsoDate();
  const todayMinutes = useMemo(
    () =>
      sessions
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [sessions, today]
  );
  const totalMinutes = useMemo(
    () => sessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [sessions]
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] text-[#F5C400] tracking-[0.12em]">
              CONCENTRACIÓN SIN DISTRACCIONES
            </span>
            <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
              Modo Enfoque
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Temporizador limpio conectado a tus proyectos y al historial real de minutos acumulados.
            </p>
          </div>

          <div className="flex items-center gap-6 font-mono text-xs tabular-nums">
            <div>
              <p className="text-[10px] text-[#777777]">HOY</p>
              <p className="text-base font-bold text-[#F5C400]">{todayMinutes} min</p>
            </div>
            <div className="pl-6 border-l border-[#F2F0E9]/10">
              <p className="text-[10px] text-[#777777]">TOTAL ACUMULADO</p>
              <p className="text-base font-bold text-[#F2F0E9]">{totalMinutes} min</p>
            </div>
          </div>
        </div>
      </section>

      {/* Temporizador principal + configuración de sesión */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section
          aria-label="Temporizador de enfoque"
          className="xl:col-span-7 border border-[#F2F0E9]/15 bg-[#111111] p-6 sm:p-8 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-[#777777]">
              {isRunning ? 'SESIÓN EN CURSO' : 'LISTO PARA OBSERVAR'}
            </span>
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Silenciar aviso final' : 'Activar aviso final'}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#777777] hover:text-[#F2F0E9]"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#F5C400]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span>{soundEnabled ? 'Aviso sonoro' : 'Silencio'}</span>
            </button>
          </div>

          <div className="py-8 flex flex-col items-center justify-center text-center">
            <NodoFigure
              variant={isRunning ? 'focus' : 'idle'}
              size="md"
              animated={isRunning}
            />

            <p
              aria-live="polite"
              className="mt-6 font-mono text-5xl sm:text-7xl font-bold tracking-tight text-[#F2F0E9] tabular-nums"
            >
              {formatTimer(secondsLeft)}
            </p>

            <div className="mt-4 w-full max-w-md h-1 bg-[#0A0A0A] border border-[#F2F0E9]/10">
              <div
                className="h-full bg-[#F5C400] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Presets de duración */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleSelectDuration(mins)}
                  className={`px-3.5 py-1.5 text-xs font-mono border transition-colors disabled:opacity-40 ${
                    durationMinutes === mins
                      ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                      : 'border-[#F2F0E9]/15 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
                  }`}
                >
                  {mins} min
                </button>
              ))}
              <button
                type="button"
                disabled={isRunning}
                onClick={() => handleSelectDuration(durationMinutes - 5)}
                className="px-2.5 py-1.5 text-xs font-mono border border-[#F2F0E9]/15 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9] disabled:opacity-40"
              >
                -5
              </button>
              <button
                type="button"
                disabled={isRunning}
                onClick={() => handleSelectDuration(durationMinutes + 5)}
                className="px-2.5 py-1.5 text-xs font-mono border border-[#F2F0E9]/15 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9] disabled:opacity-40"
              >
                +5
              </button>
            </div>
          </div>

          {/* Controles principales */}
          <div className="pt-4 border-t border-[#F2F0E9]/10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsRunning((prev) => !prev)}
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>{secondsLeft < durationMinutes * 60 ? 'Reanudar' : 'Iniciar bloque'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] border border-[#F2F0E9]/15 bg-[#0A0A0A] text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar</span>
            </button>
          </div>
        </section>

        {/* Configuración de actividad y registro manual */}
        <section className="xl:col-span-5 border border-[#F2F0E9]/10 bg-[#111111] p-6 flex flex-col justify-between">
          <div>
            <SectionHeader
              index="01."
              title="Contexto del bloque"
              subtitle="Asocia el bloque a un proyecto o registra una sesión completada"
            />

            <form onSubmit={handleManualSave} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="focus-project"
                  className="block font-mono text-[11px] text-[#777777] mb-1.5"
                >
                  PROYECTO ASOCIADO (OPCIONAL)
                </label>
                <select
                  id="focus-project"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2.5 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                >
                  <option value="">Sin proyecto vinculado</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="focus-activity"
                  className="block font-mono text-[11px] text-[#777777] mb-1.5"
                >
                  ACTIVIDAD O INTENCIÓN
                </label>
                <textarea
                  id="focus-activity"
                  rows={4}
                  maxLength={200}
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  placeholder="Ej. Redactar escenas 04 a 07 de EP-01 sin abrir notificaciones..."
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-3 text-xs text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
                />
              </div>

              <div className="pt-2 border-t border-[#F2F0E9]/10 space-y-3">
                <p className="font-mono text-[11px] text-[#777777] leading-relaxed">
                  Al llegar a <span className="text-[#F2F0E9]">00:00</span> la sesión se guarda automáticamente. También puedes guardarla manualmente en cualquier momento.
                </p>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] border border-[#F5C400]/50 text-[#F5C400] text-xs font-mono hover:bg-[#F5C400] hover:text-[#0A0A0A] disabled:opacity-50 transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {saving
                      ? 'Guardando sesión...'
                      : elapsedMinutes >= 1
                        ? `Finalizar y guardar (${elapsedMinutes} min)`
                        : `Registrar bloque (${durationMinutes} min)`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>

      {/* Historial de sesiones registradas */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <SectionHeader
          index="02."
          title="Historial de sesiones de enfoque"
          subtitle={`${sessions.length} bloques registrados`}
        />

        <div className="mt-4">
          {sessions.length === 0 ? (
            <EmptyState
              compact
              nodoVariant="idle"
              title="Sin sesiones registradas"
              description="Completa tu primer bloque de concentración para ver el tiempo acumulado aquí."
            />
          ) : (
            <ul className="divide-y divide-[#F2F0E9]/10">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-[#777777]">
                      <span className="text-[#F5C400] tabular-nums">
                        {session.durationMinutes} min
                      </span>{' '}
                      · {session.date} · {session.projectTitle}
                    </p>
                    <p className="mt-1 text-sm text-[#F2F0E9] truncate">
                      {session.activity}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label="Eliminar sesión de enfoque"
                    className="p-2 text-[#777777] hover:text-[#F5C400] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
