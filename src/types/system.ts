export type ModuleId =
  | 'dashboard'
  | 'diario'
  | 'metricas'
  | 'laboratorio'
  | 'archivo'
  | 'proyectos'
  | 'enfoque'
  | 'configuracion';

export interface ModuleDefinition {
  id: ModuleId;
  code: string;
  label: string;
  shortLabel: string;
  phase: number;
  phaseStatus: 'active' | 'planned';
  summary: string;
  plannedCapabilities: string[];
  privacyBoundary: 'private' | 'creative' | 'system';
}

export type ProjectStatus = 'PENDIENTE' | 'EN CURSO' | 'EN PAUSA' | 'COMPLETADO';
export type ProjectPriority = 'ALTA' | 'MEDIA' | 'BAJA';

export type EpisodeStage =
  | 'IDEA'
  | 'GUION'
  | 'STORYBOARD'
  | 'PRODUCCIÓN'
  | 'EDICIÓN'
  | 'TERMINADO';

export type ArchiveCategory =
  | 'Imagen'
  | 'Ilustración'
  | 'Personaje'
  | 'Animación'
  | 'Audio'
  | 'SFX'
  | 'Logotipo'
  | 'Referencia'
  | 'Prompt'
  | 'Documento';

export interface JournalEntrySummary {
  id: string;
  code: string;
  title: string;
  excerpt: string;
  content?: string;
  createdAt: string;
  tags: string[];
  status: 'borrador' | 'archivado';
  mood?: string;
  isDemo?: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  completedToday: boolean;
  streakDays: number;
  targetFrequency: string;
  lastCompletedDate?: string;
  active?: boolean;
  isDemo?: boolean;
}

export interface MetricLogItem {
  id: string;
  date: string;
  energy: number;
  focus: number;
  mood: string;
  observation: string;
  createdAt: string;
}

export interface GoalItem {
  id: string;
  code: string;
  title: string;
  dueDate: string;
  progressPercent: number;
  category: 'Personal' | 'Audiovisual' | 'Sistema';
  isDemo?: boolean;
}

export interface ProjectTaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectSummary {
  id: string;
  code: string;
  title: string;
  status: ProjectStatus;
  completedTasks: number;
  totalTasks: number;
  dueDate: string;
  domain: 'Audiovisual' | 'Personal' | 'Archivo';
  priority?: ProjectPriority;
  notes?: string;
  tasks?: ProjectTaskItem[];
  isDemo?: boolean;
}

export interface EpisodeScene {
  id: string;
  number: number;
  title: string;
  visualDescription: string;
  narration: string;
  duration: string;
  status: 'pendiente' | 'listo';
}

export interface EpisodePrompt {
  id: string;
  tool: string;
  prompt: string;
}

export interface LabEpisodePreview {
  id: string;
  code: string;
  title: string;
  description?: string;
  script?: string;
  productionNotes?: string;
  stage: EpisodeStage;
  estimatedDuration: string;
  scenesCount: number;
  scenes?: EpisodeScene[];
  aiPrompts?: EpisodePrompt[];
  linkedAssetIds?: string[];
  createdAt?: string;
  isDemo?: boolean;
}

export interface ArchiveAssetItem {
  id: string;
  title: string;
  folder: string;
  category: ArchiveCategory;
  tags: string[];
  mimeType: string;
  sizeBytes: number;
  notes: string;
  promptText?: string;
  externalUrl?: string;
  linkedEpisodeCode?: string;
  hasLocalBlob: boolean;
  createdAt: string;
}

export interface FocusSessionItem {
  id: string;
  durationMinutes: number;
  activity: string;
  projectId: string;
  projectTitle: string;
  date: string;
  createdAt: string;
}

export interface DailyActivitySummary {
  entriesLoggedToday: number;
  habitsCompleted: number;
  habitsTotal: number;
  focusMinutesToday: number;
  activeProjectsCount: number;
}

export interface DashboardSnapshot {
  dailyThought: string;
  dailyThoughtUpdatedAt: string;
  entries: JournalEntrySummary[];
  habits: HabitItem[];
  metricLogs?: MetricLogItem[];
  goals: GoalItem[];
  projects: ProjectSummary[];
  episodes: LabEpisodePreview[];
  archiveItems?: ArchiveAssetItem[];
  focusSessions?: FocusSessionItem[];
  focusMinutesToday: number;
}
