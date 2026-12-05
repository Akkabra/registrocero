/**
 * Capa de persistencia local (Fase 1).
 * Diseñada como adaptador reemplazable: en Fase 2 se conectará con
 * Cloud Firestore y en Fase 7 con Capacitor Preferences / SQLite offline.
 */

const STORAGE_PREFIX = 'registro_cero_v1_';

export const storageService = {
  get<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  set<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // Silencioso en caso de cuota excedida o modo privado estricto
    }
  },

  remove(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    } catch {
      // No-op
    }
  },
};
