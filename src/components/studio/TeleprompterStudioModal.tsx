import {
  FlipHorizontal2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { archiveBlobService } from '../../services/archiveBlob.service';
import { ArchiveAssetItem, LabEpisodePreview } from '../../types/system';

interface TeleprompterStudioModalProps {
  uid: string;
  episode: LabEpisodePreview;
  onClose: () => void;
  onSaveRecordedClip: (asset: ArchiveAssetItem) => Promise<void>;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TeleprompterStudioModal({
  uid,
  episode,
  onClose,
  onSaveRecordedClip,
}: TeleprompterStudioModalProps) {
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [wpm, setWpm] = useState<number>(episode.targetWpm ?? 150);
  const [fontSize, setFontSize] = useState<'md' | 'lg' | 'xl'>('lg');
  const [mirrored, setMirrored] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Cámara integrada opcional (9:16)
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [savingClip, setSavingClip] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const lines = useMemo(() => {
    const blocks: string[] = [];
    if (episode.hookText?.trim()) {
      blocks.push(`[HOOK 0–3s]`, episode.hookText.trim());
    }
    if (episode.script?.trim()) {
      blocks.push(...episode.script.split('\n'));
    }
    if (episode.ctaText?.trim()) {
      blocks.push(`[REMATE / CTA]`, episode.ctaText.trim());
    }
    if (blocks.length === 0) {
      blocks.push(
        'Aún no has redactado un guion para este episodio.',
        'Cierra el estudio y escribe tu Hook y narración para leerlos aquí.'
      );
    }
    return blocks;
  }, [episode.hookText, episode.script, episode.ctaText]);

  const wordCount = useMemo(() => {
    return lines
      .join(' ')
      .replace(/\[[^\]]+\]/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }, [lines]);

  const estimatedTotalSec = Math.max(
    8,
    Math.round((wordCount / Math.max(80, wpm)) * 60)
  );

  const stopCamera = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async (mode: 'user' | 'environment') => {
    setCameraError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        'Este navegador no permite captura de cámara directa. Puedes usar el Teleprompter sin cámara.'
      );
      return;
    }
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
        audio: true,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
          cameraVideoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        'No se concedió permiso de cámara/micrófono o no hay cámara disponible.'
      );
      setCameraActive(false);
    }
  };

  // Scroll rAF calibrated to estimated spoken duration
  useEffect(() => {
    if (!scrolling) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      const box = scrollBoxRef.current;
      if (box) {
        const scrollable = Math.max(1, box.scrollHeight - box.clientHeight);
        const pxPerSec = Math.max(18, scrollable / estimatedTotalSec);
        box.scrollTop += pxPerSec * dt;
        if (box.scrollTop >= scrollable - 2) {
          setScrolling(false);
          return;
        }
      }
      setElapsedSec((prev) => prev + dt);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [scrolling, estimatedTotalSec]);

  const beginRecordingNow = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === 'undefined') {
      setCameraError('Tu navegador no soporta grabación de video directa.');
      return;
    }
    chunksRef.current = [];
    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    const supportedMime =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    const recorder = supportedMime
      ? new MediaRecorder(stream, { mimeType: supportedMime })
      : new MediaRecorder(stream);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
    };

    recorder.onstop = async () => {
      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || 'video/webm',
      });
      if (blob.size < 1024) return;
      setSavingClip(true);
      try {
        const assetId = `asset_${Date.now()}`;
        await archiveBlobService.saveBlob(`${uid}_${assetId}`, blob);
        const meta =
          await archiveBlobService.extractVideoMetadataAndThumbnail(blob);
        if (meta.thumbnailBlob) {
          await archiveBlobService.saveThumbnail(
            `${uid}_${assetId}`,
            meta.thumbnailBlob
          );
        }
        const clipAsset: ArchiveAssetItem = {
          id: assetId,
          title: `${episode.code} · Toma teleprompter`,
          folder: 'Clips TikTok',
          category: 'Clip TikTok',
          tags: ['toma', 'teleprompter', episode.code.toLowerCase()],
          mimeType: blob.type || 'video/webm',
          sizeBytes: blob.size,
          notes: `Grabada en estudio a ${wpm} WPM para ${episode.code}.`,
          linkedEpisodeCode: episode.code,
          durationSeconds: meta.durationSeconds || Math.round(elapsedSec),
          clipRole: 'A-Roll',
          aspectRatio: meta.aspectRatio,
          hasLocalBlob: true,
          createdAt: new Date().toISOString(),
        };
        await onSaveRecordedClip(clipAsset);
        setSaveNotice(`Toma guardada en la bóveda de clips (${episode.code}).`);
      } finally {
        setSavingClip(false);
      }
    };

    recorderRef.current = recorder;
    recorder.start(400);
    setIsRecording(true);
    setSaveNotice(null);
    if (scrollBoxRef.current) scrollBoxRef.current.scrollTop = 0;
    setElapsedSec(0);
    setScrolling(true);
  }, [elapsedSec, episode.code, onSaveRecordedClip, uid, wpm]);

  const triggerWithCountdown = (andRecord: boolean) => {
    setSaveNotice(null);
    setCountdown(3);
    let current = 3;
    const timer = window.setInterval(() => {
      current -= 1;
      if (current <= 0) {
        window.clearInterval(timer);
        setCountdown(null);
        if (andRecord) {
          beginRecordingNow();
        } else {
          setScrolling(true);
        }
      } else {
        setCountdown(current);
      }
    }, 850);
  };

  const handleStopRecording = () => {
    setScrolling(false);
    setIsRecording(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleReset = () => {
    setScrolling(false);
    setElapsedSec(0);
    if (scrollBoxRef.current) {
      scrollBoxRef.current.scrollTop = 0;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopCamera();
        onClose();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setScrolling((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, stopCamera]);

  const textSizeClass =
    fontSize === 'xl'
      ? 'text-2xl sm:text-4xl leading-snug'
      : fontSize === 'lg'
        ? 'text-xl sm:text-3xl leading-snug'
        : 'text-base sm:text-xl leading-relaxed';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050505] text-[#F2F0E9] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Teleprompter y grabadora de tomas"
    >
      {/* Barra superior de control */}
      <header className="px-4 sm:px-6 py-3 border-b border-[#F2F0E9]/15 bg-[#0A0A0A] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-xs text-[#F5C400] shrink-0">
            {episode.code}
          </span>
          <span className="font-sans text-sm font-semibold truncate">
            Teleprompter &amp; Toma 9:16
          </span>
          <span className="hidden sm:inline font-mono text-xs text-[#777777] tabular-nums">
            · {wordCount} palabras · Est. {formatClock(estimatedTotalSec)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 border border-[#F2F0E9]/15 bg-[#111111] px-2.5 py-1 text-xs font-mono">
            <span className="text-[#777777]">WPM</span>
            <input
              type="range"
              aria-label="Velocidad en palabras por minuto"
              min={100}
              max={210}
              step={5}
              value={wpm}
              onChange={(e) => setWpm(Number(e.target.value))}
              className="w-20 accent-[#F5C400]"
            />
            <span className="text-[#F5C400] tabular-nums w-8">{wpm}</span>
          </div>

          <div className="flex border border-[#F2F0E9]/15 bg-[#111111]">
            {(['md', 'lg', 'xl'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                className={`px-2.5 py-1 text-[11px] font-mono ${
                  fontSize === sz
                    ? 'bg-[#F5C400] text-[#0A0A0A] font-bold'
                    : 'text-[#777777] hover:text-[#F2F0E9]'
                }`}
              >
                {sz.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMirrored((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border ${
              mirrored
                ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                : 'border-[#F2F0E9]/15 bg-[#111111] text-[#777777] hover:text-[#F2F0E9]'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Espejo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (cameraActive) stopCamera();
              else startCamera(facingMode);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border ${
              cameraActive
                ? 'border-[#F5C400] bg-[#1A170A] text-[#F5C400]'
                : 'border-[#F2F0E9]/15 bg-[#111111] text-[#F2F0E9] hover:border-[#F5C400]'
            }`}
          >
            {cameraActive ? (
              <VideoOff className="w-3.5 h-3.5" />
            ) : (
              <Video className="w-3.5 h-3.5" />
            )}
            <span>{cameraActive ? 'Apagar cámara' : 'Activar cámara'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Cerrar estudio"
            className="p-2 text-[#777777] hover:text-[#F2F0E9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Avisos */}
      {(cameraError || saveNotice) && (
        <div
          className={`px-6 py-2 text-xs font-mono border-b border-[#F2F0E9]/10 ${
            cameraError ? 'bg-[#1A1608] text-[#F5C400]' : 'bg-[#111111] text-[#F5C400]'
          }`}
        >
          {cameraError || saveNotice}
        </div>
      )}

      {/* Área central: Teleprompter + Cámara opcional */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 relative">
        {/* Cuenta regresiva */}
        {countdown !== null && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80">
            <span className="font-mono text-7xl font-bold text-[#F5C400] tabular-nums">
              {countdown}
            </span>
          </div>
        )}

        {/* Vista de teleprompter */}
        <div
          className={`${
            cameraActive ? 'lg:col-span-7' : 'lg:col-span-12'
          } relative flex flex-col min-h-0`}
        >
          {/* Guía horizontal de lectura cerca del borde superior (cerca de la lente de cámara) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[22%] left-4 right-4 h-16 border-y border-[#F5C400]/45 bg-[#F5C400]/[0.03] z-10"
          />

          <div
            ref={scrollBoxRef}
            className={`flex-1 overflow-y-auto px-6 sm:px-14 py-24 space-y-6 ${
              mirrored ? '-scale-x-100' : ''
            }`}
          >
            <div className="max-w-3xl mx-auto space-y-5 pb-[55vh]">
              {lines.map((line, index) => {
                const trimmed = line.trim();
                if (!trimmed) return <div key={index} className="h-4" />;
                const isCue = /^\[.*\]$/.test(trimmed);
                return (
                  <p
                    key={index}
                    className={
                      isCue
                        ? 'font-mono text-sm sm:text-base text-[#F5C400] tracking-wider pt-2'
                        : `font-sans font-semibold text-[#F2F0E9] ${textSizeClass}`
                    }
                  >
                    {trimmed}
                  </p>
                );
              })}
            </div>
          </div>
        </div>

        {/* Vista previa de cámara 9:16 con Zona Segura */}
        {cameraActive && (
          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#F2F0E9]/15 bg-[#080808] p-4 flex flex-col items-center justify-center gap-3">
            <div className="relative w-full max-w-[280px] aspect-[9/16] bg-black border border-[#F2F0E9]/20 overflow-hidden">
              <video
                ref={cameraVideoRef}
                muted
                playsInline
                className={`w-full h-full object-cover ${
                  facingMode === 'user' ? '-scale-x-100' : ''
                }`}
              />
              {/* Guía sutil 9:16 de Zona Segura */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-between"
              >
                <div className="h-[11%] border-b border-dashed border-[#F5C400]/50" />
                <div className="h-[22%] border-t border-dashed border-[#F5C400]/50" />
              </div>
              {isRecording && (
                <div className="absolute top-3 left-3 px-2 py-0.5 bg-red-600 text-white font-mono text-[10px] font-bold">
                  REC · {formatClock(elapsedSec)}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const next = facingMode === 'user' ? 'environment' : 'user';
                setFacingMode(next);
                startCamera(next);
              }}
              className="px-3 py-1.5 border border-[#F2F0E9]/15 bg-[#111111] text-[11px] font-mono text-[#777777] hover:text-[#F2F0E9]"
            >
              Cambiar a cámara {facingMode === 'user' ? 'trasera' : 'frontal'}
            </button>
          </div>
        )}
      </div>

      {/* Controles inferiores */}
      <footer className="px-4 sm:px-6 py-3.5 border-t border-[#F2F0E9]/15 bg-[#0A0A0A] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="text-[#F5C400]">{formatClock(elapsedSec)}</span>
          <span className="text-[#777777]">/ {formatClock(estimatedTotalSec)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F2F0E9]/15 bg-[#111111] text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (scrolling) setScrolling(false);
              else triggerWithCountdown(false);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#F2F0E9] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F5C400] transition-colors"
          >
            {scrolling ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{scrolling ? 'Pausar lectura' : 'Leer con cuenta 3-2-1'}</span>
          </button>

          {cameraActive && !isRecording && (
            <button
              type="button"
              disabled={savingClip}
              onClick={() => triggerWithCountdown(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] disabled:opacity-50"
            >
              <Video className="w-3.5 h-3.5" />
              <span>{savingClip ? 'Guardando clip...' : 'Grabar toma 9:16'}</span>
            </button>
          )}

          {isRecording && (
            <button
              type="button"
              onClick={handleStopRecording}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-xs font-semibold hover:bg-red-500"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Detener y guardar clip</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
