import { Menu, Plus } from 'lucide-react';
import { SYSTEM_MODULES } from '../../constants/modules';
import { FormattedDateInfo } from '../../hooks/useCurrentDate';
import { ModuleId } from '../../types/system';

interface TopBarProps {
  activeModule: ModuleId;
  dateInfo: FormattedDateInfo;
  onOpenMobileMenu: () => void;
  onQuickCreateEntry: () => void;
}

export function TopBar({
  activeModule,
  dateInfo,
  onOpenMobileMenu,
  onQuickCreateEntry,
}: TopBarProps) {
  const currentModule =
    SYSTEM_MODULES.find((m) => m.id === activeModule) ?? SYSTEM_MODULES[0];

  return (
    <header className="sticky top-0 z-30 bg-[#0A0A0A]/95 backdrop-blur-sm border-b border-[#F2F0E9]/10">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Contexto / módulo activo */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú de navegación"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 text-[#F2F0E9] hover:text-[#F5C400] transition-colors focus-visible:outline-2 focus-visible:outline-[#F5C400]"
          >
            <Menu className="w-5 h-5" strokeWidth={1.6} />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-xs text-[#F5C400] tabular-nums shrink-0">
              {currentModule.code}
            </span>
            <span className="text-[#777777] shrink-0" aria-hidden="true">
              /
            </span>
            <h1 className="font-sans text-sm sm:text-base font-semibold text-[#F2F0E9] truncate whitespace-nowrap">
              {currentModule.label}
            </h1>
          </div>
        </div>

        {/* Zone 2: Fecha actual (escritorio y tablet) */}
        <div className="hidden md:flex items-center gap-3 font-mono text-xs text-[#777777] tabular-nums whitespace-nowrap shrink-0">
          <span>{dateInfo.isoDate}</span>
          <span aria-hidden="true">·</span>
          <span>{dateInfo.timeShort}</span>
        </div>

        {/* Zone 3: Acción primaria */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickCreateEntry}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-[#F5C400] text-[#0A0A0A] font-sans text-xs font-semibold tracking-wide hover:bg-[#F2F0E9] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F2F0E9] focus-visible:outline-offset-2"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>Nuevo registro</span>
          </button>
        </div>
      </div>
    </header>
  );
}
