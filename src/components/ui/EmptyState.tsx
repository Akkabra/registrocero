import { NodoFigure, NodoVariant } from '../brand/NodoFigure';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  nodoVariant?: NodoVariant;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  nodoVariant = 'empty',
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center border border-[#F2F0E9]/10 bg-[#0E0E0E] ${
        compact ? 'px-6 py-8' : 'px-6 py-12'
      }`}
    >
      <NodoFigure variant={nodoVariant} size={compact ? 'sm' : 'md'} />
      <h3 className="mt-4 font-sans text-sm font-semibold text-[#F2F0E9]">
        {title}
      </h3>
      <p className="mt-1.5 text-xs text-[#777777] max-w-sm leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 min-h-[40px] border border-[#F2F0E9]/20 text-xs font-medium text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F5C400]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
