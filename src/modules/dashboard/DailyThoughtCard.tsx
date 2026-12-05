import { ArrowRight, Check, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NodoFigure } from '../../components/brand/NodoFigure';
import { getTodayIsoDate } from '../../services/userWorkspace.service';
import {
  LabEpisodePreview,
  MetricLogItem,
  ModuleId,
} from '../../types/system';

interface DailyThoughtCardProps {
  thought: string;
  updatedAt: string;
  isDemoMode: boolean;
  episodes: LabEpisodePreview[];
  metricLogs?: MetricLogItem[];
  onSaveThought: (value: string) => void;
  onNavigate: (module: ModuleId) => void;
}

export function DailyThoughtCard({
  thought,
  updatedAt,
  isDemoMode,
  episodes,
  metricLogs = [],
  onSaveThought,
  onNavigate,
}: DailyThoughtCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(thought);

  useEffect(() => {
    setDraft(thought);
  }, [thought]);

  const handleSave = () => {
    onSaveThought(draft.trim());
    setIsEditing(false);
  };

  const formattedTime = updatedAt
    ? new Intl.DateTimeFormat('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(updatedAt))
    : null;

  const activeEpisode = episodes[0] ?? null;
  const todayIso = getTodayIsoDate();
  const todayMetric = metricLogs.find((m) => m.date === todayIso) ?? metricLogs[0] ?? null;

  return (
    <section
      aria-label="Pensamiento del día y pulso creativo"
      className="bg-[#111111] border border-[#F2F0E9]/10 p-6 sm:p-7 flex flex-col justify-between h-full"
    >
      {/* Cabecera */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#F2F0E9]/10">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] text-[#F5C400] tracking-[0.1em]">
            00. Pensamiento del día
          </span>
          {isDemoMode && thought && (
            <span className="font-mono text-[10px] text-[#777777]">
              · Demo
            </span>
          )}
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#777777] hover:text-[#F5C400] transition-colors py-1 px-2 focus-visible:outline-2 focus-visible:outline-[#F5C400]"
          >
            <Pencil className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{thought ? 'Editar' : 'Escribir'}</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(thought);
                setIsEditing(false);
              }}
              className="text-xs font-mono text-[#777777] hover:text-[#F2F0E9] px-2 py-1"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 bg-[#F5C400] text-[#0A0A0A] px-3 py-1 text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Guardar</span>
            </button>
          </div>
        )}
      </div>

      {/* Centro editorial con NODO */}
      <div className="py-6 flex-1 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-6 items-center">
        <div>
          {isEditing ? (
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Escribe una premisa breve o una observación central para hoy..."
              autoFocus
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/20 p-3.5 text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400] resize-none leading-relaxed"
            />
          ) : thought ? (
            <blockquote className="font-sans text-lg sm:text-xl font-medium text-[#F2F0E9] leading-relaxed text-balance">
              “{thought}”
            </blockquote>
          ) : (
            <p className="text-sm text-[#777777] leading-relaxed max-w-md">
              Sin pensamiento registrado para hoy. Fija una idea guía breve para comenzar la jornada con claridad.
            </p>
          )}

          {!isEditing && formattedTime && (
            <p className="mt-3 font-mono text-[11px] text-[#777777] tabular-nums">
              Actualizado a las {formattedTime}
            </p>
          )}
        </div>

        <div className="hidden sm:flex items-center justify-center pl-6 border-l border-[#F2F0E9]/10">
          <NodoFigure variant="observing" size="sm" />
        </div>
      </div>

      {/* Pulso de producción y bitácora */}
      <div className="pt-4 border-t border-[#F2F0E9]/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('laboratorio')}
          className="group text-left flex items-center justify-between gap-3 py-1 hover:text-[#F5C400] transition-colors"
        >
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[#777777]">
              LABORATORIO AUDIOVISUAL
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#F2F0E9] group-hover:text-[#F5C400] truncate transition-colors">
              {activeEpisode
                ? `${activeEpisode.code} · ${activeEpisode.title}`
                : 'Sin episodios activos'}
            </p>
            {activeEpisode && (
              <p className="font-mono text-[11px] text-[#777777] tabular-nums">
                {activeEpisode.stage} · {activeEpisode.scenesCount} escenas ·{' '}
                {activeEpisode.estimatedDuration}
              </p>
            )}
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-[#777777] group-hover:text-[#F5C400] shrink-0 transition-colors" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('metricas')}
          className="group text-left flex items-center justify-between gap-3 py-1 sm:pl-4 sm:border-l sm:border-[#F2F0E9]/10 hover:text-[#F5C400] transition-colors"
        >
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[#777777]">
              ESTADO REGISTRADO
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#F2F0E9] group-hover:text-[#F5C400] truncate transition-colors tabular-nums">
              {todayMetric
                ? `Energía ${todayMetric.energy}/5 · Enfoque ${todayMetric.focus}/5`
                : 'Sin registro cuantitativo hoy'}
            </p>
            <p className="font-mono text-[11px] text-[#777777] truncate">
              {todayMetric
                ? `${todayMetric.mood || todayMetric.date}`
                : 'Registrar bitácora en Métricas'}
            </p>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-[#777777] group-hover:text-[#F5C400] shrink-0 transition-colors" />
        </button>
      </div>
    </section>
  );
}
