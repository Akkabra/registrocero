import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dns from 'node:dns/promises';
import net from 'node:net';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const ALLOWED_CLIP_ROLES = [
  'Hook 0-3s',
  'A-Roll',
  'B-Roll',
  'Transición',
  'Remate',
  'Otro',
] as const;

export type GeneratedClipRole = (typeof ALLOWED_CLIP_ROLES)[number];

export interface CaptureClipResult {
  title: string;
  description: string;
  tags: string[];
  clipRole: GeneratedClipRole;
  sourceUrl?: string;
  sourceText?: string;
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80') ||
      normalized.startsWith('::ffff:')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function validatePublicUrl(raw: string): Promise<URL | null> {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return null;
  }
  if (net.isIP(host)) {
    return isPrivateOrReservedIp(host) ? null : parsed;
  }
  try {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0) return null;
    if (records.some((r) => isPrivateOrReservedIp(r.address))) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchSafeUrlSummary(url: URL): Promise<string> {
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(3500),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RegistroCeroBot/1.0)',
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
      },
    });
    if (!res.ok) return '';
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
      return '';
    }

    const reader = res.body?.getReader();
    if (!reader) return '';
    let html = '';
    const decoder = new TextDecoder();
    while (html.length < 65536) {
      const { value, done } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
    }
    reader.cancel().catch(() => {});

    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const ogTitleMatch = html.match(
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
    );
    const descMatch = html.match(
      /<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']+)["']/i
    );

    const parts = [
      ogTitleMatch?.[1] ? `OG Title: ${decodeHtmlEntities(ogTitleMatch[1])}` : '',
      titleMatch?.[1] ? `HTML Title: ${decodeHtmlEntities(titleMatch[1])}` : '',
      descMatch?.[1] ? `Descripción: ${decodeHtmlEntities(descMatch[1])}` : '',
    ].filter(Boolean);

    return parts.join('\n').slice(0, 1200);
  } catch {
    return '';
  }
}

export async function verifyFirebaseBearerToken(
  authHeader: string | undefined
): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    return false;
  }
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { users?: Array<{ localId?: string }> };
    return Boolean(data.users && data.users.length > 0 && data.users[0].localId);
  } catch {
    return false;
  }
}

export async function analyzeCaptureToClip(
  rawInput: string,
  episodeCode?: string
): Promise<CaptureClipResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Falta configurar GEMINI_API_KEY en los secretos del servidor (Settings > Secrets).'
    );
  }

  const trimmed = rawInput.trim().slice(0, 4000);
  if (!trimmed) {
    throw new Error('Pega una URL o un texto antes de convertirlo en Clip.');
  }

  const looksLikeSingleUrl = /^https?:\/\/\S+$/i.test(trimmed);
  let sourceUrl: string | undefined;
  let urlContext = '';

  if (looksLikeSingleUrl) {
    const validUrl = await validatePublicUrl(trimmed);
    if (!validUrl) {
      throw new Error(
        'La URL ingresada no es válida o apunta a una dirección privada.'
      );
    }
    sourceUrl = validUrl.toString();
    urlContext = await fetchSafeUrlSummary(validUrl);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const promptContent = [
    `Entrada capturada por el creador${episodeCode ? ` (para episodio ${episodeCode})` : ''}:`,
    trimmed,
    urlContext ? `\nMetadatos extraídos de la URL:\n${urlContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: promptContent,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        'Eres el asistente de preproducción de una serie de TikTok llamada REGISTRO CERO. ' +
        'Analiza la URL o texto pegado y devuelve JSON con: ' +
        '1) title: un título breve, claro y accionable en español (máximo 65 caracteres) para guardar esta idea o referencia como Clip en el Laboratorio; ' +
        '2) description: una descripción práctica en español (1 o 2 frases) explicando el valor del contenido y cómo usarlo en un TikTok vertical; ' +
        '3) tags: un arreglo de 2 a 4 etiquetas cortas sugeridas en minúsculas y sin # ni espacios (ej. ["hook", "narrativa", "ritmo"]); ' +
        '4) clipRole: elige exactamente uno entre Hook 0-3s, A-Roll, B-Roll, Transición, Remate, Otro.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Título corto y claro del clip en español (máx 65 chars).',
          },
          description: {
            type: Type.STRING,
            description: 'Descripción práctica de 1-2 frases para producción en TikTok.',
          },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Entre 2 y 4 etiquetas sugeridas en minúsculas sin #.',
          },
          clipRole: {
            type: Type.STRING,
            enum: [...ALLOWED_CLIP_ROLES],
            description: 'Rol sugerido dentro del episodio de TikTok.',
          },
        },
        required: ['title', 'description', 'tags', 'clipRole'],
      },
    },
  });

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('Gemini no devolvió contenido al analizar la captura.');
  }

  let parsed: Partial<CaptureClipResult>;
  try {
    parsed = JSON.parse(rawJson) as Partial<CaptureClipResult>;
  } catch {
    throw new Error('La respuesta del modelo no tuvo el formato JSON esperado.');
  }

  const cleanTitle = String(parsed.title || '')
    .trim()
    .slice(0, 120);
  const cleanDescription = String(parsed.description || '')
    .trim()
    .slice(0, 900);
  const rawTags = Array.isArray(parsed.tags) ? parsed.tags : [];
  const cleanTags = Array.from(
    new Set(
      rawTags
        .map((t) =>
          String(t || '')
            .replace(/^#+/, '')
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '-')
            .slice(0, 32)
        )
        .filter(Boolean)
    )
  ).slice(0, 5);
  const cleanRole: GeneratedClipRole = ALLOWED_CLIP_ROLES.includes(
    parsed.clipRole as GeneratedClipRole
  )
    ? (parsed.clipRole as GeneratedClipRole)
    : 'B-Roll';

  if (!cleanTitle) {
    throw new Error('No se pudo generar un título válido para el clip.');
  }

  return {
    title: cleanTitle,
    description: cleanDescription,
    tags: cleanTags.length > 0 ? cleanTags : ['referencia'],
    clipRole: cleanRole,
    ...(sourceUrl ? { sourceUrl } : { sourceText: trimmed.slice(0, 3000) }),
  };
}
