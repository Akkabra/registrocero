import { NodoFigure } from '../brand/NodoFigure';

interface ConfirmToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function ConfirmToast({ message, onDismiss }: ConfirmToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-3 bg-[#141414] border border-[#F5C400]/50 px-4 py-3 max-w-sm"
    >
      <NodoFigure variant="confirmed" size="sm" animated={false} className="w-8 h-10 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] text-[#F5C400] tracking-[0.12em]">
          REGISTRADO
        </p>
        <p className="text-xs text-[#F2F0E9] mt-0.5 leading-snug">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="font-mono text-[11px] text-[#777777] hover:text-[#F2F0E9] px-2 py-1"
      >
        Cerrar
      </button>
    </div>
  );
}
