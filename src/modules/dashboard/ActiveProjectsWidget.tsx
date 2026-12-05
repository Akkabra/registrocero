import { Timer } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProjectSummary } from '../../types/system';

interface ActiveProjectsWidgetProps {
  projects: ProjectSummary[];
  onCreateProject: () => void;
  onOpenProjects: () => void;
  onStartFocusForProject: (project: ProjectSummary) => void;
}

export function ActiveProjectsWidget({
  projects,
  onCreateProject,
  onOpenProjects,
  onStartFocusForProject,
}: ActiveProjectsWidgetProps) {
  return (
    <section
      aria-label="Proyectos activos"
      className="bg-[#111111] border border-[#F2F0E9]/10 p-6 flex flex-col h-full"
    >
      <SectionHeader
        index="03."
        title="Proyectos activos"
        subtitle="Frentes personales y producción audiovisual"
        action={
          <button
            type="button"
            onClick={onOpenProjects}
            className="font-mono text-[11px] text-[#777777] hover:text-[#F5C400] transition-colors whitespace-nowrap"
          >
            Ver Proyectos →
          </button>
        }
      />

      <div className="mt-4 flex-1">
        {projects.length === 0 ? (
          <EmptyState
            compact
            nodoVariant="idle"
            title="Sin proyectos activos"
            description="Crea un proyecto audiovisual o personal para organizar tareas, prioridades y sesiones de enfoque."
            actionLabel="Crear proyecto"
            onAction={onCreateProject}
          />
        ) : (
          <ul className="divide-y divide-[#F2F0E9]/10">
            {projects.slice(0, 4).map((project) => {
              const pct =
                project.totalTasks > 0
                  ? Math.round((project.completedTasks / project.totalTasks) * 100)
                  : 0;

              return (
                <li key={project.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={onOpenProjects}
                      className="min-w-0 text-left group flex-1 focus-visible:outline-2 focus-visible:outline-[#F5C400]"
                    >
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#777777]">
                        <span className="text-[#F5C400] tabular-nums">
                          {project.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{project.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            project.status === 'EN CURSO'
                              ? 'text-[#F2F0E9]'
                              : 'text-[#777777]'
                          }
                        >
                          {project.status}
                        </span>
                      </div>

                      <h3 className="mt-1 font-sans text-sm font-semibold text-[#F2F0E9] group-hover:text-[#F5C400] truncate transition-colors">
                        {project.title}
                      </h3>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartFocusForProject(project)}
                      aria-label={`Iniciar enfoque en ${project.title}`}
                      title="Iniciar bloque de enfoque"
                      className="w-8 h-8 shrink-0 inline-flex items-center justify-center border border-[#F2F0E9]/10 text-[#777777] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors"
                    >
                      <Timer className="w-3.5 h-3.5" strokeWidth={1.7} />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1 bg-[#0A0A0A]">
                      <div
                        className="h-full bg-[#F5C400] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-[#777777] tabular-nums whitespace-nowrap">
                      {project.completedTasks}/{project.totalTasks} · {project.dueDate}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
