import type {
  CropLogCategoryValue,
  CropSizeUnit,
  PublicCropLog,
  PublicCropPlot,
} from "@/lib/crops/validation";
import {
  MAX_OFFLINE_VOICE_BYTES,
  MAX_OFFLINE_VOICE_CLIPS,
  MAX_OFFLINE_VOICE_SECONDS,
  type AllowedAudioMimeType,
} from "@/lib/offline/voice-recorder";

const DB_NAME = "farmpulse-offline";
const DB_VERSION = 1;
const STORE_META = "meta";
const STORE_PLOTS = "queuedPlots";
const STORE_TEXT_LOGS = "queuedTextLogs";
const STORE_VOICE_LOGS = "queuedVoiceLogs";

export interface QueuedOfflinePlot {
  clientId: string;
  cropName: string;
  variety: string | null;
  sizeValue: number;
  sizeUnit: CropSizeUnit;
  plantingDate: string;
  state: string;
  lga: string;
  createdAt: string;
  lastError?: string;
}

export interface QueuedOfflineTextLog {
  clientId: string;
  plotId: string;
  plotCropName: string;
  category: CropLogCategoryValue;
  summary: string;
  amountNgn: number | null;
  loggedDate: string;
  createdAt: string;
  lastError?: string;
}

export interface QueuedOfflineVoiceLog {
  clientId: string;
  plotId: string;
  plotCropName: string;
  category: CropLogCategoryValue;
  loggedDate: string;
  mimeType: AllowedAudioMimeType;
  dataBase64: string;
  sizeBytes: number;
  durationSeconds: number;
  createdAt: string;
  lastError?: string;
}

export interface OfflineQueueCounts {
  plots: number;
  textLogs: number;
  voiceLogs: number;
  total: number;
}

export interface OfflineSnapshot {
  plots: PublicCropPlot[];
  logs: PublicCropLog[];
  updatedAt: string;
}

export interface SyncResult {
  reachable: boolean;
  authRequired: boolean;
  syncedPlots: number;
  syncedTextLogs: number;
  syncedVoiceLogs: number;
  failedCount: number;
  counts: OfflineQueueCounts;
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === "x" ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Offline storage is unavailable on this browser."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_PLOTS)) {
        db.createObjectStore(STORE_PLOTS, { keyPath: "clientId" });
      }
      if (!db.objectStoreNames.contains(STORE_TEXT_LOGS)) {
        db.createObjectStore(STORE_TEXT_LOGS, { keyPath: "clientId" });
      }
      if (!db.objectStoreNames.contains(STORE_VOICE_LOGS)) {
        db.createObjectStore(STORE_VOICE_LOGS, { keyPath: "clientId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open offline storage."));
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error("Could not read offline queue."));
  });
}

async function putInStore<T>(storeName: string, value: T, key?: IDBValidKey): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    if (key !== undefined) store.put(value, key);
    else store.put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save offline entry."));
  });
}

async function deleteFromStore(storeName: string, key: IDBValidKey): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not update offline queue."));
  });
}

export async function saveOfflineSnapshot(
  plots: PublicCropPlot[],
  logs: PublicCropLog[],
): Promise<void> {
  const snapshot: OfflineSnapshot = { plots, logs, updatedAt: new Date().toISOString() };
  await putInStore(STORE_META, snapshot, "crop-tracker-snapshot");
}

export async function loadOfflineSnapshot(): Promise<OfflineSnapshot | null> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readonly");
    const req = tx.objectStore(STORE_META).get("crop-tracker-snapshot");
    req.onsuccess = () => resolve((req.result as OfflineSnapshot | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("Could not read offline snapshot."));
  });
}

export async function getOfflineQueueCounts(): Promise<OfflineQueueCounts> {
  const [plots, textLogs, voiceLogs] = await Promise.all([
    getAllFromStore<QueuedOfflinePlot>(STORE_PLOTS),
    getAllFromStore<QueuedOfflineTextLog>(STORE_TEXT_LOGS),
    getAllFromStore<QueuedOfflineVoiceLog>(STORE_VOICE_LOGS),
  ]);
  return {
    plots: plots.length,
    textLogs: textLogs.length,
    voiceLogs: voiceLogs.length,
    total: plots.length + textLogs.length + voiceLogs.length,
  };
}

