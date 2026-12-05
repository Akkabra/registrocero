import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { JournalEntrySummary } from '../../types/system';

interface RecentEntriesWidgetProps {
  entries: JournalEntrySummary[];
  loadingData?: boolean;
  onCreateEntry: () => void;
  onOpenJournal: () => void;
}

export function RecentEntriesWidget({
  entries,
  loadingData = false,
  onCreateEntry,
  onOpenJournal,
}: RecentEntriesWidgetProps) {
  return (
    <section
      aria-label="Últimos registros"
      className="bg-[#111111] border border-[#F2F0E9]/10 p-6 flex flex-col h-full"
    >
      <SectionHeader
        index="02."
        title="Últimos registros"
        subtitle="Entradas recientes del archivo privado"
        action={
          <button
            type="button"
            onClick={onOpenJournal}
            className="font-mono text-[11px] text-[#777777] hover:text-[#F5C400] transition-colors whitespace-nowrap"
          >
            Ir al Diario →
          </button>
        }
      />

      <div className="mt-4 flex-1">
        {loadingData ? (
          <div className="space-y-4 py-2" aria-label="Cargando registros">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="pb-4 border-b border-[#F2F0E9]/10 last:border-b-0 space-y-2 animate-pulse"
              >
                <div className="h-3 w-40 bg-[#1B1B1B]" />
                <div className="h-4 w-3/4 bg-[#1F1F1F]" />
                <div className="h-3 w-full bg-[#171717]" />
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            compact
            nodoVariant="empty"
            title="Archivo personal vacío"
            description="Aún no hay entradas registradas. Crea una primera observación para iniciar tu cronología privada."
            actionLabel="Crear primer registro"
            onAction={onCreateEntry}
          />
        ) : (
          <ul className="divide-y divide-[#F2F0E9]/10">
            {entries.slice(0, 4).map((entry) => {
              const dateLabel = new Intl.DateTimeFormat('es-ES', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(entry.createdAt));

              return (
                <li key={entry.id} className="py-3 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    onClick={onOpenJournal}
                    className="w-full text-left p-2.5 -mx-2.5 hover:bg-[#161616] transition-colors duration-150 group focus-visible:outline-2 focus-visible:outline-[#F5C400]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#777777]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[#F5C400] tabular-nums">
                          {entry.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{dateLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{entry.status}</span>
                      </div>

                      {entry.tags.length > 0 && (
                        <span className="text-[#777777]">
                          {entry.tags.join(' / ')}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-sans text-sm font-semibold text-[#F2F0E9] group-hover:text-[#F5C400] transition-colors">
                      {entry.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#777777] leading-relaxed line-clamp-2">
                      {entry.excerpt}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
