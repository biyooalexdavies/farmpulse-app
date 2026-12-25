export const MAX_CACHED_REPLIES = 20;
export const MAX_AUDIO_CACHE_BYTES = 15 * 1024 * 1024;

const DB_NAME = "farmpulse-audio-cache";
const DB_VERSION = 1;
const STORE_NAME = "replies";

export interface CachedReplyAudio {
  messageId: string;
  mimeType: string;
  blob: Blob;
  sizeBytes: number;
  cachedAt: number;
}

interface CacheMetaEntry {
  messageId: string;
  sizeBytes: number;
  cachedAt: number;
}

export function computeEvictionKeys(
  entries: readonly CacheMetaEntry[],
  maxCount: number = MAX_CACHED_REPLIES,
  maxBytes: number = MAX_AUDIO_CACHE_BYTES,
): string[] {
  const sorted = [...entries].sort((a, b) => a.cachedAt - b.cachedAt);
  let remainingCount = sorted.length;
  let remainingBytes = sorted.reduce((sum, item) => sum + item.sizeBytes, 0);
  const evict: string[] = [];

  for (const item of sorted) {
    if (remainingCount <= maxCount && remainingBytes <= maxBytes) break;
    evict.push(item.messageId);
    remainingCount -= 1;
    remainingBytes -= item.sizeBytes;
  }

  return evict;
}

function openAudioCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Audio cache is unavailable."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "messageId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open audio cache."));
  });
}

export async function getCachedReplyAudio(messageId: string): Promise<CachedReplyAudio | null> {
  const db = await openAudioCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(messageId);
    req.onsuccess = () => resolve((req.result as CachedReplyAudio | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("Could not read cached audio."));
  });
}

export async function listCachedAudioIds(): Promise<string[]> {
  const db = await openAudioCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAllKeys();
    req.onsuccess = () => resolve(((req.result as IDBValidKey[]) ?? []).map((key) => String(key)));
    req.onerror = () => reject(req.error ?? new Error("Could not list cached audio."));
  });
}

export async function putCachedReplyAudio(
  messageId: string,
  mimeType: string,
  blob: Blob,
): Promise<void> {
  if (blob.size <= 0 || blob.size > MAX_AUDIO_CACHE_BYTES) {
    return;
  }
  const db = await openAudioCacheDb();
  const entry: CachedReplyAudio = {
    messageId,
    mimeType,
    blob,
    sizeBytes: blob.size,
    cachedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(entry);
    const getAllReq = store.getAll();
    getAllReq.onsuccess = () => {
      const all = (getAllReq.result as CachedReplyAudio[]) ?? [];
      const toEvict = computeEvictionKeys(
        all.map((item) => ({
          messageId: item.messageId,
          sizeBytes: item.sizeBytes,
          cachedAt: item.cachedAt,
        })),
      );
      for (const key of toEvict) {
        store.delete(key);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not cache audio."));
  });
}

export function base64ToAudioBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}
