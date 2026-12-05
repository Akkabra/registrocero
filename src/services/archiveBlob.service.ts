import type { ClipAspectRatio } from '../types/system';

/**
 * Almacenamiento local de archivos binarios en IndexedDB para el módulo Archivo y Clips.
 * Permite guardar, previsualizar y descargar clips de video, imágenes y audios
 * sin saturar el límite de 1 MB por documento en Firestore ni exponer archivos privados.
 */

const DB_NAME = 'registro_cero_archive_db';
const STORE_NAME = 'blobs';
const DB_VERSION = 1;

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB no disponible en este entorno.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface VideoClipMetadata {
  durationSeconds: number;
  aspectRatio: ClipAspectRatio;
  thumbnailBlob: Blob | null;
}

export const archiveBlobService = {
  async saveBlob(key: string, file: Blob): Promise<void> {
    const db = await openBlobDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async saveThumbnail(key: string, thumb: Blob): Promise<void> {
    return this.saveBlob(`${key}_thumb`, thumb);
  },

  async getBlob(key: string): Promise<Blob | null> {
    const db = await openBlobDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  },

  async getThumbnail(key: string): Promise<Blob | null> {
    return this.getBlob(`${key}_thumb`);
  },

  async deleteBlob(key: string): Promise<void> {
    const db = await openBlobDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      store.delete(`${key}_thumb`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async extractVideoMetadataAndThumbnail(
    videoBlob: Blob
  ): Promise<VideoClipMetadata> {
    if (typeof document === 'undefined') {
      return { durationSeconds: 0, aspectRatio: '9:16', thumbnailBlob: null };
    }

    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(videoBlob);
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;

      let settled = false;
      const finish = (result: VideoClipMetadata) => {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(objectUrl);
        video.removeAttribute('src');
        video.load();
        resolve(result);
      };

      const timeoutId = window.setTimeout(() => {
        finish({ durationSeconds: 0, aspectRatio: '9:16', thumbnailBlob: null });
      }, 4500);

      const detectAspectRatio = (w: number, h: number): ClipAspectRatio => {
        if (!w || !h) return '9:16';
        const ratio = w / h;
        if (ratio < 0.8) return '9:16';
        if (ratio > 1.25) return '16:9';
        return '1:1';
      };

      video.onloadedmetadata = () => {
        const duration = Number.isFinite(video.duration)
          ? Math.max(0, Number(video.duration.toFixed(2)))
          : 0;
        const aspectRatio = detectAspectRatio(video.videoWidth, video.videoHeight);

        const seekTarget = duration > 0.6 ? Math.min(0.5, duration * 0.2) : 0;
        if (seekTarget > 0) {
          video.currentTime = seekTarget;
        } else {
          captureFrame(duration, aspectRatio);
        }

        function captureFrame(dur: number, ar: ClipAspectRatio) {
          try {
            const vw = video.videoWidth || 360;
            const vh = video.videoHeight || 640;
            const maxDim = 480;
            const scale = Math.min(1, maxDim / Math.max(vw, vh));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(vw * scale));
            canvas.height = Math.max(1, Math.round(vh * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              window.clearTimeout(timeoutId);
              finish({ durationSeconds: dur, aspectRatio: ar, thumbnailBlob: null });
              return;
            }
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(
              (blob) => {
                window.clearTimeout(timeoutId);
                finish({
                  durationSeconds: dur,
                  aspectRatio: ar,
                  thumbnailBlob: blob,
                });
              },
              'image/jpeg',
              0.78
            );
          } catch {
            window.clearTimeout(timeoutId);
            finish({ durationSeconds: dur, aspectRatio: ar, thumbnailBlob: null });
          }
        }

        video.onseeked = () => captureFrame(duration, aspectRatio);
      };

      video.onerror = () => {
        window.clearTimeout(timeoutId);
        finish({ durationSeconds: 0, aspectRatio: '9:16', thumbnailBlob: null });
      };

      video.src = objectUrl;
    });
  },
};
