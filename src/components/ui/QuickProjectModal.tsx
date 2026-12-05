import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ProjectSummary } from '../../types/system';

interface QuickProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (project: ProjectSummary) => void;
}

export function QuickProjectModal({
  isOpen,
  onClose,
  onSave,
}: QuickProjectModalProps) {
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState<ProjectSummary['domain']>('Audiovisual');
  const [dueDate, setDueDate] = useState('2026-12-30');
  const [totalTasks, setTotalTasks] = useState('5');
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
    if (!title.trim()) {
      setError('Indica un nombre para el proyecto.');
      return;
    }

    const parsedTasks = Math.max(1, Math.min(30, Number(totalTasks) || 5));

    const newProject: ProjectSummary = {
      id: `proj-${Date.now()}`,
      code: `PRJ-${String(Math.floor(10 + Math.random() * 89))}`,
      title: title.trim(),
      status: 'EN CURSO',
      completedTasks: 0,
      totalTasks: parsedTasks,
      dueDate,
      domain,
      isDemo: false,
    };

    onSave(newProject);
    setTitle('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-project-title"
    >
      <div className="w-full max-w-md bg-[#111111] border border-[#F2F0E9]/15 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#F2F0E9]/10">
          <div>
            <span className="font-mono text-[11px] text-[#F5C400]">
              ACCESO RÁPIDO · PROYECTO
            </span>
            <h2
              id="quick-project-title"
              className="mt-1 font-sans text-base font-semibold text-[#F2F0E9]"
            >
              Crear proyecto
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
              htmlFor="project-title"
              className="block font-mono text-[11px] text-[#777777] mb-1.5"
            >
              NOMBRE DEL PROYECTO
            </label>
            <input
              id="project-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ej. Secuencia de apertura EP-03"
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="project-domain"
                className="block font-mono text-[11px] text-[#777777] mb-1.5"
              >
                ÁREA
              </label>
              <select
                id="project-domain"
                value={domain}
                onChange={(e) =>
                  setDomain(e.target.value as ProjectSummary['domain'])
                }
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2.5 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              >
                <option value="Audiovisual">Audiovisual</option>
                <option value="Personal">Personal</option>
                <option value="Archivo">Archivo</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="project-tasks"
                className="block font-mono text-[11px] text-[#777777] mb-1.5"
              >
                TAREAS INICIALES
              </label>
              <input
                id="project-tasks"
                type="number"
                min={1}
                max={30}
                value={totalTasks}
                onChange={(e) => setTotalTasks(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono tabular-nums text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="project-due"
              className="block font-mono text-[11px] text-[#777777] mb-1.5"
            >
              FECHA OBJETIVO
            </label>
            <input
              id="project-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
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
              Crear proyecto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
