import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Film,
  Plus,
  Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import {
  ArchiveAssetItem,
  EpisodePrompt,
  EpisodeScene,
  EpisodeStage,
  LabEpisodePreview,
} from '../../types/system';

interface LaboratorioViewProps {
  episodes: LabEpisodePreview[];
  archiveItems: ArchiveAssetItem[];
  onSaveEpisode: (episode: LabEpisodePreview) => Promise<void>;
  onDeleteEpisode: (episodeId: string) => Promise<void>;
}

const STAGES: EpisodeStage[] = [
  'IDEA',
  'GUION',
  'STORYBOARD',
  'PRODUCCIÓN',
  'EDICIÓN',
  'TERMINADO',
];

export function LaboratorioView({
  episodes,
  archiveItems,
  onSaveEpisode,
  onDeleteEpisode,
}: LaboratorioViewProps) {
  const [stageFilter, setStageFilter] = useState<'TODOS' | EpisodeStage>('TODOS');
  const [selectedId, setSelectedId] = useState<string | null>(
    episodes[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<
    'guion' | 'escenas' | 'prompts' | 'referencias'
  >('guion');

  // New episode creation state
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDuration, setNewDuration] = useState('08:00');

  // New scene state
  const [sceneTitle, setSceneTitle] = useState('');
  const [sceneVisual, setSceneVisual] = useState('');
  const [sceneNarration, setSceneNarration] = useState('');
  const [sceneDuration, setSceneDuration] = useState('00:45');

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
      script: '',
      productionNotes: '',
      stage: 'IDEA',
      estimatedDuration: newDuration.trim() || '08:00',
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
      duration: sceneDuration.trim() || '00:30',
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
      tool: promptTool.trim() || 'IA',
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

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera del Estudio Audiovisual */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#777777]">
              <Film className="w-3.5 h-3.5 text-[#F5C400]" />
              <span>ESTUDIO DE PRODUCCIÓN AUDIOVISUAL REGISTRO CERO</span>
            </div>
            <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
              Laboratorio creativo
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Episodios, guiones, editor visual de escenas, prompts de IA y referencias vinculadas.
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
              placeholder="Título del episodio..."
              className="sm:col-span-5 bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
            />
            <input
              type="text"
              maxLength={20}
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              placeholder="Duración (08:00)"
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
              placeholder="Premisa o descripción breve del episodio..."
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
        <EmptyState
          nodoVariant="observing"
          title="Laboratorio sin episodios"
          description="Crea tu primer episodio de REGISTRO CERO para redactar el guion, estructurar escenas y guardar prompts."
          actionLabel="Crear primer episodio"
          onAction={() => setShowNewForm(true)}
        />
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
                const pendingScenes = (ep.scenes ?? []).filter(
                  (s) => s.status === 'pendiente'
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
                        {ep.estimatedDuration} · {(ep.scenes ?? []).length} escenas
                        {pendingScenes > 0 ? ` (${pendingScenes} pendientes)` : ''}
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
                    {selectedEpisode.code} · DURACIÓN {selectedEpisode.estimatedDuration}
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

                <div className="flex items-center gap-2 shrink-0">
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
                    ['guion', 'Guion y notas'],
                    ['escenas', `Escenas (${(selectedEpisode.scenes ?? []).length})`],
                    ['prompts', `Prompts IA (${(selectedEpisode.aiPrompts ?? []).length})`],
                    ['referencias', `Archivo (${(selectedEpisode.linkedAssetIds ?? []).length})`],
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

              {/* TAB 1: Guion y notas */}
              {activeTab === 'guion' && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-mono text-[11px] text-[#777777] mb-1.5">
                      GUION LITERARIO / NARRACIÓN (GUARDA AL SALIR DEL CAMPO)
                    </label>
                    <textarea
                      rows={11}
                      maxLength={16000}
                      key={`${selectedEpisode.id}-script`}
                      defaultValue={selectedEpisode.script || ''}
                      onBlur={(e) => {
                        if (e.target.value !== (selectedEpisode.script || '')) {
                          onSaveEpisode({
                            ...selectedEpisode,
                            script: e.target.value,
                          });
                        }
                      }}
                      placeholder="Escribe la narración, tiempos de silencio y estructura del episodio..."
                      className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-4 text-sm text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] text-[#777777] mb-1.5">
                      NOTAS DE PRODUCCIÓN Y DIRECCIÓN
                    </label>
                    <textarea
                      rows={4}
                      maxLength={3000}
                      key={`${selectedEpisode.id}-notes`}
                      defaultValue={selectedEpisode.productionNotes || ''}
                      onBlur={(e) => {
                        if (
                          e.target.value !==
                          (selectedEpisode.productionNotes || '')
                        ) {
                          onSaveEpisode({
                            ...selectedEpisode,
                            productionNotes: e.target.value,
                          });
                        }
                      }}
                      placeholder="Cámara, ritmo de montaje, diseño sonoro, pendientes..."
                      className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-3 text-xs text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: Editor visual de escenas */}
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
                        placeholder="00:45"
                        className="bg-[#111111] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <textarea
                        rows={2}
                        value={sceneVisual}
                        onChange={(e) => setSceneVisual(e.target.value)}
                        placeholder="Descripción visual (plano, iluminación, NODO, encuadre)..."
                        className="bg-[#111111] border border-[#F2F0E9]/15 p-2.5 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
                      />
                      <textarea
                        rows={2}
                        value={sceneNarration}
                        onChange={(e) => setSceneNarration(e.target.value)}
                        placeholder="Voz en off / texto en pantalla..."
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
                      description="Divide el episodio en escenas numeradas con descripción visual y narración."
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

              {/* TAB 3: Prompts para herramientas de IA */}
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

              {/* TAB 4: Referencias vinculadas del Archivo */}
              {activeTab === 'referencias' && (
                <div className="space-y-3">
                  <p className="text-xs text-[#777777]">
                    Selecciona los recursos de tu módulo Archivo asociados a{' '}
                    <span className="text-[#F2F0E9]">{selectedEpisode.code}</span>:
                  </p>

                  {archiveItems.length === 0 ? (
                    <EmptyState
                      compact
                      nodoVariant="empty"
                      title="No hay recursos en Archivo"
                      description="Sube imágenes, audios o documentos en el módulo Archivo para asociarlos a este episodio."
                    />
                  ) : (
                    <ul className="divide-y divide-[#F2F0E9]/10 border border-[#F2F0E9]/10 bg-[#0A0A0A]">
                      {archiveItems.map((asset) => {
                        const linked = (
                          selectedEpisode.linkedAssetIds ?? []
                        ).includes(asset.id);
                        return (
                          <li
                            key={asset.id}
                            className="px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#F2F0E9] truncate">
                                {asset.title}
                              </p>
                              <p className="font-mono text-[10px] text-[#777777]">
                                {asset.category} · {asset.folder}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleLinkedAsset(asset.id)}
                              className={`px-3 py-1 text-[11px] font-mono border shrink-0 ${
                                linked
                                  ? 'border-[#F5C400] bg-[#F5C400] text-[#0A0A0A] font-semibold'
                                  : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F2F0E9]'
                              }`}
                            >
                              {linked ? 'Vinculado' : 'Vincular'}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
