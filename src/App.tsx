import { useCallback, useEffect, useState } from 'react';
import { NodoFigure } from './components/brand/NodoFigure';
import { MobileNavDrawer } from './components/layout/MobileNavDrawer';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ConfirmToast } from './components/ui/ConfirmToast';
import { OfflineIndicator } from './components/ui/OfflineIndicator';
import { QuickEntryModal } from './components/ui/QuickEntryModal';
import { QuickProjectModal } from './components/ui/QuickProjectModal';
import {
  DEMO_DASHBOARD_SNAPSHOT,
  EMPTY_DASHBOARD_SNAPSHOT,
} from './constants/demoData';
import { useAuth } from './context/AuthContext';
import { useCurrentDate } from './hooks/useCurrentDate';
import { ArchivoView } from './modules/archivo/ArchivoView';
import { AuthView } from './modules/auth/AuthView';
import { ConfiguracionView } from './modules/configuracion/ConfiguracionView';
import { DashboardView } from './modules/dashboard/DashboardView';
import { DiarioView } from './modules/diario/DiarioView';
import { ModoEnfoqueView } from './modules/enfoque/ModoEnfoqueView';
import { LaboratorioView } from './modules/laboratorio/LaboratorioView';
import { MetricasView } from './modules/metricas/MetricasView';
import { ProyectosView } from './modules/proyectos/ProyectosView';
import {
  getTodayIsoDate,
  userWorkspaceService,
} from './services/userWorkspace.service';
import {
  ArchiveAssetItem,
  DashboardSnapshot,
  FocusSessionItem,
  GoalItem,
  HabitItem,
  JournalEntrySummary,
  LabEpisodePreview,
  MetricLogItem,
  ModuleId,
  ProjectSummary,
} from './types/system';

function computeTodayFocusMinutes(sessions: FocusSessionItem[]): number {
  const today = getTodayIsoDate();
  return sessions
    .filter((s) => s.date === today)
    .reduce((acc, s) => acc + s.durationMinutes, 0);
}

