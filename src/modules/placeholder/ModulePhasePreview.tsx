import { ArrowLeft, Lock, Layers, Film } from 'lucide-react';
import { NodoFigure } from '../../components/brand/NodoFigure';
import { SYSTEM_MODULES } from '../../constants/modules';
import { ModuleId } from '../../types/system';

interface ModulePhasePreviewProps {
  moduleId: ModuleId;
  onReturnDashboard: () => void;
  onOpenCreateEntry: () => void;
  onOpenCreateProject: () => void;
}

export function ModulePhasePreview({
  moduleId,
  onReturnDashboard,
  onOpenCreateEntry,
  onOpenCreateProject,
}: ModulePhasePreviewProps) {
  const mod = SYSTEM_MODULES.find((m) => m.id === moduleId);
  if (!mod) return null;

  const boundaryLabel =
    mod.privacyBoundary === 'private'
      ? 'ESPACIO PRIVADO · AISLADO DEL LABORATORIO'
      : mod.privacyBoundary === 'creative'
        ? 'ESTUDIO CREATIVO · PRODUCCIÓN REGISTRO CERO'
        : 'NÚCLEO DEL SISTEMA';

  const BoundaryIcon =
    mod.privacyBoundary === 'private'
      ? Lock
      : mod.privacyBoundary === 'creative'
        ? Film
        : Layers;

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-8 space-y-6">
      <div className="border border-[#F2F0E9]/10 bg-[#111111] p-6 sm:p-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-8 border-b border-[#F2F0E9]/10">
          <div className="space-y-3 max-w-xl">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#777777]">
              <span className="text-[#F5C400]">{mod.code}</span>
              <span aria-hidden="true">·</span>
              <span>PROGRAMADO PARA FASE {mod.phase}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#F2F0E9]">
                <BoundaryIcon className="w-3 h-3 text-[#F5C400]" />
                {boundaryLabel}
              </span>
            </div>

            <h2 className="font-sans text-2xl sm:text-3xl font-semibold text-[#F2F0E9]">
              {mod.label}
            </h2>

            <p className="text-sm text-[#777777] leading-relaxed">
              {mod.summary}
            </p>
          </div>

          <div className="shrink-0 self-center md:self-auto px-4">
            <NodoFigure
              variant={mod.id === 'enfoque' ? 'focus' : 'observing'}
              size="lg"
              caption={`FASE ${mod.phase} EN PREPARACIÓN`}
            />
          </div>
        </div>

        <div className="pt-8">
          <h3 className="font-mono text-xs tracking-[0.12em] text-[#F5C400]">
            ALCANCE ARQUITECTÓNICO DE ESTE MÓDULO
          </h3>

          <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mod.plannedCapabilities.map((item, idx) => (
              <li
                key={item}
                className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 flex items-start gap-3"
              >
                <span className="font-mono text-xs text-[#F5C400] tabular-nums shrink-0 mt-0.5">
                  0{idx + 1}.
                </span>
                <span className="text-xs text-[#F2F0E9]/90 leading-relaxed">
                  {item}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 pt-6 border-t border-[#F2F0E9]/10 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onReturnDashboard}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] border border-[#F2F0E9]/20 text-xs font-medium text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al Dashboard</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {mod.id === 'diario' && (
                <button
                  type="button"
                  onClick={onOpenCreateEntry}
                  className="px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
                >
                  Crear registro rápido en Fase 1
                </button>
              )}
              {mod.id === 'proyectos' && (
                <button
                  type="button"
                  onClick={onOpenCreateProject}
                  className="px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
                >
                  Crear proyecto rápido en Fase 1
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
