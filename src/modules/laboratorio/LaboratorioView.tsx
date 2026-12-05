import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  Film,
  Mic,
  Play,
  Plus,
  Scissors,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TeleprompterStudioModal } from '../../components/studio/TeleprompterStudioModal';
import { TikTokClipModal } from '../../components/studio/TikTokClipModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { archiveBlobService } from '../../services/archiveBlob.service';
import {
  ArchiveAssetItem,
  ClipRole,
  EpisodePrompt,
  EpisodeScene,
  EpisodeStage,
  LabEpisodePreview,
} from '../../types/system';

interface LaboratorioViewProps {
  uid: string;
  episodes: LabEpisodePreview[];
  archiveItems: ArchiveAssetItem[];
  onSaveEpisode: (episode: LabEpisodePreview) => Promise<void>;
  onDeleteEpisode: (episodeId: string) => Promise<void>;
  onCreateAsset: (asset: ArchiveAssetItem) => Promise<void>;
  onUpdateAsset: (asset: ArchiveAssetItem) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
}

const STAGES: EpisodeStage[] = [
  'IDEA',
  'GUION',
  'STORYBOARD',
  'PRODUCCIÓN',
  'EDICIÓN',
  'TERMINADO',
];

const CLIP_ROLES: ClipRole[] = [
  'Hook 0-3s',
  'A-Roll',
  'B-Roll',
  'Transición',
  'Remate',
  'Otro',
];

const WPM_PRESETS = [
  { label: 'Pausado (125)', value: 125 },
  { label: 'Natural TikTok (150)', value: 150 },
  { label: 'Dinámico (175)', value: 175 },
];

