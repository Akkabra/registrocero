import {
  Bookmark,
  Camera,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Grid3X3,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Repeat,
  Save,
  Scissors,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { archiveBlobService } from '../../services/archiveBlob.service';
import {
  ArchiveAssetItem,
  ClipRole,
} from '../../types/system';

interface TikTokClipModalProps {
  uid: string;
  item: ArchiveAssetItem;
  onClose: () => void;
  onUpdateAsset?: (asset: ArchiveAssetItem) => Promise<void>;
  onCaptureFrameAsset?: (asset: ArchiveAssetItem) => Promise<void>;
}

const CLIP_ROLES: ClipRole[] = [
  'Hook 0-3s',
  'A-Roll',
  'B-Roll',
  'Transición',
  'Remate',
  'Otro',
];

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00.0';
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

function getSafeHttpUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function TikTokClipModal({
  uid,
  item,
  onClose,
  onUpdateAsset,
  onCaptureFrameAsset,
}: TikTokClipModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);

  const [showSafeZone, setShowSafeZone] = useState(
    item.mimeType.startsWith('video/') ||
      item.category === 'Clip TikTok' ||
      item.category === 'Video'
  );
  const [showThirdsGrid, setShowThirdsGrid] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [loopTrim, setLoopTrim] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(item.durationSeconds ?? 0);

  const [trimStart, setTrimStart] = useState<number>(item.trimStartSec ?? 0);
  const [trimEnd, setTrimEnd] = useState<number>(
    item.trimEndSec ?? item.durationSeconds ?? 0
  );
  const [clipRole, setClipRole] = useState<ClipRole>(item.clipRole ?? 'A-Roll');
  const [episodeCode, setEpisodeCode] = useState(item.linkedEpisodeCode ?? '');
  const [notes, setNotes] = useState(item.notes ?? '');
  const [savingMeta, setSavingMeta] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const isVideo =
    item.mimeType.startsWith('video/') ||
    item.category === 'Clip TikTok' ||
    item.category === 'Video';
  const isImage = item.mimeType.startsWith('image/');
  const isAudio = item.mimeType.startsWith('audio/');
  const safeExternalUrl = getSafeHttpUrl(item.externalUrl);
  const isCapturedReference =
    !item.hasLocalBlob && Boolean(safeExternalUrl || item.promptText);

  useEffect(() => {
    let activeUrl: string | null = null;
    if (item.hasLocalBlob) {
      archiveBlobService
        .getBlob(`${uid}_${item.id}`)
        .then(async (blob) => {
          if (!blob) return;
          if (
            item.mimeType.startsWith('text/') ||
            item.mimeType === 'application/json'
          ) {
            setPreviewText(await blob.text());
          } else {
            activeUrl = URL.createObjectURL(blob);
            setBlobUrl(activeUrl);
          }
        })
        .catch(() => {});
    }

    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [item, uid]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleVideoTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const t = video.currentTime;
    setCurrentTime(t);
    if (loopTrim && trimEnd > trimStart && t >= trimEnd) {
      video.currentTime = trimStart;
      if (!video.paused) {
        video.play().catch(() => {});
      }
    }
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      if (loopTrim && trimEnd > trimStart && video.currentTime < trimStart) {
        video.currentTime = trimStart;
      }
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const handleMarkIn = () => {
    const video = videoRef.current;
    const t = Number((video?.currentTime ?? currentTime).toFixed(2));
    setTrimStart(t);
    if (trimEnd > 0 && trimEnd <= t) {
      setTrimEnd(duration > t ? duration : Number((t + 1).toFixed(2)));
    }
  };

  const handleMarkOut = () => {
    const video = videoRef.current;
    const t = Number((video?.currentTime ?? currentTime).toFixed(2));
    setTrimEnd(t);
    if (t < trimStart) {
      setTrimStart(0);
    }
  };

  const handleSaveMetadata = async () => {
    if (!onUpdateAsset) return;
    setSavingMeta(true);
    try {
      await onUpdateAsset({
        ...item,
        clipRole,
        linkedEpisodeCode: episodeCode.trim().toUpperCase(),
        notes: notes.trim(),
        durationSeconds: duration || item.durationSeconds,
        trimStartSec: trimStart,
        trimEndSec: trimEnd,
      });
      setStatusNote('Metadatos y puntos de corte guardados.');
      window.setTimeout(() => setStatusNote(null), 2600);
    } finally {
      setSavingMeta(false);
    }
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !onCaptureFrameAsset) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const assetId = `asset_${Date.now()}`;
        await archiveBlobService.saveBlob(`${uid}_${assetId}`, blob);
        const frameAsset: ArchiveAssetItem = {
          id: assetId,
          title: `${item.title} · Fotograma ${formatSeconds(video.currentTime)}`,
          folder: item.folder || 'Visuales',
          category: 'Imagen',
          tags: [...item.tags.slice(0, 4), 'fotograma'].filter(Boolean),
          mimeType: 'image/png',
          sizeBytes: blob.size,
          notes: `Fotograma capturado desde "${item.title}" en ${formatSeconds(video.currentTime)}.`,
          ...(episodeCode.trim()
            ? { linkedEpisodeCode: episodeCode.trim().toUpperCase() }
            : {}),
          hasLocalBlob: true,
          createdAt: new Date().toISOString(),
        };
        await onCaptureFrameAsset(frameAsset);
        setStatusNote('Fotograma guardado en tu Archivo.');
        window.setTimeout(() => setStatusNote(null), 2600);
      },
      'image/png'
    );
  };

  const handleDownload = async () => {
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

  const usableDuration =
    trimEnd > trimStart ? Math.max(0, trimEnd - trimStart) : duration;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Monitor de ${item.title}`}
    >
      <div className="w-full max-w-5xl border border-[#F2F0E9]/15 bg-[#111111] max-h-[94vh] overflow-y-auto">
        {/* Cabecera */}
        <div className="px-5 py-4 border-b border-[#F2F0E9]/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-[#F5C400]">
              {item.folder} · {item.category}
              {item.linkedEpisodeCode ? ` · ${item.linkedEpisodeCode}` : ''}
              {item.tags.length > 0
                ? ` · ${item.tags.map((t) => `#${t}`).join(' ')}`
                : ''}
            </p>
            <h3 className="mt-1 font-sans text-base font-semibold text-[#F2F0E9] truncate">
              {item.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar monitor"
            className="p-2 text-[#777777] hover:text-[#F2F0E9] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna izquierda: Monitor visual / Reproductor 9:16 + Zona Segura TikTok */}
          <div className="lg:col-span-7 space-y-3">
            {((isVideo && !isCapturedReference) || isImage) && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F2F0E9]/10">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSafeZone((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                      showSafeZone
                        ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                        : 'border-[#F2F0E9]/15 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Zona Segura TikTok 9:16</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowThirdsGrid((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border transition-colors ${
                      showThirdsGrid
                        ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                        : 'border-[#F2F0E9]/15 bg-[#0A0A0A] text-[#777777] hover:text-[#F2F0E9]'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                    <span>Regla de tercios</span>
                  </button>
                </div>

                {isVideo && onCaptureFrameAsset && blobUrl && (
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border border-[#F2F0E9]/15 bg-[#0A0A0A] text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Capturar fotograma</span>
                  </button>
                )}
              </div>
            )}

            {/* Marco del reproductor */}
            {isVideo && blobUrl && (
              <div className="flex justify-center bg-[#070707] border border-[#F2F0E9]/10 p-3">
                <div className="relative w-full max-w-[320px] aspect-[9/16] bg-black overflow-hidden border border-[#F2F0E9]/15">
                  <video
                    ref={videoRef}
                    src={blobUrl}
                    playsInline
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) {
                        const rounded = Number(d.toFixed(2));
                        setDuration(rounded);
                        if (!item.trimEndSec) setTrimEnd(rounded);
                      }
                    }}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={handleVideoTimeUpdate}
                    onClick={togglePlay}
                    className="w-full h-full object-contain cursor-pointer"
                  />

                  {/* Regla de tercios */}
                  {showThirdsGrid && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                    >
                      <div className="absolute left-1/3 top-0 bottom-0 w-px bg-[#F2F0E9]/25" />
                      <div className="absolute left-2/3 top-0 bottom-0 w-px bg-[#F2F0E9]/25" />
                      <div className="absolute top-1/3 left-0 right-0 h-px bg-[#F2F0E9]/25" />
                      <div className="absolute top-2/3 left-0 right-0 h-px bg-[#F2F0E9]/25" />
                    </div>
                  )}

                  {/* Simulador de Zona Segura TikTok */}
                  {showSafeZone && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex flex-col justify-between"
                    >
                      {/* Zona superior TikTok (Siguiendo / Para ti) */}
                      <div className="h-[11%] bg-red-500/15 border-b border-dashed border-[#F5C400]/70 flex items-center justify-center gap-4 text-[10px] font-mono text-[#F2F0E9]/70">
                        <span>Siguiendo</span>
                        <span className="text-[#F5C400] underline">Para ti</span>
                      </div>

                      {/* Área central + columna derecha de botones */}
                      <div className="flex-1 relative">
                        {/* Marco interior libre de riesgo */}
                        <div className="absolute inset-y-2 left-3 right-[19%] border border-dashed border-[#F5C400]/40" />

                        {/* Columna derecha TikTok */}
                        <div className="absolute right-1.5 bottom-3 w-[17%] py-2 bg-red-500/15 border border-dashed border-red-400/50 flex flex-col items-center gap-2.5 text-[#F2F0E9]/75">
                          <div className="w-6 h-6 rounded-full border border-[#F2F0E9]/60 bg-[#0A0A0A]/80" />
                          <Heart className="w-4 h-4" />
                          <MessageCircle className="w-4 h-4" />
                          <Bookmark className="w-4 h-4" />
                          <Share2 className="w-4 h-4" />
                        </div>
                      </div>

                      {/* Zona inferior TikTok (Usuario + caption + audio) */}
                      <div className="h-[22%] bg-red-500/15 border-t border-dashed border-[#F5C400]/70 px-3 py-2 flex flex-col justify-end gap-1">
                        <span className="font-mono text-[10px] text-[#F5C400]/90">
                          @registro.cero
                        </span>
                        <span className="text-[10px] text-[#F2F0E9]/70 truncate">
                          Zona tapada por descripción y audio de TikTok
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {isVideo && !blobUrl && !isCapturedReference && (
              <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-8 text-center">
                <p className="font-mono text-xs text-[#777777]">
                  El archivo binario del clip se guarda localmente en este dispositivo. Súbelo en este navegador para reproducirlo aquí.
                </p>
              </div>
            )}

            {/* Controles de reproducción y Marcador de Cortes IN / OUT */}
            {isVideo && blobUrl && (
              <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9]"
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>{isPlaying ? 'Pausar' : 'Reproducir'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const video = videoRef.current;
                        if (video && trimEnd > trimStart) {
                          video.currentTime = trimStart;
                          video.play().catch(() => {});
                        }
                        setLoopTrim((v) => !v);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border ${
                        loopTrim
                          ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                          : 'border-[#F2F0E9]/15 text-[#777777] hover:text-[#F2F0E9]'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>Bucle IN → OUT</span>
                    </button>
                  </div>

                  <span className="font-mono text-xs text-[#F2F0E9] tabular-nums">
                    {formatSeconds(currentTime)} / {formatSeconds(duration)}
                  </span>
                </div>

                {/* Scrubbing slider */}
                <input
                  type="range"
                  aria-label="Posición del clip"
                  min={0}
                  max={duration || 1}
                  step={0.05}
                  value={currentTime}
                  onChange={(e) => {
                    const nextT = Number(e.target.value);
                    setCurrentTime(nextT);
                    if (videoRef.current) videoRef.current.currentTime = nextT;
                  }}
                  className="w-full accent-[#F5C400]"
                />

                {/* Botones IN / OUT */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleMarkIn}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#F2F0E9]/15 bg-[#111111] text-[11px] font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400]"
                    >
                      <Scissors className="w-3 h-3" />
                      <span>IN: {formatSeconds(trimStart)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleMarkOut}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#F2F0E9]/15 bg-[#111111] text-[11px] font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400]"
                    >
                      <Scissors className="w-3 h-3" />
                      <span>OUT: {formatSeconds(trimEnd)}</span>
                    </button>
                  </div>

                  <span className="font-mono text-[11px] text-[#F5C400] tabular-nums">
                    Tramo útil: {usableDuration.toFixed(1)} s
                  </span>
                </div>
              </div>
            )}

            {isImage && blobUrl && (
              <div className="relative border border-[#F2F0E9]/10 bg-[#0A0A0A] p-2 flex justify-center">
                <div className="relative inline-block max-h-[60vh]">
                  <img
                    src={blobUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="max-h-[60vh] object-contain"
                  />
                  {showSafeZone && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 border border-[#F5C400]/50 flex flex-col justify-between"
                    >
                      <div className="h-[11%] bg-red-500/15 border-b border-dashed border-[#F5C400]/70" />
                      <div className="h-[22%] bg-red-500/15 border-t border-dashed border-[#F5C400]/70" />
                    </div>
                  )}
                </div>
              </div>
            )}

            {isAudio && blobUrl && (
              <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4">
                <audio controls src={blobUrl} className="w-full" />
              </div>
            )}

            {previewText && (
              <pre className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 font-mono text-xs text-[#F2F0E9] whitespace-pre-wrap max-h-80 overflow-y-auto">
                {previewText}
              </pre>
            )}

            {safeExternalUrl && (
              <div className="border border-[#F5C400]/25 bg-[#0A0A0A] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-[#F5C400]">
                    REFERENCIA URL CAPTURADA
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText(safeExternalUrl)
                    }
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#777777] hover:text-[#F2F0E9]"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copiar URL</span>
                  </button>
                </div>
                <p className="font-mono text-xs text-[#F2F0E9] break-all">
                  {safeExternalUrl}
                </p>
                <a
                  href={safeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir enlace</span>
                </a>
              </div>
            )}

            {item.promptText && (
              <div className="border border-[#F2F0E9]/10 bg-[#0A0A0A] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#F5C400]">
                    {item.category === 'Clip TikTok'
                      ? 'TEXTO / IDEA CAPTURADA'
                      : 'PROMPT GUARDADO'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText(item.promptText || '')
                    }
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#777777] hover:text-[#F2F0E9]"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </button>
                </div>
                <p className="font-mono text-xs text-[#F2F0E9] whitespace-pre-wrap leading-relaxed">
                  {item.promptText}
                </p>
              </div>
            )}
          </div>

          {/* Columna derecha: Ficha de producción del clip */}
          <div className="lg:col-span-5 space-y-4 border border-[#F2F0E9]/10 bg-[#0A0A0A] p-5">
            <p className="font-mono text-[11px] text-[#F5C400]">
              FICHA DE PRODUCCIÓN Y CORTE
            </p>

            {isVideo && (
              <div>
                <label className="block font-mono text-[10px] text-[#777777] mb-1.5">
                  FUNCIÓN EN LA SERIE TIKTOK
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CLIP_ROLES.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setClipRole(role)}
                      className={`px-2.5 py-1 text-[11px] font-mono border transition-colors ${
                        clipRole === role
                          ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                          : 'border-[#F2F0E9]/15 bg-[#111111] text-[#777777] hover:text-[#F2F0E9]'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="clip-ep-code"
                className="block font-mono text-[10px] text-[#777777] mb-1.5"
              >
                EPISODIO VINCULADO (EJ. EP-01)
              </label>
              <input
                id="clip-ep-code"
                type="text"
                maxLength={20}
                value={episodeCode}
                onChange={(e) => setEpisodeCode(e.target.value)}
                placeholder="EP-01"
                className="w-full bg-[#111111] border border-[#F2F0E9]/15 px-3 py-2 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            <div>
              <label
                htmlFor="clip-notes"
                className="block font-mono text-[10px] text-[#777777] mb-1.5"
              >
                NOTAS DE MONTAJE / SUBTÍTULOS
              </label>
              <textarea
                id="clip-notes"
                rows={4}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Qué toma sirve, texto en pantalla o transición sugerida..."
                className="w-full bg-[#111111] border border-[#F2F0E9]/15 p-3 text-xs text-[#F2F0E9] leading-relaxed focus:outline-none focus:border-[#F5C400]"
              />
            </div>

            {statusNote && (
              <p className="font-mono text-[11px] text-[#F5C400]">{statusNote}</p>
            )}

            <div className="pt-3 border-t border-[#F2F0E9]/10 flex flex-wrap items-center justify-between gap-2">
              {onUpdateAsset && (
                <button
                  type="button"
                  disabled={savingMeta}
                  onClick={handleSaveMetadata}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingMeta ? 'Guardando...' : 'Guardar ficha'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-2 border border-[#F2F0E9]/20 bg-[#111111] text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar archivo</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
