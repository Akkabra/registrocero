import {
  ArrowRight,
  Check,
  ClipboardPaste,
  Film,
  Sparkles,
} from 'lucide-react';
import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';
import { geminiCaptureService } from '../../services/geminiCapture.service';
import { ArchiveAssetItem, LabEpisodePreview } from '../../types/system';

interface InboxCaptureProps {
  episodes: LabEpisodePreview[];
  onCaptureClip: (asset: ArchiveAssetItem) => Promise<void>;
  onOpenLaboratorio: () => void;
}

export function InboxCapture({
  episodes,
  onCaptureClip,
  onOpenLaboratorio,
}: InboxCaptureProps) {
  const [rawInput, setRawInput] = useState('');
  const [episodeCode, setEpisodeCode] = useState<string>(
    episodes[0]?.code ?? ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [clipboardHint, setClipboardHint] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<ArchiveAssetItem | null>(null);

  useEffect(() => {
    if (!episodeCode && episodes.length > 0) {
      setEpisodeCode(episodes[0].code);
    }
  }, [episodes, episodeCode]);

  const handlePasteFromClipboard = async () => {
    setErrorMsg(null);
    setClipboardHint(null);
    if (!navigator.clipboard?.readText) {
      setClipboardHint(
        'Tu navegador bloquea la lectura directa: pega aquí con Ctrl+V o manteniendo pulsado.'
      );
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardHint('El portapapeles está vacío.');
        return;
      }
      setRawInput(text.trim().slice(0, 4000));
    } catch {
      setClipboardHint(
        'Permiso denegado para leer el portapapeles: pega manualmente dentro del cuadro.'
      );
    }
  };

  const processCapture = async () => {
    const trimmed = rawInput.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    setClipboardHint(null);

    try {
      const suggestion = await geminiCaptureService.analyzeInput(
        trimmed,
        episodeCode || undefined
      );

      const newClip: ArchiveAssetItem = {
        id: `asset_${Date.now()}`,
        title: suggestion.title,
        folder: 'Clips TikTok',
        category: 'Clip TikTok',
        tags: suggestion.tags,
        mimeType: 'text/plain',
        sizeBytes: new Blob([trimmed]).size,
        notes: suggestion.description,
        ...(suggestion.sourceUrl ? { externalUrl: suggestion.sourceUrl } : {}),
        ...(suggestion.sourceText ? { promptText: suggestion.sourceText } : {}),
        ...(episodeCode.trim()
          ? { linkedEpisodeCode: episodeCode.trim().toUpperCase() }
          : {}),
        clipRole: suggestion.clipRole,
        aspectRatio: '9:16',
        hasLocalBlob: false,
        createdAt: new Date().toISOString(),
      };

      await onCaptureClip(newClip);
      setLastCreated(newClip);
      setRawInput('');
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Error inesperado al capturar el contenido.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void processCapture();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void processCapture();
    }
  };

  return (
    <section
      aria-label="Inbox de Captura para Laboratorio"
      className="bg-[#111111] border border-[#F2F0E9]/10 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F2F0E9]/10">
        <div>
          <span className="font-mono text-[11px] text-[#F5C400] tracking-[0.1em]">
            INBOX DE CAPTURA · CLIP PARA LABORATORIO
          </span>
          <p className="mt-0.5 text-xs text-[#777777]">
            Pega una URL o texto; Gemini genera título, descripción y etiquetas sugeridas para tu Laboratorio.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="inbox-episode-select"
            className="font-mono text-[10px] text-[#777777] whitespace-nowrap"
          >
            EPISODIO:
          </label>
          <select
            id="inbox-episode-select"
            value={episodeCode}
            onChange={(e) => setEpisodeCode(e.target.value)}
            className="bg-[#0A0A0A] border border-[#F2F0E9]/15 px-2.5 py-1.5 text-xs font-mono text-[#F2F0E9] focus:outline-none focus:border-[#F5C400] max-w-[220px]"
          >
            <option value="">Bandeja general (sin episodio)</option>
            {episodes.map((ep) => (
              <option key={ep.id} value={ep.code}>
                {ep.code} · {ep.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          rows={2}
          maxLength={4000}
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Pega aquí una URL (TikTok, YouTube, artículo) o una nota/idea para capturarla como Clip..."
          aria-label="URL o texto para capturar como Clip"
          className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 p-3.5 text-xs sm:text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400] resize-y leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePasteFromClipboard}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] border border-[#F2F0E9]/15 bg-[#0A0A0A] text-xs font-mono text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] transition-colors disabled:opacity-50"
            >
              <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
              <span>Pegar portapapeles</span>
            </button>

            <span className="font-mono text-[10px] text-[#777777] hidden sm:inline">
              Ctrl+Enter para capturar
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || !rawInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 min-h-[38px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{submitting ? 'Capturando...' : 'Capturar'}</span>
          </button>
        </div>
      </form>

      {clipboardHint && (
        <p className="font-mono text-[11px] text-[#777777]">{clipboardHint}</p>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="border border-red-400/30 bg-[#1A0D0D] px-3.5 py-2.5 text-xs text-red-200 font-mono"
        >
          {errorMsg}
        </div>
      )}

      {lastCreated && (
        <div className="border border-[#F5C400]/30 bg-[#14130D] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#F5C400]">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>CLIP GUARDADO EN LABORATORIO</span>
            </div>
            <p className="font-sans text-sm font-semibold text-[#F2F0E9] truncate">
              {lastCreated.title}
            </p>
            {lastCreated.notes && (
              <p className="text-xs text-[#F2F0E9]/80 line-clamp-2 leading-relaxed">
                {lastCreated.notes}
              </p>
            )}
            <p className="font-mono text-[11px] text-[#777777]">
              {lastCreated.tags.map((t) => `#${t}`).join(' ')} ·{' '}
              {lastCreated.clipRole || 'Clip'}
              {lastCreated.linkedEpisodeCode
                ? ` · ${lastCreated.linkedEpisodeCode}`
                : ' · Bandeja general'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenLaboratorio}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F5C400]/40 bg-[#0A0A0A] text-xs font-mono text-[#F5C400] hover:bg-[#F5C400] hover:text-[#0A0A0A] transition-colors shrink-0 self-start sm:self-center"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Abrir en Laboratorio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
