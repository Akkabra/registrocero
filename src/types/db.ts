import type { FieldValue, Timestamp } from 'firebase/firestore';
import type {
  ArchiveAssetItem,
  ArchiveCategory,
  ClipAspectRatio,
  ClipRole,
  DashboardSnapshot,
  EpisodePrompt,
  EpisodeScene,
  EpisodeStage,
  FocusSessionItem,
  GoalItem,
  HabitItem,
  JournalEntrySummary,
  LabEpisodePreview,
  MetricLogItem,
  ProjectPriority,
  ProjectStatus,
  ProjectSummary,
  ProjectTaskItem,
} from './system';

export type FirestoreTimestamp = Timestamp | FieldValue;
export type WithDocId<T> = T & { id: string };

export const DB_FIELD_LIMITS = {
  idMaxLength: 128,
  displayNameMaxLength: 80,
  emailMaxLength: 160,
  dailyThoughtMaxLength: 500,
  dateStringMaxLength: 40,
  codeMaxLength: 20,
  titleMaxLength: 160,
  excerptMaxLength: 2000,
  contentMaxLength: 12000,
  moodMaxLength: 40,
  tagsMaxCount: 5,
  tagMaxLength: 32,
  habitNameMaxLength: 120,
  habitFrequencyMaxLength: 40,
  dueDateMaxLength: 20,
  maxTasksCount: 500,
  maxTaskListCount: 40,
  maxStreakDays: 36500,
  notesMaxLength: 2000,
  observationMaxLength: 600,
  scriptMaxLength: 16000,
  productionNotesMaxLength: 3000,
  descriptionMaxLength: 1000,
  maxScenesCount: 40,
  maxPromptsCount: 20,
  maxLinkedAssetsCount: 20,
  folderMaxLength: 60,
  promptTextMaxLength: 3000,
  externalUrlMaxLength: 500,
  activityMaxLength: 200,
  hookTextMaxLength: 500,
  ctaTextMaxLength: 300,
} as const;

export const FIRESTORE_PATHS = {
  userProfile: (userId: string) => `users/${userId}/private/profile` as const,
  userPreferences: (userId: string) => `users/${userId}/private/preferences` as const,
  entriesCollection: (userId: string) => `users/${userId}/entries` as const,
  entryDoc: (userId: string, entryId: string) =>
    `users/${userId}/entries/${entryId}` as const,
  habitsCollection: (userId: string) => `users/${userId}/habits` as const,
  habitDoc: (userId: string, habitId: string) =>
    `users/${userId}/habits/${habitId}` as const,
  goalsCollection: (userId: string) => `users/${userId}/goals` as const,
  goalDoc: (userId: string, goalId: string) =>
    `users/${userId}/goals/${goalId}` as const,
  metricLogsCollection: (userId: string) => `users/${userId}/metricLogs` as const,
  metricLogDoc: (userId: string, logId: string) =>
    `users/${userId}/metricLogs/${logId}` as const,
  projectsCollection: (userId: string) => `users/${userId}/projects` as const,
  projectDoc: (userId: string, projectId: string) =>
    `users/${userId}/projects/${projectId}` as const,
  episodesCollection: (userId: string) => `users/${userId}/episodes` as const,
  episodeDoc: (userId: string, episodeId: string) =>
    `users/${userId}/episodes/${episodeId}` as const,
  archiveCollection: (userId: string) => `users/${userId}/archive` as const,
  archiveDoc: (userId: string, assetId: string) =>
    `users/${userId}/archive/${assetId}` as const,
  focusSessionsCollection: (userId: string) =>
    `users/${userId}/focusSessions` as const,
  focusSessionDoc: (userId: string, sessionId: string) =>
    `users/${userId}/focusSessions/${sessionId}` as const,
} as const;

export interface User {
  uid: string;
  displayName: string;
  email: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type UserProfileDoc = User;

export interface UserProfileSnapshot {
  uid: string;
  displayName: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserPreferencesDoc {
  ownerId: string;
  dailyThought: DashboardSnapshot['dailyThought'];
  dailyThoughtUpdatedAt: DashboardSnapshot['dailyThoughtUpdatedAt'];
  defaultFocusMinutes?: number;
  confirmDeletes?: boolean;
  updatedAt: FirestoreTimestamp;
}

export type JournalEntryStatus = JournalEntrySummary['status'];

export interface JournalEntry {
  ownerId: string;
  code: JournalEntrySummary['code'];
  title: JournalEntrySummary['title'];
  excerpt: JournalEntrySummary['excerpt'];
  content?: string;
  status: JournalEntryStatus;
  tags: JournalEntrySummary['tags'];
  mood?: JournalEntrySummary['mood'];
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type JournalEntryDoc = JournalEntry;

export type JournalEntryRecord = JournalEntrySummary & {
  ownerId: string;
  updatedAt: string;
};

export interface Habit {
  ownerId: string;
  name: HabitItem['name'];
  targetFrequency: HabitItem['targetFrequency'];
  streakDays: HabitItem['streakDays'];
  lastCompletedDate: string;
  active: boolean;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type HabitDoc = Habit;

export type HabitRecord = HabitItem & {
  ownerId: string;
  lastCompletedDate: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export interface GoalDoc {
  ownerId: string;
  code: GoalItem['code'];
  title: GoalItem['title'];
  dueDate: GoalItem['dueDate'];
  progressPercent: GoalItem['progressPercent'];
  category: GoalItem['category'];
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface MetricLogDoc {
  ownerId: string;
  date: string;
  energy: number;
  focus: number;
  mood: string;
  observation: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type ProjectDomain = ProjectSummary['domain'];

export interface Project {
  ownerId: string;
  code: ProjectSummary['code'];
  title: ProjectSummary['title'];
  status: ProjectStatus;
  domain: ProjectDomain;
  priority?: ProjectPriority;
  notes?: string;
  tasks?: ProjectTaskItem[];
  completedTasks: ProjectSummary['completedTasks'];
  totalTasks: ProjectSummary['totalTasks'];
  dueDate: ProjectSummary['dueDate'];
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type ProjectDoc = Project;

export type ProjectRecord = ProjectSummary & {
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};

export interface EpisodeDoc {
  ownerId: string;
  code: string;
  title: string;
  description: string;
  hookText?: string;
  ctaText?: string;
  targetWpm?: number;
  script: string;
  productionNotes: string;
  stage: EpisodeStage;
  estimatedDuration: string;
  scenes: EpisodeScene[];
  aiPrompts: EpisodePrompt[];
  linkedAssetIds: string[];
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface ArchiveAssetDoc {
  ownerId: string;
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
  durationSeconds?: number;
  clipRole?: ClipRole;
  trimStartSec?: number;
  trimEndSec?: number;
  aspectRatio?: ClipAspectRatio;
  hasLocalBlob: boolean;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface FocusSessionDoc {
  ownerId: string;
  durationMinutes: number;
  activity: string;
  projectId: string;
  projectTitle: string;
  date: string;
  createdAt: FirestoreTimestamp;
}

export type DashboardFirestoreSnapshot = Pick<
  DashboardSnapshot,
  'dailyThought' | 'dailyThoughtUpdatedAt' | 'entries' | 'habits' | 'projects'
> & {
  goals: GoalItem[];
  metricLogs: MetricLogItem[];
  episodes: LabEpisodePreview[];
  archiveItems: ArchiveAssetItem[];
  focusSessions: FocusSessionItem[];
  defaultFocusMinutes: number;
  confirmDeletes: boolean;
};
