import { LogOut, X } from 'lucide-react';
import { useEffect } from 'react';
import { SYSTEM_MODULES } from '../../constants/modules';
import { ModuleId } from '../../types/system';
import { BrandMark } from '../brand/BrandMark';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { MODULE_ICONS } from './Sidebar';

interface MobileNavDrawerProps {
  isOpen: boolean;
  activeModule: ModuleId;
  onClose: () => void;
  onSelectModule: (id: ModuleId) => void;
  userName: string;
  userEmail: string;
  onLogout: () => void;
}

export function MobileNavDrawer({
  isOpen,
  activeModule,
  onClose,
  onSelectModule,
  userName,
  userEmail,
  onLogout,
}: MobileNavDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de navegación móvil"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="relative w-[84%] max-w-[320px] bg-[#0A0A0A] border-r border-[#F2F0E9]/15 flex flex-col justify-between h-full overflow-y-auto">
        <div>
          <div className="px-5 py-4 border-b border-[#F2F0E9]/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BrandMark variant="icon" className="w-7 h-7" />
              <span className="font-sans text-sm font-bold tracking-[0.16em] text-[#F2F0E9]">
                REGISTRO <span className="text-[#F5C400]">CERO</span>
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú"
              className="w-11 h-11 inline-flex items-center justify-center text-[#777777] hover:text-[#F2F0E9] focus-visible:outline-2 focus-visible:outline-[#F5C400]"
            >
              <X className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>

          <nav className="p-4" aria-label="Módulos móviles">
            <p className="px-3 mb-3 font-mono text-[11px] tracking-[0.14em] text-[#777777]">
              MÓDULOS DEL SISTEMA
            </p>
            <ul className="space-y-1">
              {SYSTEM_MODULES.map((mod) => {
                const Icon = MODULE_ICONS[mod.id];
                const isActive = activeModule === mod.id;

                return (
                  <li key={mod.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectModule(mod.id);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between px-3 min-h-[46px] text-sm transition-colors ${
                        isActive
                          ? 'bg-[#161616] text-[#F2F0E9] border border-[#F2F0E9]/15'
                          : 'text-[#777777] hover:text-[#F2F0E9] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 ${
                            isActive ? 'text-[#F5C400]' : 'text-[#777777]'
                          }`}
                          strokeWidth={1.6}
                        />
                        <span className={isActive ? 'font-semibold' : ''}>
                          {mod.label}
                        </span>
                      </span>
                      <span
                        className={`font-mono text-[10px] ${
                          mod.phaseStatus === 'active'
                            ? 'text-[#F5C400]'
                            : 'text-[#777777]'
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
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full inline-flex items-center justify-between px-3 min-h-[44px] border border-[#F2F0E9]/15 text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors"
          >
            <span>Cerrar sesión</span>
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  );
}