export async function enqueueOfflinePlot(
  input: Omit<QueuedOfflinePlot, "clientId" | "createdAt">,
): Promise<QueuedOfflinePlot> {
  const item: QueuedOfflinePlot = {
    ...input,
    clientId: makeUuid(),
    createdAt: new Date().toISOString(),
  };
  await putInStore(STORE_PLOTS, item);
  return item;
}

export async function enqueueOfflineTextLog(
  input: Omit<QueuedOfflineTextLog, "clientId" | "createdAt">,
): Promise<QueuedOfflineTextLog> {
  const item: QueuedOfflineTextLog = {
    ...input,
    clientId: makeUuid(),
    createdAt: new Date().toISOString(),
  };
  await putInStore(STORE_TEXT_LOGS, item);
  return item;
}

export async function enqueueOfflineVoiceLog(
  input: Omit<QueuedOfflineVoiceLog, "clientId" | "createdAt">,
): Promise<{ ok: true; item: QueuedOfflineVoiceLog } | { ok: false; error: string }> {
  if (input.durationSeconds <= 0 || input.durationSeconds > MAX_OFFLINE_VOICE_SECONDS) {
    return {
      ok: false,
      error: `Offline voice logs must be ${MAX_OFFLINE_VOICE_SECONDS} seconds or shorter.`,
    };
  }
  if (input.sizeBytes <= 0 || input.sizeBytes >= MAX_OFFLINE_VOICE_BYTES) {
    return {
      ok: false,
      error: "Offline voice clip must be under 100 KB. Record a shorter note.",
    };
  }
  const existing = await getAllFromStore<QueuedOfflineVoiceLog>(STORE_VOICE_LOGS);
  if (existing.length >= MAX_OFFLINE_VOICE_CLIPS) {
    return {
      ok: false,
      error: `Offline voice queue is full (max ${MAX_OFFLINE_VOICE_CLIPS} clips). Connect to sync first.`,
    };
  }

  const item: QueuedOfflineVoiceLog = {
    ...input,
    clientId: makeUuid(),
    createdAt: new Date().toISOString(),
  };
  await putInStore(STORE_VOICE_LOGS, item);
  return { ok: true, item };
}

