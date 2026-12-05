import {
  Copy,
  Download,
  Eye,
  Folder,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { archiveBlobService } from '../../services/archiveBlob.service';
import { ArchiveAssetItem, ArchiveCategory } from '../../types/system';

interface ArchivoViewProps {
  uid: string;
  items: ArchiveAssetItem[];
  onCreateAsset: (asset: ArchiveAssetItem) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
}

const CATEGORIES: ArchiveCategory[] = [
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

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ArchivoView({
  uid,
  items,
  onCreateAsset,
  onDeleteAsset,
}: ArchivoViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('Todas');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ArchiveCategory>(
    'Todas'
  );

  // Add resource modal/panel state
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [title, setTitle] = useState('');
  const [folder, setFolder] = useState('Visuales');
  const [category, setCategory] = useState<ArchiveCategory>('Imagen');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [promptText, setPromptText] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [linkedEpisodeCode, setLinkedEpisodeCode] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Preview state
  const [previewItem, setPreviewItem] = useState<ArchiveAssetItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);

  const folders = useMemo(() => {
    const set = new Set<string>(['Visuales', 'Personajes', 'Sonido', 'Prompts']);
    items.forEach((i) => set.add(i.folder));
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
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
          (item.linkedEpisodeCode || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [items, selectedFolder, selectedCategory, searchQuery]);

  useEffect(() => {
    let activeUrl: string | null = null;
    if (!previewItem) {
      setPreviewUrl(null);
      setPreviewText(null);
      return;
    }

    if (previewItem.hasLocalBlob) {
      archiveBlobService
        .getBlob(`${uid}_${previewItem.id}`)
        .then(async (blob) => {
          if (!blob) return;
          if (
            previewItem.mimeType.startsWith('text/') ||
            previewItem.mimeType === 'application/json'
          ) {
            setPreviewText(await blob.text());
          } else {
            activeUrl = URL.createObjectURL(blob);
            setPreviewUrl(activeUrl);
          }
        })
        .catch(() => {});
    }

    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [previewItem, uid]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file && !title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    if (file) {
      if (file.type.startsWith('image/')) setCategory('Imagen');
      else if (file.type.startsWith('audio/')) setCategory('Audio');
      else setCategory('Documento');
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setUploading(true);
    try {
      const assetId = `asset_${Date.now()}`;
      if (selectedFile) {
        await archiveBlobService.saveBlob(`${uid}_${assetId}`, selectedFile);
      }

      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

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
              BIBLIOTECA DE PRODUCCIÓN Y ACTIVOS
            </span>
            <h2 className="mt-1.5 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9]">
              Archivo creativo
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Organiza imágenes, audios, personajes, logotipos, prompts y documentos por carpetas.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddPanel((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors whitespace-nowrap self-start md:self-auto"
          >
            <Plus className="w-4 h-4" strokeWidth={2.2} />
            <span>{showAddPanel ? 'Cerrar subida' : 'Añadir recurso'}</span>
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
                placeholder="Nombre del recurso..."
                className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3 py-2 text-xs text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
              <input
                type="text"
                maxLength={60}
                list="archive-folders"
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                placeholder="Carpeta (ej. Personajes)"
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
              <label className="flex items-center gap-2 bg-[#0A0A0A] border border-dashed border-[#F2F0E9]/25 px-3 py-2 text-xs text-[#777777] cursor-pointer hover:border-[#F5C400]">
                <Upload className="w-4 h-4 text-[#F5C400] shrink-0" />
                <span className="truncate">
                  {selectedFile ? selectedFile.name : 'Subir archivo (imagen, audio, texto)'}
                </span>
                <input
                  type="file"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas técnicas o contexto del recurso..."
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
                {uploading ? 'Guardando...' : 'Guardar en Archivo'}
              </button>
            </div>
          </form>
        )}

        {/* Búsqueda y filtros */}
        <div className="mt-5 pt-4 border-t border-[#F2F0E9]/10 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar recurso, etiqueta o código de episodio..."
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
      </section>

      {/* Grid de recursos */}
      {filteredItems.length === 0 ? (
        <EmptyState
          nodoVariant="empty"
          title="Archivo sin recursos"
          description="Sube archivos locales, prompts o referencias para organizar los activos de REGISTRO CERO."
          actionLabel="Añadir primer recurso"
          onAction={() => setShowAddPanel(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="border border-[#F2F0E9]/10 bg-[#111111] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#777777]">
                  <span className="inline-flex items-center gap-1.5 text-[#F5C400]">
                    <Folder className="w-3 h-3" />
                    {item.folder}
                  </span>
                  <span>{item.category}</span>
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
                  {item.tags.length > 0 ? ` · ${item.tags.join(' / ')}` : ''}
                </p>
              </div>

              <div className="pt-3 border-t border-[#F2F0E9]/10 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F2F0E9] hover:text-[#F5C400]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Previsualizar</span>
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
          ))}
        </div>
      )}

      {/* Modal de previsualización */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl border border-[#F2F0E9]/15 bg-[#111111] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#F2F0E9]/10">
              <div>
                <p className="font-mono text-[11px] text-[#F5C400]">
                  {previewItem.folder} · {previewItem.category}
                </p>
                <h3 className="mt-1 font-sans text-base font-semibold text-[#F2F0E9]">
                  {previewItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Cerrar previsualización"
                className="p-2 text-[#777777] hover:text-[#F2F0E9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewUrl && previewItem.mimeType.startsWith('image/') && (
              <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-2 flex justify-center">
                <img
                  src={previewUrl}
                  alt={previewItem.title}
                  referrerPolicy="no-referrer"
                  className="max-h-96 object-contain"
                />
              </div>
            )}

            {previewUrl && previewItem.mimeType.startsWith('audio/') && (
              <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4">
                <audio controls src={previewUrl} className="w-full" />
              </div>
            )}

            {previewText && (
              <pre className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 font-mono text-xs text-[#F2F0E9] whitespace-pre-wrap max-h-72 overflow-y-auto">
                {previewText}
              </pre>
            )}

            {previewItem.promptText && (
              <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#F5C400]">
                    PROMPT GUARDADO
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText(previewItem.promptText || '')
                    }
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#777777] hover:text-[#F2F0E9]"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </button>
                </div>
                <p className="font-mono text-xs text-[#F2F0E9] whitespace-pre-wrap">
                  {previewItem.promptText}
                </p>
              </div>
            )}

            {previewItem.notes && (
              <p className="text-xs text-[#777777] leading-relaxed">
                {previewItem.notes}
              </p>
            )}

            <div className="pt-3 border-t border-[#F2F0E9]/10 flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#777777]">
                {formatBytes(previewItem.sizeBytes)}
              </span>
              <button
                type="button"
                onClick={() => handleDownload(previewItem)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
