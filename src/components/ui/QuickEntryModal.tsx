import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { JournalEntrySummary } from '../../types/system';

interface QuickEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: JournalEntrySummary) => void;
}

export function QuickEntryModal({
  isOpen,
  onClose,
  onSave,
}: QuickEntryModalProps) {
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [tagInput, setTagInput] = useState('Observación');
  const [status, setStatus] = useState<'archivado' | 'borrador'>('archivado');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !excerpt.trim()) {
      setError('Escribe un título y una observación breve para guardar el registro.');
      return;
    }

    const tags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 3);

    const fullText = excerpt.trim();
    const shortExcerpt =
      fullText.length > 260 ? `${fullText.slice(0, 257)}...` : fullText;

    const newEntry: JournalEntrySummary = {
      id: `entry-${Date.now()}`,
      code: `REG-${String(Math.floor(100 + Math.random() * 899))}`,
      title: title.trim(),
      excerpt: shortExcerpt,
      content: fullText,
      createdAt: new Date().toISOString(),
      tags: tags.length > 0 ? tags : ['Observación'],
      status,
      isDemo: false,
    };

    onSave(newEntry);
    setTitle('');
    setExcerpt('');
    setTagInput('Observación');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-entry-title"
    >
      <div className="w-full max-w-lg bg-[#111111] border border-[#F2F0E9]/15 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#F2F0E9]/10">
          <div>
            <span className="font-mono text-[11px] text-[#F5C400]">
              ACCESO RÁPIDO · REGISTRO
            </span>
            <h2
              id="quick-entry-title"
              className="mt-1 font-sans text-base font-semibold text-[#F2F0E9]"
            >
              Nuevo registro de observación
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="w-10 h-10 inline-flex items-center justify-center text-[#777777] hover:text-[#F2F0E9] focus-visible:outline-2 focus-visible:outline-[#F5C400]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="entry-title"
              className="block font-mono text-[11px] text-[#777777] mb-1.5"
            >
              TÍTULO
            </label>
            <input
              id="entry-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ej. Lectura de campo al amanecer"
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400]"
            />
          </div>

          <div>
            <label
              htmlFor="entry-excerpt"
              className="block font-mono text-[11px] text-[#777777] mb-1.5"
            >
              OBSERVACIÓN
            </label>
            <textarea
              id="entry-excerpt"
              rows={4}
              value={excerpt}
              onChange={(e) => {
                setExcerpt(e.target.value);
                if (error) setError('');
              }}
              placeholder="Describe sin adornos lo observado..."
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="entry-tags"
                className="block font-mono text-[11px] text-[#777777] mb-1.5"
              >
                ETIQUETAS (SEPARADAS POR COMA)
              </label>
              <input
                id="entry-tags"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            <div>
              <span className="block font-mono text-[11px] text-[#777777] mb-1.5">
                ESTADO
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0A0A0A] border border-[#F2F0E9]/15">
                <button
                  type="button"
                  onClick={() => setStatus('archivado')}
                  className={`py-1.5 text-xs font-mono transition-colors ${
                    status === 'archivado'
                      ? 'bg-[#F2F0E9] text-[#0A0A0A] font-semibold'
                      : 'text-[#777777] hover:text-[#F2F0E9]'
                  }`}
                >
                  Archivar
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('borrador')}
                  className={`py-1.5 text-xs font-mono transition-colors ${
                    status === 'borrador'
                      ? 'bg-[#F5C400] text-[#0A0A0A] font-semibold'
                      : 'text-[#777777] hover:text-[#F2F0E9]'
                  }`}
                >
                  Borrador
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs font-mono text-[#F5C400]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[#F2F0E9]/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] text-xs font-medium text-[#777777] hover:text-[#F2F0E9] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 min-h-[40px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
            >
              Guardar registro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
