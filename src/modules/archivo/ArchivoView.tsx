import {
  Download,
  Eye,
  Film,
  Folder,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { TikTokClipModal } from '../../components/studio/TikTokClipModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { archiveBlobService } from '../../services/archiveBlob.service';
import {
  ArchiveAssetItem,
  ArchiveCategory,
  ClipAspectRatio,
  ClipRole,
} from '../../types/system';

interface ArchivoViewProps {
  uid: string;
  items: ArchiveAssetItem[];
  onCreateAsset: (asset: ArchiveAssetItem) => Promise<void>;
  onUpdateAsset: (asset: ArchiveAssetItem) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
}

const CATEGORIES: ArchiveCategory[] = [
  'Clip TikTok',
  'Video',
  'Imagen',
  'Ilustración',
  'Personaje',
  'Animación',
  'Audio',
  'SFX',
  'Logotipo',
  'Referencia',
  'Prompt',
  'Documento',
];

const CLIP_ROLES: ClipRole[] = [
  'Hook 0-3s',
  'A-Roll',
  'B-Roll',
  'Transición',
  'Remate',
  'Otro',
];

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(sec?: number): string {
  if (!sec || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ArchivoView({
  uid,
  items,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAsset,
}: ArchivoViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('Todas');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ArchiveCategory>(
    'Todas'
  );
  const [onlyClips, setOnlyClips] = useState(false);

  // Add resource state
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [title, setTitle] = useState('');
  const [folder, setFolder] = useState('Clips TikTok');
  const [category, setCategory] = useState<ArchiveCategory>('Clip TikTok');
  const [clipRole, setClipRole] = useState<ClipRole>('A-Roll');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [promptText, setPromptText] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [linkedEpisodeCode, setLinkedEpisodeCode] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Thumbnail URLs from IndexedDB
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});

  // Preview modal state
  const [previewItem, setPreviewItem] = useState<ArchiveAssetItem | null>(null);

  const folders = useMemo(() => {
    const set = new Set<string>([
      'Clips TikTok',
      'Visuales',
      'Personajes',
      'Sonido',
      'Prompts',
    ]);
    items.forEach((i) => set.add(i.folder));
    return Array.from(set).sort();
  }, [items]);

  const clipCount = useMemo(
    () =>
      items.filter(
        (i) =>
          i.mimeType.startsWith('video/') ||
          i.category === 'Clip TikTok' ||
          i.category === 'Video'
      ).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const isVideoItem =
        item.mimeType.startsWith('video/') ||
        item.category === 'Clip TikTok' ||
        item.category === 'Video';
      if (onlyClips && !isVideoItem) return false;
      if (selectedFolder !== 'Todas' && item.folder !== selectedFolder)
        return false;
      if (selectedCategory !== 'Todas' && item.category !== selectedCategory)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.title.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q)) ||
          (item.linkedEpisodeCode || '').toLowerCase().includes(q) ||
          (item.clipRole || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [items, onlyClips, selectedFolder, selectedCategory, searchQuery]);

  // Load lightweight JPEG thumbnails / image previews from IndexedDB
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const loadThumbnails = async () => {
      const map: Record<string, string> = {};
      for (const item of items.slice(0, 40)) {
        if (!item.hasLocalBlob) continue;
        try {
          const isVideo =
            item.mimeType.startsWith('video/') ||
            item.category === 'Clip TikTok' ||
            item.category === 'Video';
          const blob = isVideo
            ? await archiveBlobService.getThumbnail(`${uid}_${item.id}`)
            : item.mimeType.startsWith('image/')
              ? await archiveBlobService.getBlob(`${uid}_${item.id}`)
              : null;
          if (blob && !cancelled) {
            const url = URL.createObjectURL(blob);
            createdUrls.push(url);
            map[item.id] = url;
          }
        } catch {
          // Ignorar errores puntuales de lectura local
        }
      }
      if (!cancelled) {
        setThumbUrls(map);
      }
    };

    loadThumbnails();

    return () => {
      cancelled = true;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [items, uid]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file && !title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    if (file) {
      if (file.type.startsWith('video/')) {
        setCategory('Clip TikTok');
        setFolder('Clips TikTok');
      } else if (file.type.startsWith('image/')) {
        setCategory('Imagen');
        if (folder === 'Clips TikTok') setFolder('Visuales');
      } else if (file.type.startsWith('audio/')) {
        setCategory('Audio');
        if (folder === 'Clips TikTok') setFolder('Sonido');
      } else {
        setCategory('Documento');
      }
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setUploading(true);
    try {
      const assetId = `asset_${Date.now()}`;
      let durationSeconds: number | undefined;
      let aspectRatio: ClipAspectRatio | undefined;

      const isVideoUpload = Boolean(selectedFile?.type.startsWith('video/'));

      if (selectedFile) {
        await archiveBlobService.saveBlob(`${uid}_${assetId}`, selectedFile);
        if (isVideoUpload) {
          const meta =
            await archiveBlobService.extractVideoMetadataAndThumbnail(selectedFile);
          if (meta.durationSeconds > 0) durationSeconds = meta.durationSeconds;
          aspectRatio = meta.aspectRatio;
          if (meta.thumbnailBlob) {
            await archiveBlobService.saveThumbnail(
              `${uid}_${assetId}`,
              meta.thumbnailBlob
            );
          }
        }
      }

      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

      const isClipCategory =
        isVideoUpload || category === 'Clip TikTok' || category === 'Video';

      const newAsset: ArchiveAssetItem = {
        id: assetId,
        title: title.trim(),
        folder: folder.trim() || 'General',
        category,
        tags: parsedTags,
        mimeType: selectedFile?.type || 'text/plain',
        sizeBytes: selectedFile?.size || promptText.length,
        notes: notes.trim(),
        ...(promptText.trim() ? { promptText: promptText.trim() } : {}),
        ...(externalUrl.trim() ? { externalUrl: externalUrl.trim() } : {}),
        ...(linkedEpisodeCode.trim()
          ? { linkedEpisodeCode: linkedEpisodeCode.trim().toUpperCase() }
          : {}),
        ...(typeof durationSeconds === 'number' ? { durationSeconds } : {}),
        ...(isClipCategory ? { clipRole, aspectRatio: aspectRatio || '9:16' } : {}),
        hasLocalBlob: Boolean(selectedFile),
        createdAt: new Date().toISOString(),
      };

      await onCreateAsset(newAsset);
      setTitle('');
      setTagsInput('');
      setNotes('');
      setPromptText('');
      setExternalUrl('');
      setLinkedEpisodeCode('');
      setSelectedFile(null);
      setShowAddPanel(false);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (item: ArchiveAssetItem) => {
    if (item.hasLocalBlob) {
      const blob = await archiveBlobService.getBlob(`${uid}_${item.id}`);
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = item.title;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
    }
    if (item.promptText || item.notes) {
      const blob = new Blob([item.promptText || item.notes], {
        type: 'text/plain;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${item.title}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleDelete = async (item: ArchiveAssetItem) => {
    if (item.hasLocalBlob) {
      await archiveBlobService.deleteBlob(`${uid}_${item.id}`).catch(() => {});
    }
    await onDeleteAsset(item.id);
    if (previewItem?.id === item.id) setPreviewItem(null);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera */}
      <section className="border border-[#F2F0E9]/10 bg-[#111111] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] text-[#F5C400] tracking-[0.12em]">
              BÓVEDA DE CLIPS TIKTOK Y ACTIVOS CREATIVOS
            </span>
            <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
              Archivo &amp; Clips
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Guarda clips de video 9:16 con marcas de corte In/Out y simulador de Zona Segura TikTok, además de imágenes, audios, personajes y prompts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddPanel((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap self-start md:self-auto"
          >
            <Plus className="w-4 h-4" strokeWidth={2.2} />
            <span>{showAddPanel ? 'Cerrar subida' : 'Subir clip o recurso'}</span>
          </button>
        </div>

        {/* Formulario de subida / creación */}
        {showAddPanel && (
          <form
            onSubmit={handleCreate}
            className="mt-5 pt-5 border-t border-[#F2F0E9]/10 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nombre del clip o recurso..."
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
              <input
                type="text"
                maxLength={60}
                list="archive-folders"
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                placeholder="Carpeta (ej. Clips TikTok)"
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
              <datalist id="archive-folders">
                {folders.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ArchiveCategory)}
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center gap-2 bg-[#0A0A0A] border border-dashed border-[#F5C400]/45 px-3 py-2 text-xs text-[#F2F0E9] cursor-pointer hover:border-[#F5C400]">
                <Upload className="w-4 h-4 text-[#F5C400] shrink-0" />
                <span className="truncate">
                  {selectedFile
                    ? selectedFile.name
                    : 'Subir video (MP4/MOV/WebM), imagen o audio'}
                </span>
                <input
                  type="file"
                  accept="video/*,image/*,audio/*,.txt,.md,.json,.pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Etiquetas (separadas por coma)"
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />

              <input
                type="text"
                maxLength={20}
                value={linkedEpisodeCode}
                onChange={(e) => setLinkedEpisodeCode(e.target.value)}
                placeholder="Episodio vinculado (ej. EP-01)"
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            {(selectedFile?.type.startsWith('video/') ||
              category === 'Clip TikTok' ||
              category === 'Video') && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-mono text-[10px] text-[#777777]">
                  ROL DEL CLIP:
                </span>
                {CLIP_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setClipRole(role)}
                    className={`px-2.5 py-1 text-[11px] font-mono border transition-colors ${
                      clipRole === role
                        ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                        : 'border-[#F2F0E9]/15 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas de corte, ritmo o contexto del clip/recurso..."
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 p-2.5 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
              <textarea
                rows={2}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Texto de prompt o referencia escrita (opcional)..."
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 p-2.5 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="URL externa opcional (ej. referencia web)"
                className="flex-1 min-w-[240px] bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
              <button
                type="submit"
                disabled={uploading}
                className="px-5 py-2.5 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] disabled:opacity-50"
              >
                {uploading ? 'Procesando archivo...' : 'Guardar en bóveda'}
              </button>
            </div>
          </form>
        )}

        {/* Búsqueda, toggle Clips TikTok y filtros */}
        <div className="mt-5 pt-4 border-t border-[#F2F0E9]/10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyClips(false)}
              className={`px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                !onlyClips
                  ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                  : 'border-[#F2F0E9]/10 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
              }`}
            >
              Todos ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyClips(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                onlyClips
                  ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                  : 'border-[#F2F0E9]/10 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Solo Clips de Video ({clipCount})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar clip, rol, etiqueta o episodio (ej. EP-01)..."
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 pl-10 pr-3 py-2 min-h-[40px] text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filtrar por carpeta"
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 min-h-[40px] text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              >
                <option value="Todas">Carpeta: Todas</option>
                {folders.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filtrar por categoría"
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value as 'Todas' | ArchiveCategory)
                }
                className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 min-h-[40px] text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              >
                <option value="Todas">Tipo: Todos</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Grid de recursos y clips */}
      {filteredItems.length === 0 ? (
        <EmptyState
          nodoVariant="empty"
          title={onlyClips ? 'Sin clips de video guardados' : 'Archivo sin recursos'}
          description="Sube tus clips de TikTok (MP4/MOV/WebM), imágenes, SFX o prompts para organizarlos por episodio y carpeta."
          actionLabel="Subir primer clip o recurso"
          onAction={() => setShowAddPanel(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isVideoItem =
              item.mimeType.startsWith('video/') ||
              item.category === 'Clip TikTok' ||
              item.category === 'Video';
            const thumbUrl = thumbUrls[item.id];
            const durText = formatDuration(item.durationSeconds);

            return (
              <article
                key={item.id}
                className="border border-[#F2F0E9]/10 bg-[#111111] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Miniatura visual para video o imagen */}
                  {thumbUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="group relative w-full h-44 bg-[#070707] border border-[#F2F0E9]/10 overflow-hidden flex items-center justify-center"
                    >
                      <img
                        src={thumbUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                      />
                      {isVideoItem && (
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                          <span className="w-10 h-10 bg-[#F5C400] text-[#0A0A0A] flex items-center justify-center">
                            <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
                          </span>
                        </div>
                      )}
                      {durText && (
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-[#0A0A0A]/90 border border-[#F2F0E9]/15 font-mono text-[10px] text-[#F2F0E9] tabular-nums">
                          {durText}
                          {item.aspectRatio ? ` · ${item.aspectRatio}` : ''}
                        </span>
                      )}
                    </button>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#777777]">
                      <span className="inline-flex items-center gap-1.5 text-[#F5C400]">
                        <Folder className="w-3 h-3" />
                        {item.folder}
                      </span>
                      <span>
                        {item.clipRole ? `${item.category} · ${item.clipRole}` : item.category}
                      </span>
                    </div>

                    <h3 className="mt-2 font-sans text-sm font-semibold text-[#F2F0E9] truncate">
                      {item.title}
                    </h3>

                    {item.notes && (
                      <p className="mt-1.5 text-xs text-[#777777] line-clamp-2 leading-relaxed">
                        {item.notes}
                      </p>
                    )}

                    <p className="mt-2 font-mono text-[10px] text-[#777777] tabular-nums">
                      {formatBytes(item.sizeBytes)}
                      {item.linkedEpisodeCode ? ` · ${item.linkedEpisodeCode}` : ''}
                      {typeof item.trimStartSec === 'number' &&
                      typeof item.trimEndSec === 'number' &&
                      item.trimEndSec > item.trimStartSec
                        ? ` · Corte ${item.trimStartSec.toFixed(1)}s–${item.trimEndSec.toFixed(1)}s`
                        : ''}
                      {item.tags.length > 0 ? ` · ${item.tags.join(' / ')}` : ''}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F2F0E9]/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F2F0E9] hover:text-[#F5C400]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {isVideoItem && item.hasLocalBlob
                        ? 'Monitor 9:16 y cortes'
                        : isVideoItem
                          ? 'Ver ficha / Fuente'
                          : 'Previsualizar'}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    {(item.hasLocalBlob || item.promptText || item.notes) && (
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        aria-label={`Descargar ${item.title}`}
                        className="p-1.5 text-[#777777] hover:text-[#F2F0E9]"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label={`Eliminar ${item.title}`}
                      className="p-1.5 text-[#777777] hover:text-[#F5C400]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Monitor TikTok 9:16 + Cortes In/Out + Previsualización */}
      {previewItem && (
        <TikTokClipModal
          uid={uid}
          item={previewItem}
          onClose={() => setPreviewItem(null)}
          onUpdateAsset={async (updated) => {
            await onUpdateAsset(updated);
            setPreviewItem(updated);
          }}
          onCaptureFrameAsset={onCreateAsset}
        />
      )}
    </div>
  );
}