function countSpokenWords(text: string): number {
  const cleaned = text.replace(/\[[^\]]+\]/g, ' ').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function formatSecShort(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function LaboratorioView({
  uid,
  episodes,
  archiveItems,
  onSaveEpisode,
  onDeleteEpisode,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAsset,
}: LaboratorioViewProps) {
  const scriptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [stageFilter, setStageFilter] = useState<'TODOS' | EpisodeStage>('TODOS');
  const [selectedId, setSelectedId] = useState<string | null>(
    episodes[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<
    'guion' | 'clips' | 'escenas' | 'prompts'
  >('guion');

  // New episode creation state
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDuration, setNewDuration] = useState('00:45');

  // Controlled script/hook/cta state for real-time TikTok rhythm analysis
  const [hookDraft, setHookDraft] = useState('');
  const [scriptDraft, setScriptDraft] = useState('');
  const [ctaDraft, setCtaDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [wpmDraft, setWpmDraft] = useState<number>(150);

  // Quick clip upload inside episode
  const [clipRole, setClipRole] = useState<ClipRole>('A-Roll');
  const [clipUploading, setClipUploading] = useState(false);
  const [clipThumbUrls, setClipThumbUrls] = useState<Record<string, string>>({});

  // Studio modals
  const [teleprompterOpen, setTeleprompterOpen] = useState(false);
  const [activeClipModal, setActiveClipModal] =
    useState<ArchiveAssetItem | null>(null);

  // New scene state
  const [sceneTitle, setSceneTitle] = useState('');
  const [sceneVisual, setSceneVisual] = useState('');
  const [sceneNarration, setSceneNarration] = useState('');
  const [sceneDuration, setSceneDuration] = useState('00:08');

  // New prompt state
  const [promptTool, setPromptTool] = useState('Visual / Midjourney');
  const [promptBody, setPromptBody] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filteredEpisodes = useMemo(() => {
    if (stageFilter === 'TODOS') return episodes;
    return episodes.filter((e) => e.stage === stageFilter);
  }, [episodes, stageFilter]);

  const selectedEpisode =
    episodes.find((e) => e.id === selectedId) ?? filteredEpisodes[0] ?? null;

  // Sync draft editors when switching episode
  useEffect(() => {
    if (!selectedEpisode) return;
    setHookDraft(selectedEpisode.hookText ?? '');
    setScriptDraft(selectedEpisode.script ?? '');
    setCtaDraft(selectedEpisode.ctaText ?? '');
    setNotesDraft(selectedEpisode.productionNotes ?? '');
    setWpmDraft(selectedEpisode.targetWpm ?? 150);
  }, [selectedEpisode?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clips and linked assets for selected episode
  const episodeClips = useMemo(() => {
    if (!selectedEpisode) return [];
    const codeUpper = selectedEpisode.code.toUpperCase();
    const linkedIds = new Set(selectedEpisode.linkedAssetIds ?? []);
    return archiveItems.filter((asset) => {
      const matchesCode =
        (asset.linkedEpisodeCode || '').toUpperCase() === codeUpper;
      const isVideo =
        asset.mimeType.startsWith('video/') ||
        asset.category === 'Clip TikTok' ||
        asset.category === 'Video';
      return (matchesCode && isVideo) || (linkedIds.has(asset.id) && isVideo);
    });
  }, [archiveItems, selectedEpisode]);

  // Clips capturados desde el Inbox del Dashboard sin episodio asignado aún
  const unassignedCapturedClips = useMemo(() => {
    const linkedIds = new Set(selectedEpisode?.linkedAssetIds ?? []);
    return archiveItems.filter(
      (asset) =>
        asset.category === 'Clip TikTok' &&
        !(asset.linkedEpisodeCode || '').trim() &&
        !linkedIds.has(asset.id)
    );
  }, [archiveItems, selectedEpisode]);

  // Load clip thumbnails from IndexedDB
  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];

    const loadThumbs = async () => {
      const next: Record<string, string> = {};
      for (const clip of episodeClips) {
        if (!clip.hasLocalBlob) continue;
        try {
          const thumb = await archiveBlobService.getThumbnail(
            `${uid}_${clip.id}`
          );
          if (thumb && !cancelled) {
            const url = URL.createObjectURL(thumb);
            urls.push(url);
            next[clip.id] = url;
          }
        } catch {
          // Silencioso si no hay miniatura local
        }
      }
      if (!cancelled) setClipThumbUrls(next);
    };

    loadThumbs();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [episodeClips, uid]);

  // Live TikTok Rhythm Metrics
  const rhythmStats = useMemo(() => {
    const hookWords = countSpokenWords(hookDraft);
    const bodyWords = countSpokenWords(scriptDraft);
    const ctaWords = countSpokenWords(ctaDraft);
    const totalWords = hookWords + bodyWords + ctaWords;
    const wps = Math.max(80, wpmDraft) / 60;
    const hookSec = hookWords / wps;
    const bodySec = bodyWords / wps;
    const ctaSec = ctaWords / wps;
    const totalSec = hookSec + bodySec + ctaSec;
    return {
      hookWords,
      bodyWords,
      ctaWords,
      totalWords,
      hookSec,
      bodySec,
      ctaSec,
      totalSec,
    };
  }, [hookDraft, scriptDraft, ctaDraft, wpmDraft]);

  const persistScriptFields = async (overrides?: Partial<LabEpisodePreview>) => {
    if (!selectedEpisode) return;
    await onSaveEpisode({
      ...selectedEpisode,
      hookText: hookDraft,
      script: scriptDraft,
      ctaText: ctaDraft,
      productionNotes: notesDraft,
      targetWpm: wpmDraft,
      estimatedDuration:
        rhythmStats.totalSec > 0
          ? formatSecShort(rhythmStats.totalSec)
          : selectedEpisode.estimatedDuration,
      ...overrides,
    });
  };

  const insertCueAtCursor = (cue: string) => {
    const el = scriptTextareaRef.current;
    if (!el) {
      setScriptDraft((prev) => `${prev}${prev ? '\n' : ''}${cue} `);
      return;
    }
    const start = el.selectionStart ?? scriptDraft.length;
    const end = el.selectionEnd ?? scriptDraft.length;
    const nextValue =
      scriptDraft.slice(0, start) + `${cue} ` + scriptDraft.slice(end);
    setScriptDraft(nextValue);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + cue.length + 1;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleQuickClipUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedEpisode) return;
    setClipUploading(true);
    try {
      const assetId = `asset_${Date.now()}`;
      await archiveBlobService.saveBlob(`${uid}_${assetId}`, file);
      const meta =
        await archiveBlobService.extractVideoMetadataAndThumbnail(file);
      if (meta.thumbnailBlob) {
        await archiveBlobService.saveThumbnail(
          `${uid}_${assetId}`,
          meta.thumbnailBlob
        );
      }

      const clipAsset: ArchiveAssetItem = {
        id: assetId,
        title: file.name.replace(/\.[^/.]+$/, '') || `${selectedEpisode.code} Clip`,
        folder: 'Clips TikTok',
        category: 'Clip TikTok',
        tags: [selectedEpisode.code.toLowerCase(), clipRole.toLowerCase()],
        mimeType: file.type || 'video/mp4',
        sizeBytes: file.size,
        notes: `Clip ${clipRole} para ${selectedEpisode.code}.`,
        linkedEpisodeCode: selectedEpisode.code,
        durationSeconds: meta.durationSeconds || undefined,
        clipRole,
        aspectRatio: meta.aspectRatio,
        hasLocalBlob: true,
        createdAt: new Date().toISOString(),
      };
      await onCreateAsset(clipAsset);
    } finally {
      setClipUploading(false);
    }
  };

  const handleExportProductionSheet = () => {
    if (!selectedEpisode) return;
    const clipLines = episodeClips.map((c, idx) => {
      const trimWindow =
        typeof c.trimStartSec === 'number' &&
        typeof c.trimEndSec === 'number' &&
        c.trimEndSec > c.trimStartSec
          ? `Corte útil: ${c.trimStartSec.toFixed(1)}s → ${c.trimEndSec.toFixed(1)}s`
          : `Duración: ${(c.durationSeconds ?? 0).toFixed(1)}s`;
      return `- [ ] ${idx + 1}. **${c.title}** (${c.clipRole || 'Clip'}) — ${trimWindow}${c.notes ? ` | ${c.notes}` : ''}`;
    });

    const sceneLines = (selectedEpisode.scenes ?? []).map(
      (s) =>
        `### ESC-${String(s.number).padStart(2, '0')} — ${s.title} (${s.duration}) [${s.status}]\n- Visual: ${s.visualDescription || '—'}\n- Narración: ${s.narration || '—'}`
    );

    const content = [
      `# ${selectedEpisode.code} — ${selectedEpisode.title}`,
      `Estado: ${selectedEpisode.stage} | Ritmo objetivo: ${wpmDraft} WPM | Duración estimada: ${formatSecShort(rhythmStats.totalSec)}`,
      '',
      '## Hook (0–3s)',
      hookDraft || '—',
      '',
      '## Guion',
      scriptDraft || '—',
      '',
      '## Remate / CTA',
      ctaDraft || '—',
      '',
      '## Lista de Clips y Cortes In/Out',
      ...(clipLines.length > 0 ? clipLines : ['- Sin clips cargados aún.']),
      '',
      '## Guion técnico / Escenas',
      ...(sceneLines.length > 0 ? sceneLines : ['- Sin escenas registradas.']),
      '',
      '## Notas de producción',
      notesDraft || '—',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedEpisode.code.toLowerCase()}-hoja-rodaje.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateEpisode = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const code =
      newCode.trim() || `EP-${String(episodes.length + 1).padStart(2, '0')}`;
    const ep: LabEpisodePreview = {
      id: `ep_${Date.now()}`,
      code: code.toUpperCase(),
      title: newTitle.trim(),
      description: newDesc.trim(),
      hookText: '',
      ctaText: '',
      targetWpm: 150,
      script: '',
      productionNotes: '',
      stage: 'IDEA',
      estimatedDuration: newDuration.trim() || '00:45',
      scenes: [],
      scenesCount: 0,
      aiPrompts: [],
      linkedAssetIds: [],
      createdAt: new Date().toISOString(),
    };
    await onSaveEpisode(ep);
    setSelectedId(ep.id);
    setNewCode('');
    setNewTitle('');
    setNewDesc('');
    setShowNewForm(false);
  };

  const handleAddScene = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEpisode || !sceneTitle.trim()) return;
    const currentScenes = selectedEpisode.scenes ?? [];
    const nextScene: EpisodeScene = {
      id: `sc_${Date.now()}`,
      number: currentScenes.length + 1,
      title: sceneTitle.trim(),
      visualDescription: sceneVisual.trim(),
      narration: sceneNarration.trim(),
      duration: sceneDuration.trim() || '00:08',
      status: 'pendiente',
    };
    const updatedScenes = [...currentScenes, nextScene];
    await onSaveEpisode({
      ...selectedEpisode,
      scenes: updatedScenes,
      scenesCount: updatedScenes.length,
    });
    setSceneTitle('');
    setSceneVisual('');
    setSceneNarration('');
  };

  const handleToggleSceneStatus = async (sceneId: string) => {
    if (!selectedEpisode) return;
    const updatedScenes = (selectedEpisode.scenes ?? []).map((s) =>
      s.id === sceneId
        ? {
            ...s,
            status: (s.status === 'pendiente' ? 'listo' : 'pendiente') as
              | 'pendiente'
              | 'listo',
          }
        : s
    );
    await onSaveEpisode({
      ...selectedEpisode,
      scenes: updatedScenes,
      scenesCount: updatedScenes.length,
    });
  };

  const handleMoveScene = async (index: number, delta: -1 | 1) => {
    if (!selectedEpisode) return;
    const list = [...(selectedEpisode.scenes ?? [])];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    const renumbered = list.map((s, idx) => ({ ...s, number: idx + 1 }));
    await onSaveEpisode({
      ...selectedEpisode,
      scenes: renumbered,
      scenesCount: renumbered.length,
    });
  };

  const handleDeleteScene = async (sceneId: string) => {
    if (!selectedEpisode) return;
    const renumbered = (selectedEpisode.scenes ?? [])
      .filter((s) => s.id !== sceneId)
      .map((s, idx) => ({ ...s, number: idx + 1 }));
    await onSaveEpisode({
      ...selectedEpisode,
      scenes: renumbered,
      scenesCount: renumbered.length,
    });
  };

  const handleAddPrompt = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEpisode || !promptBody.trim()) return;
    const nextPrompt: EpisodePrompt = {
      id: `prm_${Date.now()}`,
      tool: promptTool.trim() || 'Visual',
      prompt: promptBody.trim(),
    };
    await onSaveEpisode({
      ...selectedEpisode,
      aiPrompts: [...(selectedEpisode.aiPrompts ?? []), nextPrompt],
    });
    setPromptBody('');
  };

  const handleDeletePrompt = async (promptId: string) => {
    if (!selectedEpisode) return;
    await onSaveEpisode({
      ...selectedEpisode,
      aiPrompts: (selectedEpisode.aiPrompts ?? []).filter(
        (p) => p.id !== promptId
      ),
    });
  };

  const handleToggleLinkedAsset = async (assetId: string) => {
    if (!selectedEpisode) return;
    const current = selectedEpisode.linkedAssetIds ?? [];
    const next = current.includes(assetId)
      ? current.filter((id) => id !== assetId)
      : [...current, assetId];
    await onSaveEpisode({
      ...selectedEpisode,
      linkedAssetIds: next,
    });
  };

  const handleCopyPrompt = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Silencioso si el portapapeles no está disponible
    }
  };

  const totalBarSec = Math.max(1, rhythmStats.totalSec);
  const hookPct = (rhythmStats.hookSec / totalBarSec) * 100;
  const bodyPct = (rhythmStats.bodySec / totalBarSec) * 100;
  const ctaPct = (rhythmStats.ctaSec / totalBarSec) * 100;

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera del Estudio Audiovisual */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#777777]">
              <Film className="w-3.5 h-3.5 text-[#F5C400]" />
              <span>ESTUDIO DE PRODUCCIÓN VERTICAL · SERIE TIKTOK</span>
            </div>
            <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
              Laboratorio creativo
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Medidor de ritmo hablado, teleprompter con cámara 9:16, bóveda de clips con cortes In/Out y simulador de Zona Segura TikTok.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap self-start md:self-auto"
          >
            <Plus className="w-4 h-4" strokeWidth={2.2} />
            <span>{showNewForm ? 'Cerrar formulario' : 'Nuevo episodio'}</span>
          </button>
        </div>

        {/* Formulario inline nuevo episodio */}
        {showNewForm && (
          <form
            onSubmit={handleCreateEpisode}
            className="mt-5 pt-5 border-t border-[#F2F0E9]/10 grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <input
              type="text"
              maxLength={20}
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="Código (EP-01)"
              className="sm:col-span-2 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
            <input
              type="text"
              maxLength={160}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título del episodio TikTok..."
              className="sm:col-span-5 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
            <input
              type="text"
              maxLength={20}
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              placeholder="Meta (00:45)"
              className="sm:col-span-2 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
            <button
              type="submit"
              className="sm:col-span-3 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
            >
              Crear episodio
            </button>
            <input
              type="text"
              maxLength={1000}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Premisa o ángulo del episodio..."
              className="sm:col-span-12 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
          </form>
        )}

        {/* Filtro por estado de producción */}
        <div className="mt-5 pt-4 border-t border-[#F2F0E9]/10 flex flex-wrap gap-1.5">
          {(['TODOS', ...STAGES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                stageFilter === st
                  ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                  : 'border-[#F2F0E9]/10 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </section>

      {episodes.length === 0 ? (
        <div className="space-y-6">
          <EmptyState
            nodoVariant="observing"
            title="Laboratorio sin episodios"
            description="Crea tu primer episodio de la serie para medir el ritmo hablado, leer en Teleprompter 9:16 y guardar tus clips."
            actionLabel="Crear primer episodio"
            onAction={() => setShowNewForm(true)}
          />

          {unassignedCapturedClips.length > 0 && (
            <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6 space-y-3">
              <p className="font-mono text-[11px] text-[#F5C400]">
                CLIPS DEL INBOX EN ESPERA ({unassignedCapturedClips.length})
              </p>
              <ul className="divide-y divide-[#F2F0E9]/10 border border-[#F2F0E9]/10 bg-[#0A0A0A]">
                {unassignedCapturedClips.map((clip) => (
                  <li
                    key={clip.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] text-[#F5C400]">
                        {clip.clipRole || 'Clip'}
                        {clip.tags.length > 0
                          ? ` · ${clip.tags.map((t) => `#${t}`).join(' ')}`
                          : ''}
                      </p>
                      <p className="text-xs font-medium text-[#F2F0E9] truncate">
                        {clip.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveClipModal(clip)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F2F0E9]/15 text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver ficha</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Lista de episodios */}
          <section className="lg:col-span-4 border border-[#F2F0E9]/10 bg-[#111111] p-6">
            <SectionHeader
              index="01."
              title="Episodios"
              subtitle={`${filteredEpisodes.length} en vista`}
            />

            <ul className="mt-4 divide-y divide-[#F2F0E9]/10">
              {filteredEpisodes.map((ep) => {
                const isSelected = selectedEpisode?.id === ep.id;
                const epClipCount = archiveItems.filter(
                  (a) =>
                    (a.linkedEpisodeCode || '').toUpperCase() ===
                      ep.code.toUpperCase() &&
                    (a.mimeType.startsWith('video/') ||
                      a.category === 'Clip TikTok' ||
                      a.category === 'Video')
                ).length;

                return (
                  <li key={ep.id} className="py-3 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(ep.id);
                        setPendingDeleteId(null);
                      }}
                      className={`w-full text-left p-3 -mx-3 transition-colors ${
                        isSelected
                          ? 'bg-[#191919] border border-[#F5C400]/40'
                          : 'hover:bg-[#151515] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[11px] text-[#777777]">
                        <span className="text-[#F5C400]">{ep.code}</span>
                        <span>{ep.stage}</span>
                      </div>
                      <h3 className="mt-1 font-sans text-sm font-semibold text-[#F2F0E9]">
                        {ep.title}
                      </h3>
                      <p className="mt-1.5 font-mono text-[11px] text-[#777777] tabular-nums">
                        {ep.estimatedDuration} · {epClipCount} clips ·{' '}
                        {(ep.scenes ?? []).length} escenas
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Estudio de producción del episodio seleccionado */}
          {selectedEpisode && (
            <section className="lg:col-span-8 border border-[#F2F0E9]/15 bg-[#111111] p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#F2F0E9]/10">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[11px] text-[#F5C400]">
                    {selectedEpisode.code} · RITMO{' '}
                    {formatSecShort(rhythmStats.totalSec)} ·{' '}
                    {episodeClips.length} CLIPS
                  </span>
                  <h3 className="mt-1 font-sans text-lg font-semibold text-[#F2F0E9]">
                    {selectedEpisode.title}
                  </h3>
                  {selectedEpisode.description && (
                    <p className="mt-1 text-xs text-[#777777] leading-relaxed">
                      {selectedEpisode.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTeleprompterOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Teleprompter &amp; Grabar</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportProductionSheet}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F2F0E9]/15 bg-[#0A0A0A] text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Hoja de rodaje</span>
                  </button>

                  <select
                    aria-label="Estado de producción del episodio"
                    value={selectedEpisode.stage}
                    onChange={(e) =>
                      onSaveEpisode({
                        ...selectedEpisode,
                        stage: e.target.value as EpisodeStage,
                      })
                    }
                    className="bg-[#0A0A0A] border border-[#F5C400]/40 px-3 py-1.5 text-xs font-mono text-[#F5C400] focus:outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      if (pendingDeleteId !== selectedEpisode.id) {
                        setPendingDeleteId(selectedEpisode.id);
                        return;
                      }
                      onDeleteEpisode(selectedEpisode.id);
                      setPendingDeleteId(null);
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 border text-xs font-mono ${
                      pendingDeleteId === selectedEpisode.id
                        ? 'border-[#F5C400] bg-[#F5C400] text-[#0A0A0A] font-semibold'
                        : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F5C400]'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {pendingDeleteId === selectedEpisode.id
                        ? 'Confirmar'
                        : 'Eliminar'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Subnavegación del estudio */}
              <div className="flex flex-wrap gap-1 p-1 bg-[#0A0A0A] border border-[#F2F0E9]/10">
                {(
                  [
                    ['guion', 'Guion y Ritmo TikTok'],
                    ['clips', `Clips & Tomas (${episodeClips.length})`],
                    ['escenas', `Escenas (${(selectedEpisode.scenes ?? []).length})`],
                    ['prompts', `Prompts (${(selectedEpisode.aiPrompts ?? []).length})`],
                  ] as const
                ).map(([tabId, label]) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setActiveTab(tabId)}
                    className={`px-3 py-1.5 text-xs font-mono transition-colors ${
                      activeTab === tabId
                        ? 'bg-[#191919] text-[#F5C400]'
                        : 'text-[#777777] hover:text-[#F2F0E9]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* TAB 1: Guion y Medidor de Ritmo TikTok */}
              {activeTab === 'guion' && (
                <div className="space-y-5">
                  {/* Telemetría real de ritmo hablado */}
                  <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-[10px] text-[#F5C400]">
                          ANALIZADOR DE RITMO HABLADO TIKTOK
                        </span>
                        <p className="mt-1 font-mono text-xs text-[#F2F0E9] tabular-nums">
                          Duración estimada:{' '}
                          <span className="text-[#F5C400] font-bold">
                            {formatSecShort(rhythmStats.totalSec)}
                          </span>{' '}
                          · {rhythmStats.totalWords} palabras · Hook:{' '}
                          <span
                            className={
                              rhythmStats.hookSec > 3.5
                                ? 'text-amber-400'
                                : 'text-[#F2F0E9]'
                            }
                          >
                            {rhythmStats.hookSec.toFixed(1)} s
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {WPM_PRESETS.map((preset) => (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => {
                              setWpmDraft(preset.value);
                              persistScriptFields({ targetWpm: preset.value });
                            }}
                            className={`px-2.5 py-1 text-[10px] font-mono border ${
                              wpmDraft === preset.value
                                ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                                : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F2F0E9]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Barra visual de estructura Hook / Desarrollo / Cierre */}
                    <div className="h-2 w-full bg-[#181818] flex overflow-hidden">
                      <div
                        style={{ width: `${Math.max(hookPct, rhythmStats.hookWords ? 4 : 0)}%` }}
                        className="bg-[#F5C400] transition-all"
                        title={`Hook: ${rhythmStats.hookSec.toFixed(1)}s`}
                      />
                      <div
                        style={{ width: `${Math.max(bodyPct, rhythmStats.bodyWords ? 4 : 0)}%` }}
                        className="bg-[#F2F0E9]/70 transition-all"
                        title={`Desarrollo: ${rhythmStats.bodySec.toFixed(1)}s`}
                      />
                      <div
                        style={{ width: `${Math.max(ctaPct, rhythmStats.ctaWords ? 4 : 0)}%` }}
                        className="bg-[#777777] transition-all"
                        title={`Remate: ${rhythmStats.ctaSec.toFixed(1)}s`}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#777777] tabular-nums">
                      <span>
                        Hook {rhythmStats.hookSec.toFixed(1)}s · Desarrollo{' '}
                        {rhythmStats.bodySec.toFixed(1)}s · Remate{' '}
                        {rhythmStats.ctaSec.toFixed(1)}s
                      </span>
                      {rhythmStats.hookSec > 3.5 && (
                        <span className="text-[#F5C400]">
                          Hook &gt; 3.5 s: acorta la frase inicial para frenar el scroll
                        </span>
                      )}
                      {rhythmStats.totalSec > 60 && (
                        <span className="text-[#F5C400]">
                          Supera 60 s ({formatSecShort(rhythmStats.totalSec)})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Hook 0-3s */}
                  <div>
                    <label className="block font-mono text-[11px] text-[#F5C400] mb-1.5">
                      HOOK INICIAL (PRIMEROS 3 SEGUNDOS · MÁX. 10 PALABRAS)
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={hookDraft}
                      onChange={(e) => setHookDraft(e.target.value)}
                      onBlur={() => persistScriptFields()}
                      placeholder="Ej. Nadie te dice qué pasa cuando dejas de correr..."
                      className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-sm text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                    />
                  </div>

                  {/* Guion principal con insertadores de marcas de ritmo */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="font-mono text-[11px] text-[#777777]">
                        GUION / NARRACIÓN (GUARDA AL SALIR DEL CAMPO)
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {['[PAUSA 1s]', '[CORTE]', '[B-ROLL]', '[ZOOM]'].map(
                          (cue) => (
                            <button
                              key={cue}
                              type="button"
                              onClick={() => insertCueAtCursor(cue)}
                              className="px-2 py-0.5 border border-[#F2F0E9]/15 bg-[#0A0A0A] font-mono text-[10px] text-[#F5C400] hover:border-[#F5C400]"
                            >
                              + {cue}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                    <textarea
                      ref={scriptTextareaRef}
                      rows={10}
                      maxLength={16000}
                      value={scriptDraft}
                      onChange={(e) => setScriptDraft(e.target.value)}
                      onBlur={() => persistScriptFields()}
                      placeholder="Escribe la narración de tu episodio. Usa los botones superiores para marcar pausas y cortes de cámara..."
                      className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-4 text-sm text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
                    />
                  </div>

                  {/* Remate / CTA */}
                  <div>
                    <label className="block font-mono text-[11px] text-[#777777] mb-1.5">
                      REMATE / CIERRE (CTA DE SERIE)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={ctaDraft}
                      onChange={(e) => setCtaDraft(e.target.value)}
                      onBlur={() => persistScriptFields()}
                      placeholder="Ej. Guarda este registro y sigue la parte 2..."
                      className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] text-[#777777] mb-1.5">
                      NOTAS DE PRODUCCIÓN Y DIRECCIÓN
                    </label>
                    <textarea
                      rows={3}
                      maxLength={3000}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      onBlur={() => persistScriptFields()}
                      placeholder="Iluminación, música, transición o ubicación..."
                      className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-3 text-xs text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: Bóveda de Clips & Tomas del Episodio */}
              {activeTab === 'clips' && (
                <div className="space-y-6">
                  {/* Barra de captura/subida directa para este episodio */}
                  <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-[11px] text-[#F5C400]">
                          SUBIR O GRABAR CLIPS PARA {selectedEpisode.code}
                        </p>
                        <p className="mt-0.5 text-xs text-[#777777]">
                          Sube tomas desde tu galería o grábalas leyendo el teleprompter en 9:16.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setTeleprompterOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F5C400] bg-[#1A170A] text-xs font-mono text-[#F5C400] hover:bg-[#F5C400] hover:text-[#0A0A0A] transition-colors"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Grabar toma en vivo</span>
                        </button>

                        <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold cursor-pointer hover:bg-[#F2F0E9] transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {clipUploading ? 'Procesando...' : 'Subir clip (MP4/MOV)'}
                          </span>
                          <input
                            type="file"
                            accept="video/*"
                            disabled={clipUploading}
                            onChange={handleQuickClipUpload}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F2F0E9]/10">
                      <span className="font-mono text-[10px] text-[#777777] mr-1">
                        ROL AL SUBIR:
                      </span>
                      {CLIP_ROLES.map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setClipRole(role)}
                          className={`px-2.5 py-1 text-[10px] font-mono border ${
                            clipRole === role
                              ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                              : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F2F0E9]'
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Lista/Grid de clips del episodio */}
                  {episodeClips.length === 0 ? (
                    <EmptyState
                      compact
                      nodoVariant="idle"
                      title={`Sin clips en ${selectedEpisode.code}`}
                      description="Sube una toma de tu teléfono o grábala con el Teleprompter 9:16 para revisar Zona Segura y marcar cortes In/Out."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {episodeClips.map((clip) => {
                        const thumb = clipThumbUrls[clip.id];
                        const hasTrim =
                          typeof clip.trimStartSec === 'number' &&
                          typeof clip.trimEndSec === 'number' &&
                          clip.trimEndSec > clip.trimStartSec;

                        return (
                          <article
                            key={clip.id}
                            className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-2.5">
                              {thumb && (
                                <button
                                  type="button"
                                  onClick={() => setActiveClipModal(clip)}
                                  className="relative w-full h-36 bg-black border border-[#F2F0E9]/10 overflow-hidden flex items-center justify-center group"
                                >
                                  <img
                                    src={thumb}
                                    alt={clip.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="w-9 h-9 bg-[#F5C400] text-[#0A0A0A] flex items-center justify-center absolute">
                                    <Play
                                      className="w-4 h-4 ml-0.5"
                                      fill="currentColor"
                                    />
                                  </span>
                                  {clip.durationSeconds ? (
                                    <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/85 font-mono text-[10px] text-[#F2F0E9] tabular-nums">
                                      {formatSecShort(clip.durationSeconds)} ·{' '}
                                      {clip.aspectRatio || '9:16'}
                                    </span>
                                  ) : null}
                                </button>
                              )}

                              <div>
                                <p className="font-mono text-[10px] text-[#F5C400]">
                                  {clip.clipRole || 'Clip'}
                                  {clip.tags.length > 0
                                    ? ` · ${clip.tags.map((t) => `#${t}`).join(' ')}`
                                    : ''}
                                  {hasTrim
                                    ? ` · Corte ${clip.trimStartSec?.toFixed(1)}s → ${clip.trimEndSec?.toFixed(1)}s`
                                    : ''}
                                </p>
                                <h4 className="mt-1 font-sans text-sm font-semibold text-[#F2F0E9] truncate">
                                  {clip.title}
                                </h4>
                                {!thumb && (clip.externalUrl || clip.promptText) && (
                                  <p className="mt-1 font-mono text-[11px] text-[#F2F0E9]/70 truncate">
                                    {clip.externalUrl || clip.promptText}
                                  </p>
                                )}
                                {clip.notes && (
                                  <p className="mt-1 text-xs text-[#777777] line-clamp-2">
                                    {clip.notes}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-[#F2F0E9]/10 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveClipModal(clip)}
                                className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F2F0E9] hover:text-[#F5C400]"
                              >
                                {clip.hasLocalBlob ? (
                                  <Scissors className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {clip.hasLocalBlob
                                    ? 'Zona Segura / Cortes'
                                    : 'Ver ficha / Fuente'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={async () => {
                                  if (clip.hasLocalBlob) {
                                    await archiveBlobService
                                      .deleteBlob(`${uid}_${clip.id}`)
                                      .catch(() => {});
                                  }
                                  await onDeleteAsset(clip.id);
                                }}
                                aria-label={`Eliminar ${clip.title}`}
                                className="p-1.5 text-[#777777] hover:text-[#F5C400]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Clips capturados desde el Inbox del Dashboard pendientes de asignar */}
                  {unassignedCapturedClips.length > 0 && (
                    <div className="pt-4 border-t border-[#F2F0E9]/10 space-y-2.5">
                      <p className="font-mono text-[11px] text-[#F5C400]">
                        BANDEJA DE INBOX SIN EPISODIO ({unassignedCapturedClips.length})
                      </p>
                      <ul className="divide-y divide-[#F2F0E9]/10 border border-[#F2F0E9]/10 bg-[#0A0A0A]">
                        {unassignedCapturedClips.map((clip) => (
                          <li
                            key={clip.id}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-[10px] text-[#F5C400]">
                                {clip.clipRole || 'Clip'}
                                {clip.tags.length > 0
                                  ? ` · ${clip.tags.map((t) => `#${t}`).join(' ')}`
                                  : ''}
                              </p>
                              <p className="text-xs font-medium text-[#F2F0E9] truncate">
                                {clip.title}
                              </p>
                              {clip.notes && (
                                <p className="text-[11px] text-[#777777] truncate">
                                  {clip.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setActiveClipModal(clip)}
                                className="p-1.5 text-[#777777] hover:text-[#F2F0E9]"
                                aria-label={`Ver ${clip.title}`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateAsset({
                                    ...clip,
                                    linkedEpisodeCode: selectedEpisode.code,
                                  })
                                }
                                className="px-3 py-1 border border-[#F5C400]/40 bg-[#14130D] text-[11px] font-mono text-[#F5C400] hover:bg-[#F5C400] hover:text-[#0A0A0A] transition-colors"
                              >
                                Asignar a {selectedEpisode.code}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Otros activos del Archivo vinculables */}
                  {archiveItems.length > 0 && (
                    <div className="pt-4 border-t border-[#F2F0E9]/10 space-y-2.5">
                      <p className="font-mono text-[11px] text-[#777777]">
                        OTROS ACTIVOS DEL ARCHIVO VINCULABLES A{' '}
                        <span className="text-[#F2F0E9]">{selectedEpisode.code}</span>
                      </p>
                      <ul className="divide-y divide-[#F2F0E9]/10 border border-[#F2F0E9]/10 bg-[#0A0A0A]">
                        {archiveItems.map((asset) => {
                          const linked = (
                            selectedEpisode.linkedAssetIds ?? []
                          ).includes(asset.id);
                          return (
                            <li
                              key={asset.id}
                              className="px-4 py-2.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-[#F2F0E9] truncate">
                                  {asset.title}
                                </p>
                                <p className="font-mono text-[10px] text-[#777777]">
                                  {asset.category} · {asset.folder}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setActiveClipModal(asset)}
                                  className="p-1.5 text-[#777777] hover:text-[#F2F0E9]"
                                  aria-label={`Ver ${asset.title}`}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleLinkedAsset(asset.id)}
                                  className={`px-3 py-1 text-[11px] font-mono border ${
                                    linked
                                      ? 'border-[#F5C400] bg-[#F5C400] text-[#0A0A0A] font-semibold'
                                      : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F2F0E9]'
                                  }`}
                                >
                                  {linked ? 'Vinculado' : 'Vincular'}
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Editor visual de escenas */}
              {activeTab === 'escenas' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleAddScene}
                    className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-3"
                  >
                    <p className="font-mono text-[11px] text-[#F5C400]">
                      AÑADIR ESCENA
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={sceneTitle}
                        onChange={(e) => setSceneTitle(e.target.value)}
                        placeholder="Título de escena..."
                        className="sm:col-span-3 bg-[#111111] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                      />
                      <input
                        type="text"
                        value={sceneDuration}
                        onChange={(e) => setSceneDuration(e.target.value)}
                        placeholder="00:08"
                        className="bg-[#111111] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <textarea
                        rows={2}
                        value={sceneVisual}
                        onChange={(e) => setSceneVisual(e.target.value)}
                        placeholder="Descripción visual (plano 9:16, texto en pantalla, B-Roll)..."
                        className="bg-[#111111] border border-[#F2F0E9]/15 p-2.5 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                      />
                      <textarea
                        rows={2}
                        value={sceneNarration}
                        onChange={(e) => setSceneNarration(e.target.value)}
                        placeholder="Voz en off / frase exacta..."
                        className="bg-[#111111] border border-[#F2F0E9]/15 p-2.5 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
                    >
                      Añadir escena al guion técnico
                    </button>
                  </form>

                  {(selectedEpisode.scenes ?? []).length === 0 ? (
                    <EmptyState
                      compact
                      nodoVariant="idle"
                      title="Sin escenas divididas"
                      description="Divide el episodio en escenas numeradas con plano visual y narración."
                    />
                  ) : (
                    <div className="space-y-3">
                      {(selectedEpisode.scenes ?? []).map((scene, idx) => (
                        <div
                          key={scene.id}
                          className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-mono text-xs">
                              <span className="text-[#F5C400] tabular-nums">
                                ESC-{String(scene.number).padStart(2, '0')}
                              </span>
                              <span className="text-[#F2F0E9] font-sans font-semibold">
                                {scene.title}
                              </span>
                              <span className="text-[#777777] tabular-nums">
                                · {scene.duration}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleToggleSceneStatus(scene.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border ${
                                  scene.status === 'listo'
                                    ? 'border-[#F5C400] text-[#F5C400]'
                                    : 'border-[#F2F0E9]/15 text-[#777777]'
                                }`}
                              >
                                {scene.status === 'listo' && (
                                  <Check className="w-3 h-3" />
                                )}
                                <span>{scene.status.toUpperCase()}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveScene(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Subir escena"
                                className="p-1.5 text-[#777777] hover:text-[#F2F0E9] disabled:opacity-30"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveScene(idx, 1)}
                                disabled={
                                  idx === (selectedEpisode.scenes ?? []).length - 1
                                }
                                aria-label="Bajar escena"
                                className="p-1.5 text-[#777777] hover:text-[#F2F0E9] disabled:opacity-30"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteScene(scene.id)}
                                aria-label="Eliminar escena"
                                className="p-1.5 text-[#777777] hover:text-[#F5C400]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F2F0E9]/10 text-xs">
                            <div>
                              <span className="font-mono text-[10px] text-[#777777]">
                                VISUAL
                              </span>
                              <p className="mt-1 text-[#F2F0E9]/90 leading-relaxed">
                                {scene.visualDescription || 'Sin descripción visual'}
                              </p>
                            </div>
                            <div>
                              <span className="font-mono text-[10px] text-[#777777]">
                                NARRACIÓN
                              </span>
                              <p className="mt-1 text-[#777777] leading-relaxed">
                                {scene.narration || 'Silencio / ambiente'}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Prompts visuales / sonoros */}
              {activeTab === 'prompts' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddPrompt}
                    className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-3"
                  >
                    <input
                      type="text"
                      value={promptTool}
                      onChange={(e) => setPromptTool(e.target.value)}
                      placeholder="Herramienta (Midjourney, Runway, ElevenLabs...)"
                      className="w-full bg-[#111111] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                    />
                    <textarea
                      rows={3}
                      value={promptBody}
                      onChange={(e) => setPromptBody(e.target.value)}
                      placeholder="Prompt exacto, parámetros de cámara o estilo visual..."
                      className="w-full bg-[#111111] border border-[#F2F0E9]/15 p-3 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9]"
                    >
                      Guardar prompt
                    </button>
                  </form>

                  {(selectedEpisode.aiPrompts ?? []).length === 0 ? (
                    <EmptyState
                      compact
                      nodoVariant="idle"
                      title="Sin prompts guardados"
                      description="Conserva aquí los prompts visuales o sonoros vinculados a este episodio."
                    />
                  ) : (
                    <ul className="space-y-3">
                      {(selectedEpisode.aiPrompts ?? []).map((item) => (
                        <li
                          key={item.id}
                          className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4"
                        >
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F2F0E9]/10">
                            <span className="font-mono text-[11px] text-[#F5C400]">
                              {item.tool}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyPrompt(item.id, item.prompt)
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-mono text-[#777777] hover:text-[#F2F0E9]"
                              >
                                <Copy className="w-3 h-3" />
                                <span>
                                  {copiedId === item.id ? 'Copiado' : 'Copiar'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePrompt(item.id)}
                                className="text-[#777777] hover:text-[#F5C400]"
                                aria-label="Eliminar prompt"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="mt-2 font-mono text-xs text-[#F2F0E9]/90 leading-relaxed whitespace-pre-wrap">
                            {item.prompt}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Modal Estudio Teleprompter + Grabadora 9:16 */}
      {teleprompterOpen && selectedEpisode && (
        <TeleprompterStudioModal
          uid={uid}
          episode={{
            ...selectedEpisode,
            hookText: hookDraft,
            script: scriptDraft,
            ctaText: ctaDraft,
            targetWpm: wpmDraft,
          }}
          onClose={() => setTeleprompterOpen(false)}
          onSaveRecordedClip={async (clipAsset) => {
            await onCreateAsset(clipAsset);
            setActiveTab('clips');
          }}
        />
      )}

      {/* Modal Monitor 9:16 + Simulador Zona Segura TikTok + Cortes In/Out */}
      {activeClipModal && (
        <TikTokClipModal
          uid={uid}
          item={activeClipModal}
          onClose={() => setActiveClipModal(null)}
          onUpdateAsset={async (updated) => {
            await onUpdateAsset(updated);
            setActiveClipModal(updated);
          }}
          onCaptureFrameAsset={onCreateAsset}
        />
      )}
    </div>
  );
}
