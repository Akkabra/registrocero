import { ClipRole } from '../types/system';
import { auth } from './firebase';

export interface StructuredCaptureSuggestion {
  title: string;
  description: string;
  tags: string[];
  clipRole: ClipRole;
  sourceUrl?: string;
  sourceText?: string;
}

interface CaptureApiErrorPayload {
  error?: string;
}

/**
 * Servicio utilitario para InboxCapture.
 * Invoca la ruta segura del servidor (/api/capture-clip), respaldada por
 * MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API, enviando el token de Firebase Auth.
 */
export const geminiCaptureService = {
  async analyzeInput(
    input: string,
    episodeCode?: string
  ): Promise<StructuredCaptureSuggestion> {
    const trimmed = input.trim();
    if (!trimmed) {
      throw new Error('Pega una URL o texto antes de capturar.');
    }

    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) {
      throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
    }

    const response = await fetch('/api/capture-clip', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        input: trimmed,
        episodeCode: episodeCode?.trim() || undefined,
      }),
    });

    const data = (await response.json()) as Partial<StructuredCaptureSuggestion> &
      CaptureApiErrorPayload;

    if (!response.ok) {
      throw new Error(
        data.error || 'No se pudo analizar la captura con Gemini.'
      );
    }

    const title = String(data.title || '').trim();
    if (!title) {
      throw new Error('Gemini no devolvió un título válido para la captura.');
    }

    const tags = Array.isArray(data.tags)
      ? data.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
      : [];

    return {
      title,
      description: String(data.description || '').trim(),
      tags: tags.length > 0 ? tags : ['referencia'],
      clipRole: data.clipRole || 'B-Roll',
      ...(data.sourceUrl ? { sourceUrl: data.sourceUrl } : {}),
      ...(data.sourceText ? { sourceText: data.sourceText } : {}),
    };
  },
};
