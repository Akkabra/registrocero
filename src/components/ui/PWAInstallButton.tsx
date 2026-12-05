import { Download, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    install,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return compact ? null : (
      <span className="font-mono text-xs text-[#F5C400]">
        APLICACIÓN INSTALADA (MODO STANDALONE)
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center gap-2 border border-[#F5C400] bg-[#F5C400] text-[#0A0A0A] font-semibold transition-colors hover:bg-[#F2F0E9] hover:border-[#F2F0E9] whitespace-nowrap ${
          compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2.5 min-h-[42px] text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
        <span>Instalar aplicación</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center gap-2 border border-[#F2F0E9]/20 text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors whitespace-nowrap ${
            compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2.5 min-h-[42px] text-xs'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>Instalar en iOS</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm border border-[#F2F0E9]/15 bg-[#111111] p-6">
              <p className="font-mono text-[11px] text-[#F5C400]">
                INSTALACIÓN EN SAFARI (iOS)
              </p>
              <h3 className="mt-1.5 font-sans text-base font-semibold text-[#F2F0E9]">
                Añadir REGISTRO CERO a tu pantalla de inicio
              </h3>
              <ol className="mt-3 space-y-2 text-xs text-[#777777] list-decimal list-inside leading-relaxed">
                <li>
                  Pulsa el botón <span className="text-[#F2F0E9]">Compartir</span> en
                  la barra inferior de Safari.
                </li>
                <li>
                  Desplázate y selecciona{' '}
                  <span className="text-[#F2F0E9]">Añadir a pantalla de inicio</span>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full py-2.5 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (compact) return null;

  return (
    <div className="space-y-3 border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4">
      {isInAppBrowser && (
        <p className="font-mono text-[11px] text-[#F5C400] leading-relaxed">
          Abriste la app dentro de un navegador interno (WhatsApp, Telegram u otro). Pulsa{' '}
          <span className="text-[#F2F0E9]">⋮ → Abrir en Chrome</span> para habilitar la instalación directa.
        </p>
      )}

      <p className="font-mono text-[11px] text-[#F2F0E9]">
        {isAndroid
          ? 'INSTALACIÓN MANUAL EN ANDROID (CHROME / EDGE)'
          : 'INSTALACIÓN MANUAL EN CHROME / EDGE'}
      </p>

      {isAndroid ? (
        <ol className="space-y-1.5 text-xs text-[#777777] list-decimal list-inside leading-relaxed">
          <li>
            Toca el menú <span className="text-[#F2F0E9]">⋮</span> en la esquina superior derecha de Chrome.
          </li>
          <li>
            Elige <span className="text-[#F2F0E9]">Instalar aplicación</span> o{' '}
            <span className="text-[#F2F0E9]">Añadir a la pantalla de inicio</span>.
          </li>
          <li>
            Confirma pulsando <span className="text-[#F2F0E9]">Instalar</span>.
          </li>
        </ol>
      ) : (
        <p className="text-xs text-[#777777] leading-relaxed">
          En Chrome o Edge, abre el menú <span className="text-[#F2F0E9]">⋮</span> (o el icono de instalar en la barra de direcciones) y selecciona{' '}
          <span className="text-[#F2F0E9]">Instalar REGISTRO CERO</span>. Si estás en Android, abre esta misma URL en Chrome y toca{' '}
          <span className="text-[#F2F0E9]">⋮ → Añadir a la pantalla de inicio → Instalar</span>.
        </p>
      )}
    </div>
  );
}