export default function App() {
  const { user, profile, authReady, updateDisplayName, logout } = useAuth();
  const dateInfo = useCurrentDate();
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [demoSnapshot, setDemoSnapshot] = useState<DashboardSnapshot>(
    DEMO_DASHBOARD_SNAPSHOT
  );
  const [cloudSnapshot, setCloudSnapshot] = useState<DashboardSnapshot>(
    EMPTY_DASHBOARD_SNAPSHOT
  );
  const [loadingData, setLoadingData] = useState<boolean>(false);

  const [defaultFocusMinutes, setDefaultFocusMinutes] = useState<number>(50);
  const [confirmDeletes, setConfirmDeletes] = useState<boolean>(true);
  const [focusInitialProjectId, setFocusInitialProjectId] = useState<string | null>(
    null
  );

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4200);
  }, []);

  // Cargar todo el ecosistema privado del usuario autenticado desde Cloud Firestore
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudSnapshot(EMPTY_DASHBOARD_SNAPSHOT);
      return;
    }

    let cancelled = false;
    setLoadingData(true);

    Promise.all([
      userWorkspaceService.getPreferences(uid),
      userWorkspaceService.listEntries(uid),
      userWorkspaceService.listHabits(uid),
      userWorkspaceService.listGoals(uid),
      userWorkspaceService.listMetricLogs(uid),
      userWorkspaceService.listProjects(uid),
      userWorkspaceService.listEpisodes(uid),
      userWorkspaceService.listArchiveAssets(uid),
      userWorkspaceService.listFocusSessions(uid),
    ])
      .then(
        ([
          prefs,
          entries,
          habits,
          goals,
          metricLogs,
          projects,
          episodes,
          archiveItems,
          focusSessions,
        ]) => {
          if (cancelled) return;
          setDefaultFocusMinutes(prefs.defaultFocusMinutes);
          setConfirmDeletes(prefs.confirmDeletes);
          setCloudSnapshot({
            dailyThought: prefs.dailyThought,
            dailyThoughtUpdatedAt: prefs.dailyThoughtUpdatedAt,
            entries,
            habits,
            goals,
            metricLogs,
            projects,
            episodes,
            archiveItems,
            focusSessions,
            focusMinutesToday: computeTodayFocusMinutes(focusSessions),
          });
        }
      )
      .catch((error) => {
        if (cancelled) return;
        console.error('Error loading user workspace:', error);
        showToast('No se pudo sincronizar con Firestore. Revisa tu conexión.');
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, showToast]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-[#F2F0E9] flex items-center justify-center p-6">
        <NodoFigure
          variant="observing"
          size="md"
          caption="VERIFICANDO SESIÓN"
        />
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const displayName =
    profile?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Observador';
  const displayEmail = profile?.email || user.email || '';

  const currentSnapshot = isDemoMode ? demoSnapshot : cloudSnapshot;
  const setTargetSnapshot = isDemoMode ? setDemoSnapshot : setCloudSnapshot;

  /* -------------------------- Pensamiento del día & Ajustes -------------------------- */
  const handleSaveDailyThought = async (thought: string) => {
    const updatedAt = thought ? new Date().toISOString() : '';
    setTargetSnapshot((prev) => ({
      ...prev,
      dailyThought: thought,
      dailyThoughtUpdatedAt: updatedAt,
    }));

    if (isDemoMode) {
      showToast('Pensamiento actualizado en vista demo.');
      return;
    }

    try {
      await userWorkspaceService.savePreferences(user.uid, thought, updatedAt, {
        defaultFocusMinutes,
        confirmDeletes,
      });
      showToast(
        thought
          ? 'Pensamiento del día guardado en tu archivo privado.'
          : 'Pensamiento del día vaciado.'
      );
    } catch (error) {
      console.error('Error saving thought:', error);
      showToast('Error al guardar el pensamiento en Firestore.');
    }
  };

  const handleUpdatePreferences = async (prefs: {
    defaultFocusMinutes: number;
    confirmDeletes: boolean;
  }) => {
    setDefaultFocusMinutes(prefs.defaultFocusMinutes);
    setConfirmDeletes(prefs.confirmDeletes);

    if (isDemoMode) {
      showToast('Preferencias actualizadas localmente (vista demo).');
      return;
    }

    try {
      await userWorkspaceService.savePreferences(
        user.uid,
        cloudSnapshot.dailyThought,
        cloudSnapshot.dailyThoughtUpdatedAt,
        prefs
      );
      showToast('Preferencias guardadas en Firestore.');
    } catch (error) {
      console.error('Error updating preferences:', error);
      showToast('No se pudieron guardar las preferencias.');
    }
  };

  const handleUpdateDisplayName = async (newName: string) => {
    try {
      await updateDisplayName(newName);
      showToast('Nombre de observador actualizado.');
    } catch (error) {
      console.error('Error updating displayName:', error);
      showToast('No se pudo actualizar el nombre.');
    }
  };

  /* ------------------------------------ Diario ------------------------------------ */
  const handleAddEntry = async (entry: JournalEntrySummary) => {
    setTargetSnapshot((prev) => ({
      ...prev,
      entries: [entry, ...prev.entries],
    }));

    if (isDemoMode) {
      showToast(`Registro ${entry.code} añadido a vista demo.`);
      return;
    }

    try {
      await userWorkspaceService.createEntry(user.uid, entry);
      showToast(`Registro ${entry.code} guardado en Firestore.`);
    } catch (error) {
      console.error('Error creating entry:', error);
      setCloudSnapshot((prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => e.id !== entry.id),
      }));
      showToast('No se pudo guardar el registro en Firestore.');
    }
  };

  const handleUpdateEntry = async (entry: JournalEntrySummary) => {
    const previous = currentSnapshot.entries;
    setTargetSnapshot((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => (e.id === entry.id ? entry : e)),
    }));

    if (isDemoMode) {
      showToast(`Registro ${entry.code} actualizado en vista demo.`);
      return;
    }

    try {
      await userWorkspaceService.updateEntry(user.uid, entry);
      showToast(`Registro ${entry.code} actualizado.`);
    } catch (error) {
      console.error('Error updating entry:', error);
      setCloudSnapshot((prev) => ({ ...prev, entries: previous }));
      showToast('No se pudo actualizar la entrada.');
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    const previous = currentSnapshot.entries;
    setTargetSnapshot((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== entryId),
    }));

    if (isDemoMode) {
      showToast('Entrada eliminada de la vista demo.');
      return;
    }

    try {
      await userWorkspaceService.deleteEntry(user.uid, entryId);
      showToast('Entrada eliminada del diario.');
    } catch (error) {
      console.error('Error deleting entry:', error);
      setCloudSnapshot((prev) => ({ ...prev, entries: previous }));
      showToast('No se pudo eliminar la entrada.');
    }
  };

  /* ------------------------------ Hábitos & Métricas ------------------------------ */
  const handleCreateHabit = async (habit: HabitItem) => {
    setTargetSnapshot((prev) => ({
      ...prev,
      habits: [...prev.habits, habit],
    }));

    if (isDemoMode) {
      showToast('Hábito añadido en vista demo.');
      return;
    }

    try {
      await userWorkspaceService.createHabit(user.uid, habit);
      showToast('Hábito guardado en Firestore.');
    } catch (error) {
      console.error('Error creating habit:', error);
      setCloudSnapshot((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habit.id),
      }));
      showToast('No se pudo guardar el hábito.');
    }
  };

  const handleToggleHabit = async (habitId: string) => {
    const target = currentSnapshot.habits.find((h) => h.id === habitId);
    if (!target) return;

    const nextCompleted = !target.completedToday;
    const nextStreak = nextCompleted
      ? target.streakDays + 1
      : Math.max(0, target.streakDays - 1);
    const today = getTodayIsoDate();

    setTargetSnapshot((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? {
              ...h,
              completedToday: nextCompleted,
              streakDays: nextStreak,
              lastCompletedDate: nextCompleted ? today : '',
            }
          : h
      ),
    }));

    if (isDemoMode) return;

    try {
      await userWorkspaceService.updateHabitCompletion(
        user.uid,
        habitId,
        nextCompleted,
        nextStreak
      );
    } catch (error) {
      console.error('Error toggling habit:', error);
      setCloudSnapshot((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? target : h)),
      }));
      showToast('No se pudo actualizar el hábito.');
    }
  };

  const handleDeleteHabit = async (habitId: string) => {
    const previous = currentSnapshot.habits;
    setTargetSnapshot((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));

    if (isDemoMode) return;

    try {
      await userWorkspaceService.deleteHabit(user.uid, habitId);
      showToast('Hábito eliminado.');
    } catch (error) {
      console.error('Error deleting habit:', error);
      setCloudSnapshot((prev) => ({ ...prev, habits: previous }));
      showToast('No se pudo eliminar el hábito.');
    }
  };

  const handleCreateGoal = async (goal: GoalItem) => {
    setTargetSnapshot((prev) => ({
      ...prev,
      goals: [...prev.goals, goal],
    }));

    if (isDemoMode) {
      showToast('Objetivo añadido en vista demo.');
      return;
    }

    try {
      await userWorkspaceService.createGoal(user.uid, goal);
      showToast('Objetivo guardado.');
    } catch (error) {
      console.error('Error creating goal:', error);
      setCloudSnapshot((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goal.id),
      }));
      showToast('No se pudo crear el objetivo.');
    }
  };

  const handleUpdateGoalProgress = async (goalId: string, progress: number) => {
    const previous = currentSnapshot.goals;
    setTargetSnapshot((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, progressPercent: progress } : g
      ),
    }));

    if (isDemoMode) return;

    try {
      await userWorkspaceService.updateGoalProgress(user.uid, goalId, progress);
    } catch (error) {
      console.error('Error updating goal progress:', error);
      setCloudSnapshot((prev) => ({ ...prev, goals: previous }));
      showToast('No se pudo actualizar el avance del objetivo.');
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    const previous = currentSnapshot.goals;
    setTargetSnapshot((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));

    if (isDemoMode) return;

    try {
      await userWorkspaceService.deleteGoal(user.uid, goalId);
      showToast('Objetivo eliminado.');
    } catch (error) {
      console.error('Error deleting goal:', error);
      setCloudSnapshot((prev) => ({ ...prev, goals: previous }));
      showToast('No se pudo eliminar el objetivo.');
    }
  };

  const handleSaveMetricLog = async (log: MetricLogItem) => {
    const previous = currentSnapshot.metricLogs ?? [];
    setTargetSnapshot((prev) => {
      const list = prev.metricLogs ?? [];
      const exists = list.some((l) => l.date === log.date);
      const next = exists
        ? list.map((l) => (l.date === log.date ? log : l))
        : [log, ...list];
      return {
        ...prev,
        metricLogs: next.sort((a, b) => b.date.localeCompare(a.date)),
      };
    });

    if (isDemoMode) {
      showToast('Bitácora del día actualizada en vista demo.');
      return;
    }

    try {
      await userWorkspaceService.saveMetricLog(user.uid, log);
      showToast('Registro diario de métricas guardado.');
    } catch (error) {
      console.error('Error saving metric log:', error);
      setCloudSnapshot((prev) => ({ ...prev, metricLogs: previous }));
      showToast('No se pudo guardar el registro diario.');
    }
  };

  /* ---------------------------------- Proyectos ----------------------------------- */
  const handleAddProject = async (project: ProjectSummary) => {
    setTargetSnapshot((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
    }));

    if (isDemoMode) {
      showToast(`Proyecto ${project.code} añadido a vista demo.`);
      return;
    }

    try {
      await userWorkspaceService.createProject(user.uid, project);
      showToast(`Proyecto ${project.code} guardado en Firestore.`);
    } catch (error) {
      console.error('Error creating project:', error);
      setCloudSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== project.id),
      }));
      showToast('No se pudo guardar el proyecto en Firestore.');
    }
  };

  const handleUpdateProject = async (project: ProjectSummary) => {
    const previous = currentSnapshot.projects;
    setTargetSnapshot((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === project.id ? project : p)),
    }));

    if (isDemoMode) return;

    try {
      await userWorkspaceService.updateProject(user.uid, project);
    } catch (error) {
      console.error('Error updating project:', error);
      setCloudSnapshot((prev) => ({ ...prev, projects: previous }));
      showToast('No se pudo actualizar el proyecto.');
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    const previous = currentSnapshot.projects;
    setTargetSnapshot((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId),
    }));

    if (isDemoMode) {
      showToast('Proyecto eliminado de vista demo.');
      return;
    }

    try {
      await userWorkspaceService.deleteProject(user.uid, projectId);
      showToast('Proyecto eliminado.');
    } catch (error) {
      console.error('Error deleting project:', error);
      setCloudSnapshot((prev) => ({ ...prev, projects: previous }));
      showToast('No se pudo eliminar el proyecto.');
    }
  };

  const handleStartFocusForProject = (project: ProjectSummary) => {
    setFocusInitialProjectId(project.id);
    setActiveModule('enfoque');
  };

  /* --------------------------------- Laboratorio ---------------------------------- */
  const handleSaveEpisode = async (episode: LabEpisodePreview) => {
    const previous = currentSnapshot.episodes;
    setTargetSnapshot((prev) => {
      const exists = prev.episodes.some((e) => e.id === episode.id);
      const next = exists
        ? prev.episodes.map((e) => (e.id === episode.id ? episode : e))
        : [...prev.episodes, episode];
      return {
        ...prev,
        episodes: next.sort((a, b) => a.code.localeCompare(b.code)),
      };
    });

    if (isDemoMode) {
      showToast(`Episodio ${episode.code} actualizado en vista demo.`);
      return;
    }

    try {
      await userWorkspaceService.saveEpisode(user.uid, episode);
    } catch (error) {
      console.error('Error saving episode:', error);
      setCloudSnapshot((prev) => ({ ...prev, episodes: previous }));
      showToast('No se pudo guardar el episodio en Laboratorio.');
    }
  };

  const handleDeleteEpisode = async (episodeId: string) => {
    const previous = currentSnapshot.episodes;
    setTargetSnapshot((prev) => ({
      ...prev,
      episodes: prev.episodes.filter((e) => e.id !== episodeId),
    }));

    if (isDemoMode) {
      showToast('Episodio eliminado de vista demo.');
      return;
    }

    try {
      await userWorkspaceService.deleteEpisode(user.uid, episodeId);
      showToast('Episodio eliminado del Laboratorio.');
    } catch (error) {
      console.error('Error deleting episode:', error);
      setCloudSnapshot((prev) => ({ ...prev, episodes: previous }));
      showToast('No se pudo eliminar el episodio.');
    }
  };

  /* ----------------------------------- Archivo ------------------------------------ */
  const handleCreateArchiveAsset = async (asset: ArchiveAssetItem) => {
    setTargetSnapshot((prev) => ({
      ...prev,
      archiveItems: [asset, ...(prev.archiveItems ?? [])],
    }));

    if (isDemoMode) {
      showToast('Recurso añadido al Archivo demo.');
      return;
    }

    try {
      await userWorkspaceService.createArchiveAsset(user.uid, asset);
      showToast('Recurso guardado en Archivo.');
    } catch (error) {
      console.error('Error creating archive asset:', error);
      setCloudSnapshot((prev) => ({
        ...prev,
        archiveItems: (prev.archiveItems ?? []).filter((a) => a.id !== asset.id),
      }));
      showToast('No se pudo guardar el recurso en Firestore.');
    }
  };

  const handleUpdateArchiveAsset = async (asset: ArchiveAssetItem) => {
    const previous = currentSnapshot.archiveItems ?? [];
    setTargetSnapshot((prev) => ({
      ...prev,
      archiveItems: (prev.archiveItems ?? []).map((a) =>
        a.id === asset.id ? asset : a
      ),
    }));

    if (isDemoMode) {
      showToast('Clip / recurso actualizado en vista demo.');
      return;
    }

    try {
      await userWorkspaceService.updateArchiveAsset(user.uid, asset);
      showToast('Ficha del clip guardada.');
    } catch (error) {
      console.error('Error updating archive asset:', error);
      setCloudSnapshot((prev) => ({ ...prev, archiveItems: previous }));
      showToast('No se pudo actualizar el recurso en Firestore.');
    }
  };

  const handleDeleteArchiveAsset = async (assetId: string) => {
    const previous = currentSnapshot.archiveItems ?? [];
    setTargetSnapshot((prev) => ({
      ...prev,
      archiveItems: (prev.archiveItems ?? []).filter((a) => a.id !== assetId),
    }));

    if (isDemoMode) {
      showToast('Recurso eliminado de vista demo.');
      return;
    }

    try {
      await userWorkspaceService.deleteArchiveAsset(user.uid, assetId);
      showToast('Recurso eliminado del Archivo.');
    } catch (error) {
      console.error('Error deleting archive asset:', error);
      setCloudSnapshot((prev) => ({ ...prev, archiveItems: previous }));
      showToast('No se pudo eliminar el recurso.');
    }
  };

  /* --------------------------------- Modo Enfoque --------------------------------- */
  const handleLogFocusSession = async (session: FocusSessionItem) => {
    setTargetSnapshot((prev) => {
      const nextSessions = [session, ...(prev.focusSessions ?? [])];
      return {
        ...prev,
        focusSessions: nextSessions,
        focusMinutesToday: computeTodayFocusMinutes(nextSessions),
      };
    });

    if (isDemoMode) {
      showToast(`Bloque de ${session.durationMinutes} min registrado en demo.`);
      return;
    }

    try {
      await userWorkspaceService.createFocusSession(user.uid, session);
      showToast(`Bloque de ${session.durationMinutes} min registrado.`);
    } catch (error) {
      console.error('Error creating focus session:', error);
      setCloudSnapshot((prev) => {
        const nextSessions = (prev.focusSessions ?? []).filter(
          (s) => s.id !== session.id
        );
        return {
          ...prev,
          focusSessions: nextSessions,
          focusMinutesToday: computeTodayFocusMinutes(nextSessions),
        };
      });
      showToast('No se pudo guardar la sesión de enfoque.');
    }
  };

  const handleDeleteFocusSession = async (sessionId: string) => {
    const previous = currentSnapshot.focusSessions ?? [];
    setTargetSnapshot((prev) => {
      const nextSessions = (prev.focusSessions ?? []).filter(
        (s) => s.id !== sessionId
      );
      return {
        ...prev,
        focusSessions: nextSessions,
        focusMinutesToday: computeTodayFocusMinutes(nextSessions),
      };
    });

    if (isDemoMode) return;

    try {
      await userWorkspaceService.deleteFocusSession(user.uid, sessionId);
      showToast('Sesión de enfoque eliminada.');
    } catch (error) {
      console.error('Error deleting focus session:', error);
      setCloudSnapshot((prev) => ({
        ...prev,
        focusSessions: previous,
        focusMinutesToday: computeTodayFocusMinutes(previous),
      }));
      showToast('No se pudo eliminar la sesión.');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setActiveModule('dashboard');
    } catch (error) {
      console.error('Logout error:', error);
      showToast('No se pudo cerrar la sesión.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F2F0E9] flex">
      {/* Navegación lateral de escritorio */}
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        userName={displayName}
        userEmail={displayEmail}
        onLogout={handleLogout}
      />

      {/* Navegación móvil adaptable */}
      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        activeModule={activeModule}
        onClose={() => setMobileMenuOpen(false)}
        onSelectModule={setActiveModule}
        userName={displayName}
        userEmail={displayEmail}
        onLogout={handleLogout}
      />

      {/* Área principal */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeModule={activeModule}
          dateInfo={dateInfo}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickCreateEntry={() => setEntryModalOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          {activeModule === 'dashboard' && (
            <DashboardView
              userName={displayName}
              dateInfo={dateInfo}
              snapshot={currentSnapshot}
              loadingData={loadingData}
              isDemoMode={isDemoMode}
              onToggleDemoMode={setIsDemoMode}
              onSaveDailyThought={handleSaveDailyThought}
              onToggleHabit={handleToggleHabit}
              onCaptureClip={handleCreateArchiveAsset}
              onOpenCreateEntry={() => setEntryModalOpen(true)}
              onOpenCreateProject={() => setProjectModalOpen(true)}
              onStartFocusForProject={handleStartFocusForProject}
              onNavigate={setActiveModule}
            />
          )}

          {activeModule === 'diario' && (
            <DiarioView
              entries={currentSnapshot.entries}
              confirmDeletes={confirmDeletes}
              onCreateEntry={handleAddEntry}
              onUpdateEntry={handleUpdateEntry}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeModule === 'metricas' && (
            <MetricasView
              habits={currentSnapshot.habits}
              goals={currentSnapshot.goals}
              metricLogs={currentSnapshot.metricLogs ?? []}
              onCreateHabit={handleCreateHabit}
              onToggleHabit={handleToggleHabit}
              onDeleteHabit={handleDeleteHabit}
              onCreateGoal={handleCreateGoal}
              onUpdateGoalProgress={handleUpdateGoalProgress}
              onDeleteGoal={handleDeleteGoal}
              onSaveMetricLog={handleSaveMetricLog}
            />
          )}

          {activeModule === 'laboratorio' && (
            <LaboratorioView
              uid={isDemoMode ? 'demo' : user.uid}
              episodes={currentSnapshot.episodes}
              archiveItems={currentSnapshot.archiveItems ?? []}
              onSaveEpisode={handleSaveEpisode}
              onDeleteEpisode={handleDeleteEpisode}
              onCreateAsset={handleCreateArchiveAsset}
              onUpdateAsset={handleUpdateArchiveAsset}
              onDeleteAsset={handleDeleteArchiveAsset}
            />
          )}

          {activeModule === 'archivo' && (
            <ArchivoView
              uid={isDemoMode ? 'demo' : user.uid}
              items={currentSnapshot.archiveItems ?? []}
              onCreateAsset={handleCreateArchiveAsset}
              onUpdateAsset={handleUpdateArchiveAsset}
              onDeleteAsset={handleDeleteArchiveAsset}
            />
          )}

          {activeModule === 'proyectos' && (
            <ProyectosView
              projects={currentSnapshot.projects}
              onCreateProject={() => setProjectModalOpen(true)}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onStartFocusForProject={handleStartFocusForProject}
            />
          )}

          {activeModule === 'enfoque' && (
            <ModoEnfoqueView
              sessions={currentSnapshot.focusSessions ?? []}
              projects={currentSnapshot.projects}
              defaultMinutes={defaultFocusMinutes}
              initialProjectId={focusInitialProjectId}
              onLogSession={handleLogFocusSession}
              onDeleteSession={handleDeleteFocusSession}
            />
          )}

          {activeModule === 'configuracion' && (
            <ConfiguracionView
              userName={displayName}
              userEmail={displayEmail}
              emailVerified={user.emailVerified}
              defaultFocusMinutes={defaultFocusMinutes}
              confirmDeletes={confirmDeletes}
              snapshot={currentSnapshot}
              isDemoMode={isDemoMode}
              onUpdateDisplayName={handleUpdateDisplayName}
              onUpdatePreferences={handleUpdatePreferences}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Modales de acceso rápido */}
      <QuickEntryModal
        isOpen={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        onSave={handleAddEntry}
      />

      <QuickProjectModal
        isOpen={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSave={handleAddProject}
      />

      {/* Indicador de conectividad PWA */}
      <OfflineIndicator />

      {/* Confirmación discreta con NODO */}
      <ConfirmToast
        message={toastMessage}
        onDismiss={() => setToastMessage(null)}
      />
    </div>
  );
}
