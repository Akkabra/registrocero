import { Download, LogOut, Save, ShieldCheck, Smartphone } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PWAInstallButton } from '../../components/ui/PWAInstallButton';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { getTodayIsoDate } from '../../services/userWorkspace.service';
import { DashboardSnapshot } from '../../types/system';

interface ConfiguracionViewProps {
  userName: string;
  userEmail: string;
  emailVerified: boolean;
  defaultFocusMinutes: number;
  confirmDeletes: boolean;
  snapshot: DashboardSnapshot;
  isDemoMode: boolean;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onUpdatePreferences: (prefs: {
    defaultFocusMinutes: number;
    confirmDeletes: boolean;
  }) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function ConfiguracionView({
  userName,
  userEmail,
  emailVerified,
  defaultFocusMinutes,
  confirmDeletes,
  snapshot,
  isDemoMode,
  onUpdateDisplayName,
  onUpdatePreferences,
  onLogout,
}: ConfiguracionViewProps) {
  const [nameInput, setNameInput] = useState(userName);
  const [savingName, setSavingName] = useState(false);

  const [focusMinsInput, setFocusMinsInput] = useState<number>(defaultFocusMinutes);
  const [confirmDeletesInput, setConfirmDeletesInput] =
    useState<boolean>(confirmDeletes);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setSavingName(true);
    try {
      await onUpdateDisplayName(nameInput.trim());
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePrefs = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await onUpdatePreferences({
        defaultFocusMinutes: Math.max(5, Math.min(180, Number(focusMinsInput) || 50)),
        confirmDeletes: confirmDeletesInput,
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleExportJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      source: isDemoMode ? 'demo' : 'private_account',
      user: { displayName: userName, email: userEmail },
      data: snapshot,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `registro-cero-backup-${getTodayIsoDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <span className="font-mono text-[11px] text-[#F5C400] tracking-[0.12em]">
          AJUSTES DEL SISTEMA PERSONAL
        </span>
        <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
          Configuración
        </h2>
        <p className="mt-1 text-xs text-[#777777]">
          Perfil de usuario, preferencias operativas, respaldo portátil de datos e instalación móvil.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Perfil del usuario */}
        <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6 space-y-5">
          <SectionHeader
            index="01."
            title="Perfil e identidad"
            subtitle="Nombre visible en el tablero y cuenta de acceso"
          />

          <form onSubmit={handleSaveName} className="space-y-4">
            <div>
              <label
                htmlFor="cfg-name"
                className="block font-mono text-[11px] text-[#777777] mb-1.5"
              >
                NOMBRE DE OBSERVADOR
              </label>
              <input
                id="cfg-name"
                type="text"
                maxLength={80}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-sm text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            <div>
              <span className="block font-mono text-[11px] text-[#777777] mb-1.5">
                CORREO ELECTRÓNICO
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0A0A0A] border border-[#F2F0E9]/10 px-3.5 py-2.5 text-xs font-mono">
                <span className="text-[#F2F0E9] truncate">{userEmail}</span>
                <span
                  className={
                    emailVerified ? 'text-[#F5C400]' : 'text-[#777777]'
                  }
                >
                  {emailVerified ? 'VERIFICADO' : 'SIN VERIFICAR'}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingName}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingName ? 'Guardando...' : 'Guardar nombre'}</span>
            </button>
          </form>
        </section>

        {/* Preferencias operativas */}
        <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6 space-y-5">
          <SectionHeader
            index="02."
            title="Preferencias del sistema"
            subtitle="Comportamiento predeterminado de enfoque y borrado"
          />

          <form onSubmit={handleSavePrefs} className="space-y-4">
            <div>
              <label
                htmlFor="cfg-focus-mins"
                className="block font-mono text-[11px] text-[#777777] mb-1.5"
              >
                DURACIÓN BASE DEL MODO ENFOQUE (MINUTOS)
              </label>
              <input
                id="cfg-focus-mins"
                type="number"
                min={5}
                max={180}
                value={focusMinsInput}
                onChange={(e) => setFocusMinsInput(Number(e.target.value))}
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-sm font-mono text-[#F2F0E9] tabular-nums focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 border border-[#F2F0E9]/10 bg-[#0A0A0A] cursor-pointer">
              <input
                type="checkbox"
                checked={confirmDeletesInput}
                onChange={(e) => setConfirmDeletesInput(e.target.checked)}
                className="mt-0.5 accent-[#F5C400]"
              />
              <div>
                <span className="block text-xs font-medium text-[#F2F0E9]">
                  Confirmación en dos pasos al eliminar registros
                </span>
                <span className="block mt-0.5 text-[11px] text-[#777777]">
                  Evita borrados accidentales en Diario, Proyectos y Laboratorio.
                </span>
              </div>
            </label>

            <button
              type="submit"
              disabled={savingPrefs}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingPrefs ? 'Guardando...' : 'Guardar preferencias'}</span>
            </button>
          </form>
        </section>

        {/* PWA & Android Capacitor readiness */}
        <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6 space-y-4">
          <SectionHeader
            index="03."
            title="Aplicación móvil y PWA"
            subtitle="Instalación directa en escritorio/móvil y preparación Android"
          />

          <div className="flex items-start gap-3 text-xs text-[#777777] leading-relaxed">
            <Smartphone className="w-4 h-4 text-[#F5C400] shrink-0 mt-0.5" />
            <p>
              REGISTRO CERO está configurado como Aplicación Web Progresiva (PWA) instalable con soporte offline para activos y UI. Además, su arquitectura modular sobre Vite y TypeScript permite empaquetarlo directamente en Android mediante Capacitor.
            </p>
          </div>

          <div className="pt-2">
            <PWAInstallButton />
          </div>
        </section>

        {/* Exportación JSON y cierre de sesión */}
        <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6 space-y-5">
          <SectionHeader
            index="04."
            title="Respaldo y seguridad"
            subtitle="Propiedad total de tus datos y cierre de sesión"
          />

          <div className="space-y-3">
            <p className="text-xs text-[#777777] leading-relaxed">
              Descarga en cualquier momento una copia íntegra en formato JSON con tus entradas del diario, hábitos, métricas, objetivos, proyectos, episodios, sesiones de enfoque y metadatos del archivo.
            </p>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] border border-[#F2F0E9]/20 bg-[#0A0A0A] text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar respaldo completo (JSON)</span>
            </button>
          </div>

          <div className="pt-4 border-t border-[#F2F0E9]/10 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[#777777]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F5C400]" />
              <span>CUENTA AISLADA POR UID EN FIRESTORE</span>
            </span>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] border border-[#F2F0E9]/15 text-xs font-mono text-[#777777] hover:text-[#F5C400] hover:border-[#F5C400]/50 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