async function pingServerReachable(): Promise<boolean> {
  try {
    const res = await fetch("/api/health", {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

let activeFlushPromise: Promise<SyncResult> | null = null;

export function flushOfflineQueue(): Promise<SyncResult> {
  if (activeFlushPromise) return activeFlushPromise;
  activeFlushPromise = runFlushOfflineQueue().finally(() => {
    activeFlushPromise = null;
  });
  return activeFlushPromise;
}

async function runFlushOfflineQueue(): Promise<SyncResult> {
  const initialCounts = await getOfflineQueueCounts();
  if (initialCounts.total === 0) {
    return {
      reachable: true,
      authRequired: false,
      syncedPlots: 0,
      syncedTextLogs: 0,
      syncedVoiceLogs: 0,
      failedCount: 0,
      counts: initialCounts,
    };
  }

  const reachable = await pingServerReachable();
  if (!reachable) {
    return {
      reachable: false,
      authRequired: false,
      syncedPlots: 0,
      syncedTextLogs: 0,
      syncedVoiceLogs: 0,
      failedCount: 0,
      counts: initialCounts,
    };
  }

  const plotIdMap = new Map<string, string>();
  let syncedPlots = 0;
  let syncedTextLogs = 0;
  let syncedVoiceLogs = 0;
  let failedCount = 0;
  let authRequired = false;

  const plots = await getAllFromStore<QueuedOfflinePlot>(STORE_PLOTS);
  for (const item of plots.sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    try {
      const res = await fetch("/api/crops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: item.clientId,
          cropName: item.cropName,
          variety: item.variety,
          sizeValue: item.sizeValue,
          sizeUnit: item.sizeUnit,
          plantingDate: item.plantingDate,
          state: item.state,
          lga: item.lga,
        }),
      });
      if (res.status === 401) {
        authRequired = true;
        break;
      }
      const data = (await res.json()) as { ok: boolean; error?: string; plot?: { id: string } };
      if (!res.ok || !data.ok || !data.plot) {
        failedCount += 1;
        await putInStore(STORE_PLOTS, {
          ...item,
          lastError: data.error ?? "Could not sync plot.",
        });
        continue;
      }
      plotIdMap.set(item.clientId, data.plot.id);
      await deleteFromStore(STORE_PLOTS, item.clientId);
      syncedPlots += 1;
    } catch {
      failedCount += 1;
    }
  }

  if (!authRequired) {
    const textLogs = await getAllFromStore<QueuedOfflineTextLog>(STORE_TEXT_LOGS);
    for (const item of textLogs.sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
      const targetPlotId = plotIdMap.get(item.plotId) ?? item.plotId;
      try {
        const res = await fetch("/api/crops/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: item.clientId,
            plotId: targetPlotId,
            category: item.category,
            summary: item.summary,
            amountNgn: item.amountNgn,
            loggedDate: item.loggedDate,
            source: "manual",
          }),
        });
        if (res.status === 401) {
          authRequired = true;
          break;
        }
        const data = (await res.json()) as { ok: boolean; error?: string };
        if (!res.ok || !data.ok) {
          failedCount += 1;
          await putInStore(STORE_TEXT_LOGS, {
            ...item,
            lastError: data.error ?? "Could not sync text log.",
          });
          continue;
        }
        await deleteFromStore(STORE_TEXT_LOGS, item.clientId);
        syncedTextLogs += 1;
      } catch {
        failedCount += 1;
      }
    }
  }

  if (!authRequired) {
    const voiceLogs = await getAllFromStore<QueuedOfflineVoiceLog>(STORE_VOICE_LOGS);
    for (const item of voiceLogs.sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
      const targetPlotId = plotIdMap.get(item.plotId) ?? item.plotId;
      try {
        const transcribeRes = await fetch("/api/ai/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mimeType: item.mimeType,
            dataBase64: item.dataBase64,
            durationSeconds: item.durationSeconds,
          }),
        });
        if (transcribeRes.status === 401) {
          authRequired = true;
          break;
        }
        const transcribeData = (await transcribeRes.json()) as {
          ok: boolean;
          transcript?: string;
          error?: string;
        };
        if (!transcribeRes.ok || !transcribeData.ok || !transcribeData.transcript?.trim()) {
          failedCount += 1;
          await putInStore(STORE_VOICE_LOGS, {
            ...item,
            lastError: transcribeData.error ?? "Could not transcribe voice note.",
          });
          continue;
        }

        const logRes = await fetch("/api/crops/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: item.clientId,
            plotId: targetPlotId,
            category: item.category,
            summary: transcribeData.transcript.trim().slice(0, 200),
            loggedDate: item.loggedDate,
            source: "chat",
          }),
        });
        if (logRes.status === 401) {
          authRequired = true;
          break;
        }
        const logData = (await logRes.json()) as { ok: boolean; error?: string };
        if (!logRes.ok || !logData.ok) {
          failedCount += 1;
          await putInStore(STORE_VOICE_LOGS, {
            ...item,
            lastError: logData.error ?? "Could not save voice log.",
          });
          continue;
        }
        await deleteFromStore(STORE_VOICE_LOGS, item.clientId);
        syncedVoiceLogs += 1;
      } catch {
        failedCount += 1;
      }
    }
  }

  const counts = await getOfflineQueueCounts();
  return {
    reachable: true,
    authRequired,
    syncedPlots,
    syncedTextLogs,
    syncedVoiceLogs,
    failedCount,
    counts,
  };
}
