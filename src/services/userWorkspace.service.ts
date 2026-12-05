import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArchiveAssetDoc,
  DB_FIELD_LIMITS,
  EpisodeDoc,
  FIRESTORE_PATHS,
  FocusSessionDoc,
  GoalDoc,
  HabitDoc,
  JournalEntryDoc,
  MetricLogDoc,
  ProjectDoc,
  UserPreferencesDoc,
  UserProfileDoc,
  UserProfileSnapshot,
} from '../types/db';
import {
  ArchiveAssetItem,
  FocusSessionItem,
  GoalItem,
  HabitItem,
  JournalEntrySummary,
  LabEpisodePreview,
  MetricLogItem,
  ProjectSummary,
} from '../types/system';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore.errors';

export type UserProfileRecord = UserProfileSnapshot;

export interface UserPreferencesRecord {
  dailyThought: string;
  dailyThoughtUpdatedAt: string;
  defaultFocusMinutes: number;
  confirmDeletes: boolean;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, DB_FIELD_LIMITS.idMaxLength);
}

export const userWorkspaceService = {
  /* ------------------------------ Perfil & Ajustes ------------------------------ */
  async ensureUserProfile(
    uid: string,
    displayName: string,
    email: string
  ): Promise<UserProfileRecord> {
    const path = FIRESTORE_PATHS.userProfile(uid);
    const ref = doc(db, 'users', uid, 'private', 'profile');
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as UserProfileDoc;
        return {
          uid: data.uid,
          displayName: data.displayName,
          email: data.email,
        };
      }
      const cleanName =
        displayName.trim().slice(0, DB_FIELD_LIMITS.displayNameMaxLength) ||
        'Observador';
      const cleanEmail = email.trim().slice(0, DB_FIELD_LIMITS.emailMaxLength);
      const payload: UserProfileDoc = {
        uid,
        displayName: cleanName,
        email: cleanEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return {
        uid,
        displayName: cleanName,
        email: cleanEmail,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async updateUserDisplayName(
    uid: string,
    displayName: string,
    email: string
  ): Promise<string> {
    const path = FIRESTORE_PATHS.userProfile(uid);
    const ref = doc(db, 'users', uid, 'private', 'profile');
    const cleanName =
      displayName.trim().slice(0, DB_FIELD_LIMITS.displayNameMaxLength) ||
      'Observador';
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          displayName: cleanName,
          email: email.trim().slice(0, DB_FIELD_LIMITS.emailMaxLength),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid,
          displayName: cleanName,
          email: email.trim().slice(0, DB_FIELD_LIMITS.emailMaxLength),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return cleanName;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async getPreferences(uid: string): Promise<UserPreferencesRecord> {
    const path = FIRESTORE_PATHS.userPreferences(uid);
    const ref = doc(db, 'users', uid, 'private', 'preferences');
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return {
          dailyThought: '',
          dailyThoughtUpdatedAt: '',
          defaultFocusMinutes: 50,
          confirmDeletes: true,
        };
      }
      const data = snap.data() as Partial<UserPreferencesDoc>;
      return {
        dailyThought: typeof data.dailyThought === 'string' ? data.dailyThought : '',
        dailyThoughtUpdatedAt:
          typeof data.dailyThoughtUpdatedAt === 'string'
            ? data.dailyThoughtUpdatedAt
            : '',
        defaultFocusMinutes:
          typeof data.defaultFocusMinutes === 'number'
            ? data.defaultFocusMinutes
            : 50,
        confirmDeletes:
          typeof data.confirmDeletes === 'boolean' ? data.confirmDeletes : true,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async savePreferences(
    uid: string,
    dailyThought: string,
    dailyThoughtUpdatedAt: string,
    extra?: { defaultFocusMinutes?: number; confirmDeletes?: boolean }
  ): Promise<void> {
    const path = FIRESTORE_PATHS.userPreferences(uid);
    const ref = doc(db, 'users', uid, 'private', 'preferences');
    const sanitizedThought = dailyThought
      .trim()
      .slice(0, DB_FIELD_LIMITS.dailyThoughtMaxLength);
    const sanitizedTime = dailyThoughtUpdatedAt.slice(
      0,
      DB_FIELD_LIMITS.dateStringMaxLength
    );

    const extraFields: {
      defaultFocusMinutes?: number;
      confirmDeletes?: boolean;
    } = {};
    if (typeof extra?.defaultFocusMinutes === 'number') {
      extraFields.defaultFocusMinutes = Math.max(
        5,
        Math.min(180, Math.round(extra.defaultFocusMinutes))
      );
    }
    if (typeof extra?.confirmDeletes === 'boolean') {
      extraFields.confirmDeletes = extra.confirmDeletes;
    }

    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          dailyThought: sanitizedThought,
          dailyThoughtUpdatedAt: sanitizedTime,
          ...extraFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        const payload: UserPreferencesDoc = {
          ownerId: uid,
          dailyThought: sanitizedThought,
          dailyThoughtUpdatedAt: sanitizedTime,
          ...extraFields,
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, payload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  /* ----------------------------------- Diario ----------------------------------- */
  async listEntries(uid: string): Promise<JournalEntrySummary[]> {
    const path = FIRESTORE_PATHS.entriesCollection(uid);
    try {
      const q = query(
        collection(db, 'users', uid, 'entries'),
        where('ownerId', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      const items: JournalEntrySummary[] = snap.docs.map((d) => {
        const data = d.data() as Partial<JournalEntryDoc>;
        return {
          id: d.id,
          code: String(data.code || 'REG-000'),
          title: String(data.title || ''),
          excerpt: String(data.excerpt || ''),
          ...(typeof data.content === 'string' ? { content: data.content } : {}),
          createdAt: timestampToIso(data.createdAt),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          status: data.status === 'borrador' ? 'borrador' : 'archivado',
          ...(typeof data.mood === 'string' ? { mood: data.mood } : {}),
          isDemo: false,
        };
      });
      return items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createEntry(uid: string, entry: JournalEntrySummary): Promise<void> {
    const docId = sanitizeId(entry.id);
    const path = FIRESTORE_PATHS.entryDoc(uid, docId);
    const ref = doc(db, 'users', uid, 'entries', docId);
    const sanitizedTags = entry.tags
      .map((t) => t.trim().slice(0, DB_FIELD_LIMITS.tagMaxLength))
      .filter(Boolean)
      .slice(0, DB_FIELD_LIMITS.tagsMaxCount);

    const payload: JournalEntryDoc = {
      ownerId: uid,
      code: entry.code.trim().slice(0, DB_FIELD_LIMITS.codeMaxLength),
      title: entry.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
      excerpt: entry.excerpt.trim().slice(0, DB_FIELD_LIMITS.excerptMaxLength),
      ...(entry.content
        ? {
            content: entry.content
              .trim()
              .slice(0, DB_FIELD_LIMITS.contentMaxLength),
          }
        : {}),
      status: entry.status === 'borrador' ? 'borrador' : 'archivado',
      tags: sanitizedTags,
      ...(entry.mood
        ? { mood: entry.mood.trim().slice(0, DB_FIELD_LIMITS.moodMaxLength) }
        : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateEntry(uid: string, entry: JournalEntrySummary): Promise<void> {
    const docId = sanitizeId(entry.id);
    const path = FIRESTORE_PATHS.entryDoc(uid, docId);
    const ref = doc(db, 'users', uid, 'entries', docId);
    const sanitizedTags = entry.tags
      .map((t) => t.trim().slice(0, DB_FIELD_LIMITS.tagMaxLength))
      .filter(Boolean)
      .slice(0, DB_FIELD_LIMITS.tagsMaxCount);

    try {
      await updateDoc(ref, {
        title: entry.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
        excerpt: entry.excerpt.trim().slice(0, DB_FIELD_LIMITS.excerptMaxLength),
        content: (entry.content ?? entry.excerpt)
          .trim()
          .slice(0, DB_FIELD_LIMITS.contentMaxLength),
        status: entry.status === 'borrador' ? 'borrador' : 'archivado',
        tags: sanitizedTags,
        mood: (entry.mood ?? '').trim().slice(0, DB_FIELD_LIMITS.moodMaxLength),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteEntry(uid: string, entryId: string): Promise<void> {
    const docId = sanitizeId(entryId);
    const path = FIRESTORE_PATHS.entryDoc(uid, docId);
    try {
      await deleteDoc(doc(db, 'users', uid, 'entries', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /* ----------------------------------- Hábitos ---------------------------------- */
  async listHabits(uid: string): Promise<HabitItem[]> {
    const path = FIRESTORE_PATHS.habitsCollection(uid);
    const today = getTodayIsoDate();
    try {
      const q = query(
        collection(db, 'users', uid, 'habits'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data() as Partial<HabitDoc>;
        const lastDate = String(data.lastCompletedDate || '');
        return {
          id: d.id,
          name: String(data.name || ''),
          targetFrequency: String(data.targetFrequency || 'Diario'),
          streakDays: Number(data.streakDays || 0),
          lastCompletedDate: lastDate,
          completedToday: lastDate === today,
          active: data.active !== false,
          isDemo: false,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createHabit(uid: string, habit: HabitItem): Promise<void> {
    const docId = sanitizeId(habit.id);
    const path = FIRESTORE_PATHS.habitDoc(uid, docId);
    const payload: HabitDoc = {
      ownerId: uid,
      name: habit.name.trim().slice(0, DB_FIELD_LIMITS.habitNameMaxLength),
      targetFrequency:
        habit.targetFrequency
          .trim()
          .slice(0, DB_FIELD_LIMITS.habitFrequencyMaxLength) || 'Diario',
      streakDays: Math.max(0, Math.min(DB_FIELD_LIMITS.maxStreakDays, habit.streakDays)),
      lastCompletedDate: habit.completedToday ? getTodayIsoDate() : '',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'habits', docId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateHabitCompletion(
    uid: string,
    habitId: string,
    completedToday: boolean,
    streakDays: number
  ): Promise<void> {
    const docId = sanitizeId(habitId);
    const path = FIRESTORE_PATHS.habitDoc(uid, docId);
    try {
      await updateDoc(doc(db, 'users', uid, 'habits', docId), {
        lastCompletedDate: completedToday ? getTodayIsoDate() : '',
        streakDays: Math.max(0, Math.min(DB_FIELD_LIMITS.maxStreakDays, streakDays)),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteHabit(uid: string, habitId: string): Promise<void> {
    const docId = sanitizeId(habitId);
    const path = FIRESTORE_PATHS.habitDoc(uid, docId);
    try {
      await deleteDoc(doc(db, 'users', uid, 'habits', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /* ---------------------------------- Objetivos --------------------------------- */
  async listGoals(uid: string): Promise<GoalItem[]> {
    const path = FIRESTORE_PATHS.goalsCollection(uid);
    try {
      const q = query(
        collection(db, 'users', uid, 'goals'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data() as Partial<GoalDoc>;
        return {
          id: d.id,
          code: String(data.code || 'OBJ-01'),
          title: String(data.title || ''),
          dueDate: String(data.dueDate || ''),
          progressPercent: Number(data.progressPercent || 0),
          category: data.category || 'Personal',
          isDemo: false,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createGoal(uid: string, goal: GoalItem): Promise<void> {
    const docId = sanitizeId(goal.id);
    const path = FIRESTORE_PATHS.goalDoc(uid, docId);
    const payload: GoalDoc = {
      ownerId: uid,
      code: goal.code.trim().slice(0, DB_FIELD_LIMITS.codeMaxLength),
      title: goal.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
      dueDate: goal.dueDate.trim().slice(0, DB_FIELD_LIMITS.dueDateMaxLength),
      progressPercent: Math.max(0, Math.min(100, Math.round(goal.progressPercent))),
      category: goal.category,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'goals', docId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateGoalProgress(
    uid: string,
    goalId: string,
    progressPercent: number
  ): Promise<void> {
    const docId = sanitizeId(goalId);
    const path = FIRESTORE_PATHS.goalDoc(uid, docId);
    try {
      await updateDoc(doc(db, 'users', uid, 'goals', docId), {
        progressPercent: Math.max(0, Math.min(100, Math.round(progressPercent))),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteGoal(uid: string, goalId: string): Promise<void> {
    const docId = sanitizeId(goalId);
    const path = FIRESTORE_PATHS.goalDoc(uid, docId);
    try {
      await deleteDoc(doc(db, 'users', uid, 'goals', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /* ----------------------------- Registros de Métricas -------------------------- */
  async listMetricLogs(uid: string): Promise<MetricLogItem[]> {
    const path = FIRESTORE_PATHS.metricLogsCollection(uid);
    try {
      const q = query(
        collection(db, 'users', uid, 'metricLogs'),
        where('ownerId', '==', uid),
        limit(90)
      );
      const snap = await getDocs(q);
      const logs: MetricLogItem[] = snap.docs.map((d) => {
        const data = d.data() as Partial<MetricLogDoc>;
        return {
          id: d.id,
          date: String(data.date || getTodayIsoDate()),
          energy: Number(data.energy || 3),
          focus: Number(data.focus || 3),
          mood: String(data.mood || ''),
          observation: String(data.observation || ''),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      return logs.sort((a, b) => b.date.localeCompare(a.date));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async saveMetricLog(uid: string, log: MetricLogItem): Promise<void> {
    const docId = sanitizeId(log.id);
    const path = FIRESTORE_PATHS.metricLogDoc(uid, docId);
    const ref = doc(db, 'users', uid, 'metricLogs', docId);
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          energy: Math.max(1, Math.min(5, Math.round(log.energy))),
          focus: Math.max(1, Math.min(5, Math.round(log.focus))),
          mood: log.mood.trim().slice(0, DB_FIELD_LIMITS.moodMaxLength),
          observation: log.observation
            .trim()
            .slice(0, DB_FIELD_LIMITS.observationMaxLength),
          updatedAt: serverTimestamp(),
        });
      } else {
        const payload: MetricLogDoc = {
          ownerId: uid,
          date: log.date.slice(0, 10),
          energy: Math.max(1, Math.min(5, Math.round(log.energy))),
          focus: Math.max(1, Math.min(5, Math.round(log.focus))),
          mood: log.mood.trim().slice(0, DB_FIELD_LIMITS.moodMaxLength),
          observation: log.observation
            .trim()
            .slice(0, DB_FIELD_LIMITS.observationMaxLength),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, payload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  /* ---------------------------------- Proyectos --------------------------------- */
  async listProjects(uid: string): Promise<ProjectSummary[]> {
    const path = FIRESTORE_PATHS.projectsCollection(uid);
    try {
      const q = query(
        collection(db, 'users', uid, 'projects'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => {
        const data = d.data() as Partial<ProjectDoc>;
        return {
          id: d.id,
          code: String(data.code || 'PRJ-00'),
          title: String(data.title || ''),
          status: data.status || 'EN CURSO',
          domain: data.domain || 'Personal',
          priority: data.priority || 'MEDIA',
          notes: typeof data.notes === 'string' ? data.notes : '',
          tasks: Array.isArray(data.tasks) ? data.tasks : [],
          completedTasks: Number(data.completedTasks || 0),
          totalTasks: Number(data.totalTasks || 0),
          dueDate: String(data.dueDate || ''),
          createdAtIso: timestampToIso(data.createdAt),
          isDemo: false,
        };
      });
      return items
        .sort(
          (a, b) =>
            new Date(b.createdAtIso).getTime() -
            new Date(a.createdAtIso).getTime()
        )
        .map(({ createdAtIso: _ignored, ...rest }) => rest);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createProject(uid: string, project: ProjectSummary): Promise<void> {
    const docId = sanitizeId(project.id);
    const path = FIRESTORE_PATHS.projectDoc(uid, docId);
    const ref = doc(db, 'users', uid, 'projects', docId);
    const tasks = (project.tasks ?? []).slice(0, DB_FIELD_LIMITS.maxTaskListCount);
    const totalTasks =
      tasks.length > 0
        ? tasks.length
        : Math.max(0, Math.min(DB_FIELD_LIMITS.maxTasksCount, Math.round(project.totalTasks)));
    const completedTasks =
      tasks.length > 0
        ? tasks.filter((t) => t.done).length
        : Math.max(0, Math.min(totalTasks, Math.round(project.completedTasks)));

    const payload: ProjectDoc = {
      ownerId: uid,
      code: project.code.trim().slice(0, DB_FIELD_LIMITS.codeMaxLength),
      title: project.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
      status: project.status,
      domain: project.domain,
      priority: project.priority || 'MEDIA',
      notes: (project.notes || '').trim().slice(0, DB_FIELD_LIMITS.notesMaxLength),
      tasks,
      completedTasks,
      totalTasks,
      dueDate: project.dueDate.trim().slice(0, DB_FIELD_LIMITS.dueDateMaxLength),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateProject(uid: string, project: ProjectSummary): Promise<void> {
    const docId = sanitizeId(project.id);
    const path = FIRESTORE_PATHS.projectDoc(uid, docId);
    const tasks = (project.tasks ?? []).slice(0, DB_FIELD_LIMITS.maxTaskListCount);
    const totalTasks =
      tasks.length > 0
        ? tasks.length
        : Math.max(0, Math.min(DB_FIELD_LIMITS.maxTasksCount, Math.round(project.totalTasks)));
    const completedTasks =
      tasks.length > 0
        ? tasks.filter((t) => t.done).length
        : Math.max(0, Math.min(totalTasks, Math.round(project.completedTasks)));

    try {
      await updateDoc(doc(db, 'users', uid, 'projects', docId), {
        title: project.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
        status: project.status,
        domain: project.domain,
        priority: project.priority || 'MEDIA',
        notes: (project.notes || '').trim().slice(0, DB_FIELD_LIMITS.notesMaxLength),
        tasks,
        completedTasks,
        totalTasks,
        dueDate: project.dueDate.trim().slice(0, DB_FIELD_LIMITS.dueDateMaxLength),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteProject(uid: string, projectId: string): Promise<void> {
    const docId = sanitizeId(projectId);
    const path = FIRESTORE_PATHS.projectDoc(uid, docId);
    try {
      await deleteDoc(doc(db, 'users', uid, 'projects', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /* --------------------------------- Laboratorio -------------------------------- */
  async listEpisodes(uid: string): Promise<LabEpisodePreview[]> {
    const path = FIRESTORE_PATHS.episodesCollection(uid);
    try {
      const q = query(
        collection(db, 'users', uid, 'episodes'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      const list: LabEpisodePreview[] = snap.docs.map((d) => {
        const data = d.data() as Partial<EpisodeDoc>;
        const scenes = Array.isArray(data.scenes) ? data.scenes : [];
        return {
          id: d.id,
          code: String(data.code || 'EP-01'),
          title: String(data.title || ''),
          description: String(data.description || ''),
          ...(typeof data.hookText === 'string' ? { hookText: data.hookText } : {}),
          ...(typeof data.ctaText === 'string' ? { ctaText: data.ctaText } : {}),
          ...(typeof data.targetWpm === 'number' ? { targetWpm: data.targetWpm } : {}),
          script: String(data.script || ''),
          productionNotes: String(data.productionNotes || ''),
          stage: data.stage || 'IDEA',
          estimatedDuration: String(data.estimatedDuration || '05:00'),
          scenes,
          scenesCount: scenes.length,
          aiPrompts: Array.isArray(data.aiPrompts) ? data.aiPrompts : [],
          linkedAssetIds: Array.isArray(data.linkedAssetIds)
            ? data.linkedAssetIds
            : [],
          createdAt: timestampToIso(data.createdAt),
          isDemo: false,
        };
      });
      return list.sort((a, b) => a.code.localeCompare(b.code));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async saveEpisode(uid: string, episode: LabEpisodePreview): Promise<void> {
    const docId = sanitizeId(episode.id);
    const path = FIRESTORE_PATHS.episodeDoc(uid, docId);
    const ref = doc(db, 'users', uid, 'episodes', docId);
    const scenes = (episode.scenes ?? []).slice(0, DB_FIELD_LIMITS.maxScenesCount);
    const aiPrompts = (episode.aiPrompts ?? []).slice(
      0,
      DB_FIELD_LIMITS.maxPromptsCount
    );
    const linkedAssetIds = (episode.linkedAssetIds ?? []).slice(
      0,
      DB_FIELD_LIMITS.maxLinkedAssetsCount
    );

    const clampedWpm =
      typeof episode.targetWpm === 'number'
        ? Math.max(80, Math.min(240, Math.round(episode.targetWpm)))
        : 150;

    const common = {
      code: episode.code.trim().slice(0, DB_FIELD_LIMITS.codeMaxLength),
      title: episode.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
      description: (episode.description || '')
        .trim()
        .slice(0, DB_FIELD_LIMITS.descriptionMaxLength),
      hookText: (episode.hookText || '')
        .trim()
        .slice(0, DB_FIELD_LIMITS.hookTextMaxLength),
      ctaText: (episode.ctaText || '')
        .trim()
        .slice(0, DB_FIELD_LIMITS.ctaTextMaxLength),
      targetWpm: clampedWpm,
      script: (episode.script || '').slice(0, DB_FIELD_LIMITS.scriptMaxLength),
      productionNotes: (episode.productionNotes || '').slice(
        0,
        DB_FIELD_LIMITS.productionNotesMaxLength
      ),
      stage: episode.stage,
      estimatedDuration: episode.estimatedDuration.trim().slice(0, 20),
      scenes,
      aiPrompts,
      linkedAssetIds,
    };

    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          ...common,
          updatedAt: serverTimestamp(),
        });
      } else {
        const payload: EpisodeDoc = {
          ownerId: uid,
          ...common,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, payload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteEpisode(uid: string, episodeId: string): Promise<void> {
    const docId = sanitizeId(episodeId);
    const path = FIRESTORE_PATHS.episodeDoc(uid, docId);
    try {
      await deleteDoc(doc(db, 'users', uid, 'episodes', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /* ----------------------------------- Archivo ---------------------------------- */
  async listArchiveAssets(uid: string): Promise<ArchiveAssetItem[]> {
    const path = FIRESTORE_PATHS.archiveCollection(uid);
    try {
      const q = query(
        collection(db, 'users', uid, 'archive'),
        where('ownerId', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      const items: ArchiveAssetItem[] = snap.docs.map((d) => {
        const data = d.data() as Partial<ArchiveAssetDoc>;
        return {
          id: d.id,
          title: String(data.title || ''),
          folder: String(data.folder || 'General'),
          category: data.category || 'Referencia',
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          mimeType: String(data.mimeType || 'text/plain'),
          sizeBytes: Number(data.sizeBytes || 0),
          notes: String(data.notes || ''),
          ...(typeof data.promptText === 'string'
            ? { promptText: data.promptText }
            : {}),
          ...(typeof data.externalUrl === 'string'
            ? { externalUrl: data.externalUrl }
            : {}),
          ...(typeof data.linkedEpisodeCode === 'string'
            ? { linkedEpisodeCode: data.linkedEpisodeCode }
            : {}),
          ...(typeof data.durationSeconds === 'number'
            ? { durationSeconds: data.durationSeconds }
            : {}),
          ...(data.clipRole ? { clipRole: data.clipRole } : {}),
          ...(typeof data.trimStartSec === 'number'
            ? { trimStartSec: data.trimStartSec }
            : {}),
          ...(typeof data.trimEndSec === 'number'
            ? { trimEndSec: data.trimEndSec }
            : {}),
          ...(data.aspectRatio ? { aspectRatio: data.aspectRatio } : {}),
          hasLocalBlob: Boolean(data.hasLocalBlob),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      return items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createArchiveAsset(uid: string, asset: ArchiveAssetItem): Promise<void> {
    const docId = sanitizeId(asset.id);
    const path = FIRESTORE_PATHS.archiveDoc(uid, docId);
    const sanitizedTags = asset.tags
      .map((t) => t.trim().slice(0, DB_FIELD_LIMITS.tagMaxLength))
      .filter(Boolean)
      .slice(0, DB_FIELD_LIMITS.tagsMaxCount);

    const payload: ArchiveAssetDoc = {
      ownerId: uid,
      title: asset.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
      folder:
        asset.folder.trim().slice(0, DB_FIELD_LIMITS.folderMaxLength) ||
        'General',
      category: asset.category,
      tags: sanitizedTags,
      mimeType: asset.mimeType.slice(0, 80),
      sizeBytes: Math.max(0, Math.round(asset.sizeBytes)),
      notes: asset.notes.trim().slice(0, 1000),
      ...(asset.promptText
        ? {
            promptText: asset.promptText
              .trim()
              .slice(0, DB_FIELD_LIMITS.promptTextMaxLength),
          }
        : {}),
      ...(asset.externalUrl
        ? {
            externalUrl: asset.externalUrl
              .trim()
              .slice(0, DB_FIELD_LIMITS.externalUrlMaxLength),
          }
        : {}),
      ...(asset.linkedEpisodeCode
        ? {
            linkedEpisodeCode: asset.linkedEpisodeCode
              .trim()
              .slice(0, DB_FIELD_LIMITS.codeMaxLength),
          }
        : {}),
      ...(typeof asset.durationSeconds === 'number'
        ? {
            durationSeconds: Math.max(
              0,
              Math.min(3600, Number(asset.durationSeconds.toFixed(2)))
            ),
          }
        : {}),
      ...(asset.clipRole ? { clipRole: asset.clipRole } : {}),
      ...(typeof asset.trimStartSec === 'number'
        ? {
            trimStartSec: Math.max(
              0,
              Math.min(3600, Number(asset.trimStartSec.toFixed(2)))
            ),
          }
        : {}),
      ...(typeof asset.trimEndSec === 'number'
        ? {
            trimEndSec: Math.max(
              0,
              Math.min(3600, Number(asset.trimEndSec.toFixed(2)))
            ),
          }
        : {}),
      ...(asset.aspectRatio ? { aspectRatio: asset.aspectRatio } : {}),
      hasLocalBlob: asset.hasLocalBlob,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'users', uid, 'archive', docId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateArchiveAsset(uid: string, asset: ArchiveAssetItem): Promise<void> {
    const docId = sanitizeId(asset.id);
    const path = FIRESTORE_PATHS.archiveDoc(uid, docId);
    const sanitizedTags = asset.tags
      .map((t) => t.trim().slice(0, DB_FIELD_LIMITS.tagMaxLength))
      .filter(Boolean)
      .slice(0, DB_FIELD_LIMITS.tagsMaxCount);

    const updatePayload: Record<string, unknown> = {
      title: asset.title.trim().slice(0, DB_FIELD_LIMITS.titleMaxLength),
      folder:
        asset.folder.trim().slice(0, DB_FIELD_LIMITS.folderMaxLength) ||
        'General',
      category: asset.category,
      tags: sanitizedTags,
      notes: asset.notes.trim().slice(0, 1000),
      linkedEpisodeCode: (asset.linkedEpisodeCode || '')
        .trim()
        .slice(0, DB_FIELD_LIMITS.codeMaxLength),
      updatedAt: serverTimestamp(),
    };

    if (typeof asset.durationSeconds === 'number') {
      updatePayload.durationSeconds = Math.max(
        0,
        Math.min(3600, Number(asset.durationSeconds.toFixed(2)))
      );
    }
    if (asset.clipRole) {
      updatePayload.clipRole = asset.clipRole;
    }
    if (typeof asset.trimStartSec === 'number') {
      updatePayload.trimStartSec = Math.max(
        0,
        Math.min(3600, Number(asset.trimStartSec.toFixed(2)))
      );
    }
    if (typeof asset.trimEndSec === 'number') {
      updatePayload.trimEndSec = Math.max(
        0,
        Math.min(3600, Number(asset.trimEndSec.toFixed(2)))
      );
    }
    if (asset.aspectRatio) {
      updatePayload.aspectRatio = asset.aspectRatio;
    }

    try {
      await updateDoc(doc(db, 'users', uid, 'archive', docId), updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteArchiveAsset(uid: string, assetId: string): Promise<void> {
    const docId = sanitizeId(assetId);
    const path = FIRESTORE_PATHS.archiveDoc(uid, docId);
    try {
      await deleteDoc(doc(db, 'users', uid, 'archive', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /* -------------------------------- Modo Enfoque -------------------------------- */
  async listFocusSessions(uid: string): Promise<FocusSessionItem[]> {
    const path = FIRESTORE_PATHS.focusSessionsCollection(uid);
    try {
      const q = query(
        collection(db, 'users', uid, 'focusSessions'),
        where('ownerId', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      const list: FocusSessionItem[] = snap.docs.map((d) => {
        const data = d.data() as Partial<FocusSessionDoc>;
        return {
          id: d.id,
          durationMinutes: Number(data.durationMinutes || 0),
          activity: String(data.activity || ''),
          projectId: String(data.projectId || ''),
          projectTitle: String(data.projectTitle || 'Sin proyecto'),
          date: String(data.date || getTodayIsoDate()),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      return list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createFocusSession(
    uid: string,
    session: FocusSessionItem
  ): Promise<void> {
    const docId = sanitizeId(session.id);
    const path = FIRESTORE_PATHS.focusSessionDoc(uid, docId);
    const payload: FocusSessionDoc = {
      ownerId: uid,
      durationMinutes: Math.max(
        1,
        Math.min(480, Math.round(session.durationMinutes))
      ),
      activity: session.activity
        .trim()
        .slice(0, DB_FIELD_LIMITS.activityMaxLength),
      projectId: session.projectId.slice(0, DB_FIELD_LIMITS.idMaxLength),
      projectTitle: session.projectTitle
        .trim()
        .slice(0, DB_FIELD_LIMITS.titleMaxLength),
      date: session.date.slice(0, 10),
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'focusSessions', docId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteFocusSession(uid: string, sessionId: string): Promise<void> {
    const docId = sanitizeId(sessionId);
    const path = FIRESTORE_PATHS.focusSessionDoc(uid, docId);
    try {
      await deleteDoc(doc(db, 'users', uid, 'focusSessions', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
