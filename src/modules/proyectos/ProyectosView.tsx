import { Check, Plus, Timer, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import {
  ProjectPriority,
  ProjectStatus,
  ProjectSummary,
  ProjectTaskItem,
} from '../../types/system';

interface ProyectosViewProps {
  projects: ProjectSummary[];
  onCreateProject: () => void;
  onUpdateProject: (project: ProjectSummary) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onStartFocusForProject: (project: ProjectSummary) => void;
}

const STATUSES: ProjectStatus[] = [
  'PENDIENTE',
  'EN CURSO',
  'EN PAUSA',
  'COMPLETADO',
];

export function ProyectosView({
  projects,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onStartFocusForProject,
}: ProyectosViewProps) {
  const [statusFilter, setStatusFilter] = useState<'TODOS' | ProjectStatus>('TODOS');
  const [selectedId, setSelectedId] = useState<string | null>(
    projects[0]?.id ?? null
  );
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filteredProjects = useMemo(() => {
    if (statusFilter === 'TODOS') return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  const selectedProject =
    projects.find((p) => p.id === selectedId) ?? filteredProjects[0] ?? null;

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newTaskTitle.trim()) return;
    const tasks: ProjectTaskItem[] = [
      ...(selectedProject.tasks ?? []),
      {
        id: `task_${Date.now()}`,
        title: newTaskTitle.trim(),
        done: false,
      },
    ];
    await onUpdateProject({
      ...selectedProject,
      tasks,
      totalTasks: tasks.length,
      completedTasks: tasks.filter((t) => t.done).length,
    });
    setNewTaskTitle('');
  };

  const handleToggleTask = async (taskId: string) => {
    if (!selectedProject) return;
    const tasks = (selectedProject.tasks ?? []).map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    );
    await onUpdateProject({
      ...selectedProject,
      tasks,
      totalTasks: tasks.length,
      completedTasks: tasks.filter((t) => t.done).length,
    });
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!selectedProject) return;
    const tasks = (selectedProject.tasks ?? []).filter((t) => t.id !== taskId);
    await onUpdateProject({
      ...selectedProject,
      tasks,
      totalTasks: tasks.length,
      completedTasks: tasks.filter((t) => t.done).length,
    });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] text-[#F5C400] tracking-[0.12em]">
              ORGANIZACIÓN OPERATIVA
            </span>
            <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
              Proyectos personales
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Controla estados, tareas, prioridades, notas técnicas y sesiones de enfoque.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap self-start md:self-auto"
          >
            <Plus className="w-4 h-4" strokeWidth={2.2} />
            <span>Nuevo proyecto</span>
          </button>
        </div>

        {/* Filtro por estado */}
        <div className="mt-5 pt-4 border-t border-[#F2F0E9]/10 flex flex-wrap gap-1.5">
          {(['TODOS', ...STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                statusFilter === st
                  ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                  : 'border-[#F2F0E9]/10 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </section>

      {projects.length === 0 ? (
        <EmptyState
          nodoVariant="idle"
          title="Sin proyectos registrados"
          description="Crea tu primer proyecto personal o audiovisual para desglosar tareas, fechas límite y sesiones de enfoque."
          actionLabel="Crear primer proyecto"
          onAction={onCreateProject}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Lista de proyectos */}
          <section className="lg:col-span-5 border border-[#F2F0E9]/10 bg-[#111111] p-6">
            <SectionHeader
              index="01."
              title="Cartera de proyectos"
              subtitle={`${filteredProjects.length} visibles`}
            />

            <ul className="mt-4 divide-y divide-[#F2F0E9]/10">
              {filteredProjects.map((project) => {
                const isSelected = selectedProject?.id === project.id;
                const pct =
                  project.totalTasks > 0
                    ? Math.round((project.completedTasks / project.totalTasks) * 100)
                    : 0;
                return (
                  <li key={project.id} className="py-3 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(project.id);
                        setPendingDeleteId(null);
                      }}
                      className={`w-full text-left p-3 -mx-3 transition-colors ${
                        isSelected
                          ? 'bg-[#191919] border border-[#F5C400]/40'
                          : 'hover:bg-[#151515] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#777777]">
                        <span className="text-[#F5C400]">{project.code}</span>
                        <span>
                          {project.status} · {project.priority || 'MEDIA'}
                        </span>
                      </div>
                      <h3 className="mt-1 font-sans text-sm font-semibold text-[#F2F0E9]">
                        {project.title}
                      </h3>
                      <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[#777777] tabular-nums">
                        <span>
                          {project.domain} · {project.dueDate}
                        </span>
                        <span>
                          {project.completedTasks}/{project.totalTasks} ({pct}%)
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Detalle del proyecto seleccionado */}
          {selectedProject && (
            <section className="lg:col-span-7 border border-[#F2F0E9]/15 bg-[#111111] p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#F2F0E9]/10">
                <div>
                  <p className="font-mono text-[11px] text-[#F5C400]">
                    {selectedProject.code} · {selectedProject.domain}
                  </p>
                  <h3 className="mt-1 font-sans text-lg font-semibold text-[#F2F0E9]">
                    {selectedProject.title}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartFocusForProject(selectedProject)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F5C400]/40 text-xs font-mono text-[#F5C400] hover:bg-[#F5C400] hover:text-[#0A0A0A] transition-colors"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    <span>Enfocar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (pendingDeleteId !== selectedProject.id) {
                        setPendingDeleteId(selectedProject.id);
                        return;
                      }
                      onDeleteProject(selectedProject.id);
                      setPendingDeleteId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-mono transition-colors ${
                      pendingDeleteId === selectedProject.id
                        ? 'border-[#F5C400] bg-[#F5C400] text-[#0A0A0A] font-semibold'
                        : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F5C400]'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {pendingDeleteId === selectedProject.id
                        ? 'Confirmar'
                        : 'Eliminar'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Controles de estado, prioridad y fecha */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono text-[10px] text-[#777777] mb-1">
                    ESTADO
                  </label>
                  <select
                    value={selectedProject.status}
                    onChange={(e) =>
                      onUpdateProject({
                        ...selectedProject,
                        status: e.target.value as ProjectStatus,
                      })
                    }
                    className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] text-[#777777] mb-1">
                    PRIORIDAD
                  </label>
                  <select
                    value={selectedProject.priority || 'MEDIA'}
                    onChange={(e) =>
                      onUpdateProject({
                        ...selectedProject,
                        priority: e.target.value as ProjectPriority,
                      })
                    }
                    className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                  >
                    <option value="ALTA">ALTA</option>
                    <option value="MEDIA">MEDIA</option>
                    <option value="BAJA">BAJA</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] text-[#777777] mb-1">
                    FECHA OBJETIVO
                  </label>
                  <input
                    type="date"
                    value={selectedProject.dueDate}
                    onChange={(e) =>
                      onUpdateProject({
                        ...selectedProject,
                        dueDate: e.target.value,
                      })
                    }
                    className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                  />
                </div>
              </div>

              {/* Tareas del proyecto */}
              <div>
                <p className="font-mono text-[11px] text-[#777777] mb-2">
                  TAREAS ({selectedProject.completedTasks}/{selectedProject.totalTasks})
                </p>

                <form onSubmit={handleAddTask} className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Añadir nueva tarea concreta..."
                    className="flex-1 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
                  >
                    Añadir
                  </button>
                </form>

                {(selectedProject.tasks ?? []).length === 0 ? (
                  <p className="text-xs text-[#777777] border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4">
                    Este proyecto aún no tiene tareas desglosadas. Añade la primera arriba.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#F2F0E9]/10 border border-[#F2F0E9]/10 bg-[#0A0A0A]">
                    {(selectedProject.tasks ?? []).map((task) => (
                      <li
                        key={task.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task.id)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <span
                            className={`w-4 h-4 shrink-0 border flex items-center justify-center ${
                              task.done
                                ? 'bg-[#F5C400] border-[#F5C400] text-[#0A0A0A]'
                                : 'border-[#F2F0E9]/30'
                            }`}
                          >
                            {task.done && (
                              <Check className="w-3 h-3" strokeWidth={2.5} />
                            )}
                          </span>
                          <span
                            className={`text-xs truncate ${
                              task.done
                                ? 'text-[#777777] line-through'
                                : 'text-[#F2F0E9]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id)}
                          aria-label="Eliminar tarea"
                          className="text-[#777777] hover:text-[#F5C400] p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Notas del proyecto */}
              <div>
                <label className="block font-mono text-[11px] text-[#777777] mb-1.5">
                  NOTAS OPERATIVAS
                </label>
                <textarea
                  rows={4}
                  maxLength={2000}
                  defaultValue={selectedProject.notes || ''}
                  key={selectedProject.id}
                  onBlur={(e) => {
                    if (e.target.value !== (selectedProject.notes || '')) {
                      onUpdateProject({
                        ...selectedProject,
                        notes: e.target.value,
                      });
                    }
                  }}
                  placeholder="Notas técnicas, enlaces o decisiones del proyecto (se guardan al salir del campo)..."
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-3 text-xs text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
                />
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
