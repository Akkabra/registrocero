import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  List,
  Lock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { JournalEntrySummary } from '../../types/system';

interface DiarioViewProps {
  entries: JournalEntrySummary[];
  confirmDeletes: boolean;
  onCreateEntry: (entry: JournalEntrySummary) => Promise<void>;
  onUpdateEntry: (entry: JournalEntrySummary) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
}

const MOOD_OPTIONS = ['Sereno', 'Enfocado', 'Reflexivo', 'Lúcido', 'Cansado', 'Inquieto'];

export function DiarioView({
  entries,
  confirmDeletes,
  onCreateEntry,
  onUpdateEntry,
  onDeleteEntry,
}: DiarioViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'archivado' | 'borrador'>('todos');
  const [selectedTag, setSelectedTag] = useState<string>('todas');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(null);

  const [calendarCursor, setCalendarCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Editor state
  const [editingEntry, setEditingEntry] = useState<JournalEntrySummary | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [mood, setMood] = useState('');
  const [status, setStatus] = useState<'archivado' | 'borrador'>('archivado');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => e.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (statusFilter !== 'todos' && entry.status !== statusFilter) return false;
      if (selectedTag !== 'todas' && !entry.tags.includes(selectedTag)) return false;
      if (selectedDateFilter) {
        const entryDate = entry.createdAt.slice(0, 10);
        if (entryDate !== selectedDateFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          entry.title.toLowerCase().includes(q) ||
          entry.excerpt.toLowerCase().includes(q) ||
          (entry.content || '').toLowerCase().includes(q) ||
          entry.tags.some((t) => t.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [entries, statusFilter, selectedTag, selectedDateFilter, searchQuery]);

  const openNewEditor = () => {
    setIsCreating(true);
    setEditingEntry(null);
    setTitle('');
    setContent('');
    setTagsInput('Observación');
    setMood('');
    setStatus('archivado');
    setFormError('');
  };

  const openExistingEditor = (entry: JournalEntrySummary) => {
    setIsCreating(false);
    setEditingEntry(entry);
    setTitle(entry.title);
    setContent(entry.content || entry.excerpt);
    setTagsInput(entry.tags.join(', '));
    setMood(entry.mood || '');
    setStatus(entry.status);
    setFormError('');
  };

  const closeEditor = () => {
    setIsCreating(false);
    setEditingEntry(null);
    setFormError('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormError('Escribe un título y el texto de tu entrada para guardar.');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 5);

    const trimmedContent = content.trim();
    const computedExcerpt =
      trimmedContent.length > 260
        ? `${trimmedContent.slice(0, 257)}...`
        : trimmedContent;

    setSaving(true);
    try {
      if (isCreating) {
        const nextNum = entries.length + 1;
        const newEntry: JournalEntrySummary = {
          id: `entry_${Date.now()}`,
          code: `REG-${String(nextNum).padStart(3, '0')}`,
          title: title.trim(),
          excerpt: computedExcerpt,
          content: trimmedContent,
          createdAt: new Date().toISOString(),
          tags: parsedTags.length > 0 ? parsedTags : ['Observación'],
          status,
          ...(mood ? { mood } : {}),
          isDemo: false,
        };
        await onCreateEntry(newEntry);
        setEditingEntry(newEntry);
        setIsCreating(false);
      } else if (editingEntry) {
        const updated: JournalEntrySummary = {
          ...editingEntry,
          title: title.trim(),
          excerpt: computedExcerpt,
          content: trimmedContent,
          tags: parsedTags.length > 0 ? parsedTags : ['Observación'],
          status,
          mood: mood || undefined,
        };
        await onUpdateEntry(updated);
        setEditingEntry(updated);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRequestDelete = async (id: string) => {
    if (confirmDeletes && pendingDeleteId !== id) {
      setPendingDeleteId(id);
      return;
    }
    await onDeleteEntry(id);
    setPendingDeleteId(null);
    if (editingEntry?.id === id) {
      closeEditor();
    }
  };

  // Calendar grid helpers
  const calendarDays = useMemo(() => {
    const year = calendarCursor.getFullYear();
    const month = calendarCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ iso: string | null; day: number | null; count: number }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, day: null, count: 0 });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const iso = `${year}-${mm}-${dd}`;
      const count = entries.filter((e) => e.createdAt.slice(0, 10) === iso).length;
      cells.push({ iso, day, count });
    }
    return cells;
  }, [calendarCursor, entries]);

  const monthTitle = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(calendarCursor);

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera del módulo privado */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#777777]">
              <Lock className="w-3.5 h-3.5 text-[#F5C400]" />
              <span>ESPACIO PRIVADO · AISLADO DEL LABORATORIO</span>
            </div>
            <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
              Diario personal
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Cronología privada de observaciones, reflexiones y borradores personales.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Modo de visualización del diario"
              className="inline-flex p-1 bg-[#0A0A0A] border border-[#F2F0E9]/10"
            >
              <button
                type="button"
                onClick={() => {
                  setViewMode('list');
                  setSelectedDateFilter(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#1A1A1A] text-[#F5C400]'
                    : 'text-[#777777] hover:text-[#F2F0E9]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Cronología</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-colors ${
                  viewMode === 'calendar'
                    ? 'bg-[#1A1A1A] text-[#F5C400]'
                    : 'text-[#777777] hover:text-[#F2F0E9]'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>Calendario</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openNewEditor}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" strokeWidth={2.2} />
              <span>Nueva entrada</span>
            </button>
          </div>
        </div>

        {/* Barra de búsqueda y filtros */}
        <div className="mt-5 pt-4 border-t border-[#F2F0E9]/10 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, contenido o etiqueta..."
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 pl-10 pr-3.5 py-2 min-h-[40px] text-xs text-[#F2F0E9] placeholder:text-[#777777] focus:outline-none focus:border-[#F5C400]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'todos' | 'archivado' | 'borrador')
              }
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 min-h-[40px] text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            >
              <option value="todos">Estado: Todos ({entries.length})</option>
              <option value="archivado">Archivados</option>
              <option value="borrador">Borradores</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por etiqueta"
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 min-h-[40px] text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            >
              <option value="todas">Etiqueta: Todas</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Vista de Calendario opcional */}
      {viewMode === 'calendar' && (
        <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#F2F0E9]/10">
            <h3 className="font-sans text-sm font-semibold capitalize text-[#F2F0E9]">
              {monthTitle}
            </h3>
            <div className="flex items-center gap-2">
              {selectedDateFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter(null)}
                  className="font-mono text-[11px] text-[#F5C400] hover:underline mr-2"
                >
                  Ver todo el mes
                </button>
              )}
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() =>
                  setCalendarCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
                  )
                }
                className="w-9 h-9 border border-[#F2F0E9]/15 inline-flex items-center justify-center text-[#F2F0E9] hover:border-[#F5C400]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() =>
                  setCalendarCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
                  )
                }
                className="w-9 h-9 border border-[#F2F0E9]/15 inline-flex items-center justify-center text-[#F2F0E9] hover:border-[#F5C400]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center font-mono text-[11px] text-[#777777]">
            {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
            {calendarDays.map((cell, idx) => {
              if (!cell.iso || !cell.day) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const isSelected = selectedDateFilter === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() =>
                    setSelectedDateFilter((prev) =>
                      prev === cell.iso ? null : cell.iso
                    )
                  }
                  className={`h-11 border flex flex-col items-center justify-center transition-colors ${
                    isSelected
                      ? 'border-[#F5C400] bg-[#1D1A0D] text-[#F5C400]'
                      : cell.count > 0
                        ? 'border-[#F2F0E9]/25 bg-[#0A0A0A] text-[#F2F0E9] hover:border-[#F5C400]'
                        : 'border-[#F2F0E9]/10 bg-[#0A0A0A] text-[#777777] hover:border-[#F2F0E9]/25'
                  }`}
                >
                  <span className="tabular-nums text-xs">{cell.day}</span>
                  {cell.count > 0 && (
                    <span className="text-[9px] text-[#F5C400] tabular-nums leading-none mt-0.5">
                      {cell.count} reg
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Cuerpo principal: Lista cronológica + Editor lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lista de entradas */}
        <section
          aria-label="Entradas del diario"
          className={`${
            isCreating || editingEntry ? 'lg:col-span-5' : 'lg:col-span-12'
          } border border-[#F2F0E9]/10 bg-[#111111] p-6`}
        >
          <SectionHeader
            index="01."
            title="Historial cronológico"
            subtitle={
              selectedDateFilter
                ? `Filtrado al ${selectedDateFilter} · ${filteredEntries.length} entradas`
                : `${filteredEntries.length} entradas encontradas`
            }
          />

          <div className="mt-4">
            {filteredEntries.length === 0 ? (
              <EmptyState
                compact
                nodoVariant="empty"
                title="Sin entradas que coincidan"
                description="Crea una nueva observación privada o ajusta los filtros de búsqueda."
                actionLabel="Escribir primera entrada"
                onAction={openNewEditor}
              />
            ) : (
              <ul className="divide-y divide-[#F2F0E9]/10">
                {filteredEntries.map((entry) => {
                  const isSelected = editingEntry?.id === entry.id;
                  const formatted = new Intl.DateTimeFormat('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }).format(new Date(entry.createdAt));

                  return (
                    <li key={entry.id} className="py-4 first:pt-2 last:pb-1">
                      <button
                        type="button"
                        onClick={() => openExistingEditor(entry)}
                        className={`w-full text-left p-3 -mx-3 transition-colors ${
                          isSelected
                            ? 'bg-[#191919] border border-[#F5C400]/40'
                            : 'hover:bg-[#151515] border border-transparent'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#777777]">
                          <span className="flex items-center gap-2">
                            <span className="text-[#F5C400] tabular-nums">
                              {entry.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatted}</span>
                          </span>
                          <span className="uppercase">
                            {entry.status}
                            {entry.mood ? ` · ${entry.mood}` : ''}
                          </span>
                        </div>

                        <h3 className="mt-1.5 font-sans text-sm font-semibold text-[#F2F0E9]">
                          {entry.title}
                        </h3>

                        <p className="mt-1 text-xs text-[#777777] leading-relaxed line-clamp-2">
                          {entry.excerpt}
                        </p>

                        {entry.tags.length > 0 && (
                          <p className="mt-2 font-mono text-[10px] text-[#777777]">
                            {entry.tags.join(' / ')}
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Editor de entrada */}
        {(isCreating || editingEntry) && (
          <section
            aria-label="Editor de diario"
            className="lg:col-span-7 border border-[#F2F0E9]/15 bg-[#111111] p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#F2F0E9]/10">
              <div>
                <span className="font-mono text-[11px] text-[#F5C400]">
                  {isCreating
                    ? 'NUEVA ENTRADA PRIVADA'
                    : `EDITANDO ${editingEntry?.code}`}
                </span>
                <h3 className="mt-1 font-sans text-base font-semibold text-[#F2F0E9]">
                  {isCreating ? 'Registro de observación' : editingEntry?.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {editingEntry && (
                  <button
                    type="button"
                    onClick={() => handleRequestDelete(editingEntry.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border transition-colors ${
                      pendingDeleteId === editingEntry.id
                        ? 'border-[#F5C400] bg-[#F5C400] text-[#0A0A0A] font-semibold'
                        : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F5C400] hover:border-[#F5C400]/40'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {pendingDeleteId === editingEntry.id
                        ? 'Confirmar borrado'
                        : 'Eliminar'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeEditor}
                  className="px-3 py-1.5 text-xs font-mono text-[#777777] hover:text-[#F2F0E9]"
                >
                  Cerrar
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="diario-title"
                  className="block font-mono text-[11px] text-[#777777] mb-1.5"
                >
                  TÍTULO
                </label>
                <input
                  id="diario-title"
                  type="text"
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Título breve de la observación..."
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-sm text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                />
              </div>

              <div>
                <label
                  htmlFor="diario-content"
                  className="block font-mono text-[11px] text-[#777777] mb-1.5"
                >
                  CONTENIDO
                </label>
                <textarea
                  id="diario-content"
                  rows={9}
                  maxLength={12000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Escribe libremente con precisión y calma..."
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-3.5 text-sm text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="diario-tags"
                    className="block font-mono text-[11px] text-[#777777] mb-1.5"
                  >
                    ETIQUETAS
                  </label>
                  <input
                    id="diario-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Observación, Rutina"
                    className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="diario-mood"
                    className="block font-mono text-[11px] text-[#777777] mb-1.5"
                  >
                    ESTADO DE ÁNIMO (OPCIONAL)
                  </label>
                  <select
                    id="diario-mood"
                    value={mood}
                    onChange={(e) => setMood(e.target.value)}
                    className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                  >
                    <option value="">Sin especificar</option>
                    {MOOD_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block font-mono text-[11px] text-[#777777] mb-1.5">
                    ESTADO DE ARCHIVO
                  </span>
                  <div className="grid grid-cols-2 p-0.5 bg-[#0A0A0A] border border-[#F2F0E9]/15">
                    <button
                      type="button"
                      onClick={() => setStatus('archivado')}
                      className={`py-1.5 text-xs font-mono ${
                        status === 'archivado'
                          ? 'bg-[#F2F0E9] text-[#0A0A0A] font-semibold'
                          : 'text-[#777777]'
                      }`}
                    >
                      Archivar
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus('borrador')}
                      className={`py-1.5 text-xs font-mono ${
                        status === 'borrador'
                          ? 'bg-[#F5C400] text-[#0A0A0A] font-semibold'
                          : 'text-[#777777]'
                      }`}
                    >
                      Borrador
                    </button>
                  </div>
                </div>
              </div>

              {formError && (
                <p className="text-xs font-mono text-[#F5C400]" role="alert">
                  {formError}
                </p>
              )}

              <div className="pt-3 border-t border-[#F2F0E9]/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeEditor}
                  className="px-4 py-2 text-xs text-[#777777] hover:text-[#F2F0E9]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Guardando...' : 'Guardar entrada'}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
