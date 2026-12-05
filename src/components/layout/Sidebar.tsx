import {
  Activity,
  BookOpen,
  Film,
  FolderArchive,
  Layers,
  LayoutGrid,
  LogOut,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import { SYSTEM_MODULES } from '../../constants/modules';
import { ModuleId } from '../../types/system';
import { BrandMark } from '../brand/BrandMark';
import { PWAInstallButton } from '../ui/PWAInstallButton';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  userName: string;
  userEmail: string;
  onLogout: () => void;
}

export const MODULE_ICONS: Record<ModuleId, typeof LayoutGrid> = {
  dashboard: LayoutGrid,
  diario: BookOpen,
  metricas: Activity,
  laboratorio: Film,
  archivo: FolderArchive,
  proyectos: Layers,
  enfoque: Timer,
  configuracion: SlidersHorizontal,
};

export function Sidebar({
  activeModule,
  onSelectModule,
  userName,
  userEmail,
  onLogout,
}: SidebarProps) {
  return (
    <aside
      aria-label="Navegación principal"
      className="hidden lg:flex lg:flex-col lg:w-[264px] lg:shrink-0 bg-[#0A0A0A] border-r border-[#F2F0E9]/10 min-h-screen sticky top-0 h-screen justify-between"
    >
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Brand header */}
        <div className="px-6 py-6 border-b border-[#F2F0E9]/10">
          <button
            type="button"
            onClick={() => onSelectModule('dashboard')}
            className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#F5C400] focus-visible:outline-offset-4"
          >
            <BrandMark variant="icon" className="w-8 h-8" />
            <div className="flex flex-col">
              <span className="font-sans text-sm font-bold tracking-[0.18em] text-[#F2F0E9] leading-none">
                REGISTRO <span className="text-[#F5C400]">CERO</span>
              </span>
              <span className="font-mono text-[10px] text-[#777777] tracking-[0.12em] mt-1.5">
                SISTEMA PERSONAL
              </span>
            </div>
          </button>
        </div>

        {/* Navigation links */}
        <nav className="px-4 py-6 flex-1" aria-label="Módulos del sistema">
          <p className="px-3 mb-3 font-mono text-[11px] tracking-[0.14em] text-[#777777]">
            MÓDULOS
          </p>
          <ul className="space-y-1">
            {SYSTEM_MODULES.map((mod) => {
              const Icon = MODULE_ICONS[mod.id];
              const isActive = activeModule === mod.id;

              return (
                <li key={mod.id}>
                  <button
                    type="button"
                    onClick={() => onSelectModule(mod.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#F5C400] ${
                      isActive
                        ? 'bg-[#161616] text-[#F2F0E9] border border-[#F2F0E9]/15'
                        : 'text-[#777777] hover:text-[#F2F0E9] hover:bg-[#111111] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#F5C400]' : 'text-[#777777]'
                        }`}
                        strokeWidth={1.6}
                      />
                      <span
                        className={`truncate whitespace-nowrap ${
                          isActive ? 'font-semibold text-[#F2F0E9]' : 'font-normal'
                        }`}
                      >
                        {mod.label}
                      </span>
                    </span>

                    <span
                      className={`font-mono text-[10px] tabular-nums shrink-0 ml-2 ${
                        mod.phaseStatus === 'active'
                          ? 'text-[#F5C400]'
                          : 'text-[#777777]/70'
                      }`}
                    >
                      {mod.code}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Cuenta activa, instalación PWA y cierre de sesión */}
      <div className="px-5 py-4 border-t border-[#F2F0E9]/10 space-y-3">
        <div className="min-w-0">
          <p className="font-sans text-xs font-semibold text-[#F2F0E9] truncate">
            {userName}
          </p>
          <p className="font-mono text-[11px] text-[#777777] truncate mt-0.5">
            {userEmail}
          </p>
        </div>

        <PWAInstallButton compact />

        <button
          type="button"
          onClick={onLogout}
          className="w-full inline-flex items-center justify-between px-3 py-2 min-h-[38px] border border-[#F2F0E9]/10 text-xs font-mono text-[#777777] hover:text-[#F5C400] hover:border-[#F5C400]/40 transition-colors focus-visible:outline-2 focus-visible:outline-[#F5C400]"
        >
          <span>Cerrar sesión</span>
          <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
        </button>
      </div>
    </aside>
  );
}
