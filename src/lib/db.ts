import {
  BACKUP_SCHEMA_VERSION,
  IDB_DUBS_STORE,
  IDB_MERGED_STORE,
  IDB_META_STORE,
  IDB_NAME,
  IDB_RECORDINGS_STORE,
  IDB_TRASH_STORE,
  IDB_VERSION,
} from '../config/version';
import type {
  AppSettings,
  BackupDubItem,
  BackupPayload,
  BackupRecordingItem,
  CharacterDubRecord,
  MergedSleepWav,
  RecordingRecord,
  TrashedRecording,
} from '../types';
import { canDevicePlayMime } from './platform';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onerror = () => reject(req.error);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_META_STORE)) {
        db.createObjectStore(IDB_META_STORE);
      }
      if (!db.objectStoreNames.contains(IDB_RECORDINGS_STORE)) {
        db.createObjectStore(IDB_RECORDINGS_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(IDB_TRASH_STORE)) {
        db.createObjectStore(IDB_TRASH_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(IDB_MERGED_STORE)) {
        db.createObjectStore(IDB_MERGED_STORE, { keyPath: 'storyId' });
      }
      if (!db.objectStoreNames.contains(IDB_DUBS_STORE)) {
        db.createObjectStore(IDB_DUBS_STORE, { keyPath: 'cueId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

export async function getMeta<T>(key: string): Promise<T | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_META_STORE, 'readonly');
    const req = tx.objectStore(IDB_META_STORE).get(key);
    req.onsuccess = () => {
      db.close();
      resolve(req.result !== undefined ? (req.result as T) : null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_META_STORE, 'readwrite');
    tx.objectStore(IDB_META_STORE).put(value, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveRecording(record: RecordingRecord): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_RECORDINGS_STORE, 'readwrite');
    tx.objectStore(IDB_RECORDINGS_STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAllRecordings(): Promise<RecordingRecord[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_RECORDINGS_STORE, 'readonly');
    const req = tx.objectStore(IDB_RECORDINGS_STORE).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as RecordingRecord[]) || []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function getRecording(key: string): Promise<RecordingRecord | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_RECORDINGS_STORE, 'readonly');
    const req = tx.objectStore(IDB_RECORDINGS_STORE).get(key);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as RecordingRecord) || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

/** 刪除改為移入隔離區（30 天內可還原，絕不直接永久消滅爸爸聲音） */
export async function moveRecordingToTrash(key: string): Promise<void> {
  const existing = await getRecording(key);
  if (!existing) return;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([IDB_RECORDINGS_STORE, IDB_TRASH_STORE], 'readwrite');
    const trashed: TrashedRecording = { ...existing, deletedAt: Date.now() };
    tx.objectStore(IDB_TRASH_STORE).put(trashed);
    tx.objectStore(IDB_RECORDINGS_STORE).delete(key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getTrashedRecordings(): Promise<TrashedRecording[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_TRASH_STORE, 'readonly');
    const req = tx.objectStore(IDB_TRASH_STORE).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as TrashedRecording[]) || []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function restoreFromTrash(key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([IDB_TRASH_STORE, IDB_RECORDINGS_STORE], 'readwrite');
    const getReq = tx.objectStore(IDB_TRASH_STORE).get(key);
    getReq.onsuccess = () => {
      const item = getReq.result as TrashedRecording | undefined;
      if (item) {
        const { deletedAt: _d, ...record } = item;
        tx.objectStore(IDB_RECORDINGS_STORE).put(record);
        tx.objectStore(IDB_TRASH_STORE).delete(key);
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveMergedSleepWav(entry: MergedSleepWav): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_MERGED_STORE, 'readwrite');
    tx.objectStore(IDB_MERGED_STORE).put(entry);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getMergedSleepWav(storyId: string): Promise<MergedSleepWav | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_MERGED_STORE, 'readonly');
    const req = tx.objectStore(IDB_MERGED_STORE).get(storyId);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as MergedSleepWav) || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function clearMergedSleepWav(storyId?: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_MERGED_STORE, 'readwrite');
    if (storyId) {
      tx.objectStore(IDB_MERGED_STORE).delete(storyId);
    } else {
      tx.objectStore(IDB_MERGED_STORE).clear();
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * 兩段式備份第一步：打包設定與原始爸爸錄音（排除衍生合併 WAV）
 */
export async function buildBackupBundle(settings: AppSettings): Promise<{
  blob: Blob;
  filename: string;
  sizeBytes: number;
  recordingCount: number;
}> {
  const [recordings, dubs] = await Promise.all([getAllRecordings(), getAllCharacterDubs()]);
  const items: BackupRecordingItem[] = recordings.map((r) => ({
    key: r.key,
    storyId: r.storyId,
    nodeId: r.nodeId,
    nodeRev: r.nodeRev,
    mimeType: r.mimeType,
    durationMs: r.durationMs,
    updatedAt: r.updatedAt,
    base64: arrayBufferToBase64(r.data),
  }));

  const dubItems: BackupDubItem[] = dubs.map((d) => ({
    cueId: d.cueId,
    storyId: d.storyId,
    nodeId: d.nodeId,
    mimeType: d.mimeType,
    durationMs: d.durationMs,
    updatedAt: d.updatedAt,
    base64: arrayBufferToBase64(d.data),
  }));

  const payload: BackupPayload = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: Date.now(),
    settings,
    recordings: items,
    characterDubs: dubItems,
  };

  const json = JSON.stringify(payload);
  const blob = new Blob([json], { type: 'application/json' });
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const filename = `starlight-storybook-backup-${stamp}.json`;

  return {
    blob,
    filename,
    sizeBytes: blob.size,
    recordingCount: items.length + dubItems.length,
  };
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
  incompatibleKeys: string[];
}

/**
 * 還原前驗證 schemaVersion 與本機逐頁 decodeAudioData / canPlayType 相容性
 */
export async function validateBackupJson(rawText: string): Promise<BackupValidationResult> {
  try {
    const parsed = JSON.parse(rawText) as Partial<BackupPayload>;
    if (!parsed || parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
      return {
        valid: false,
        error: `備份檔版本不符（需要 schemaVersion=${BACKUP_SCHEMA_VERSION}）`,
        incompatibleKeys: [],
      };
    }
    if (!Array.isArray(parsed.recordings) || !parsed.settings) {
      return {
        valid: false,
        error: '備份檔結構損毀，缺少設定或錄音陣列。',
        incompatibleKeys: [],
      };
    }

    const incompatibleKeys: string[] = [];
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    let ctx: AudioContext | null = null;
    try {
      ctx = AudioCtx ? new AudioCtx() : null;
    } catch {
      ctx = null;
    }

    for (const item of parsed.recordings) {
      if (!item.key || !item.base64 || !item.storyId || !item.nodeId) {
        return { valid: false, error: '備份檔內含不完整的錄音紀錄。', incompatibleKeys: [] };
      }
      if (item.mimeType && !canDevicePlayMime(item.mimeType)) {
        incompatibleKeys.push(item.key);
        continue;
      }
      if (ctx) {
        try {
          const buf = base64ToArrayBuffer(item.base64);
          await ctx.decodeAudioData(buf.slice(0));
        } catch {
          incompatibleKeys.push(item.key);
        }
      }
    }

    if (ctx) {
      await ctx.close().catch(() => {});
    }

    return {
      valid: true,
      payload: parsed as BackupPayload,
      incompatibleKeys,
    };
  } catch {
    return { valid: false, error: '無法解析 JSON 備份檔案。', incompatibleKeys: [] };
  }
}

export async function applyBackupPayload(
  payload: BackupPayload,
  mode: 'merge' | 'overwrite'
): Promise<{ importedCount: number }> {
  const [existing, existingDubs] = await Promise.all([getAllRecordings(), getAllCharacterDubs()]);
  const existingMap = new Map(existing.map((r) => [r.key, r]));
  const existingDubMap = new Map(existingDubs.map((d) => [d.cueId, d]));

  const db = await openDB();
  let importedCount = 0;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([IDB_RECORDINGS_STORE, IDB_DUBS_STORE, IDB_MERGED_STORE], 'readwrite');
    const store = tx.objectStore(IDB_RECORDINGS_STORE);
    const dubStore = tx.objectStore(IDB_DUBS_STORE);

    if (mode === 'overwrite') {
      store.clear();
      dubStore.clear();
    }

    for (const item of payload.recordings) {
      const current = existingMap.get(item.key);
      if (mode === 'merge' && current && current.updatedAt >= item.updatedAt) {
        continue;
      }
      const record: RecordingRecord = {
        key: item.key,
        storyId: item.storyId,
        nodeId: item.nodeId,
        nodeRev: item.nodeRev,
        mimeType: item.mimeType,
        durationMs: item.durationMs,
        updatedAt: item.updatedAt,
        data: base64ToArrayBuffer(item.base64),
      };
      store.put(record);
      importedCount += 1;
    }

    for (const dub of payload.characterDubs || []) {
      const current = existingDubMap.get(dub.cueId);
      if (mode === 'merge' && current && current.updatedAt >= dub.updatedAt) {
        continue;
      }
      const record: CharacterDubRecord = {
        cueId: dub.cueId,
        storyId: dub.storyId,
        nodeId: dub.nodeId,
        mimeType: dub.mimeType,
        durationMs: dub.durationMs,
        updatedAt: dub.updatedAt,
        data: base64ToArrayBuffer(dub.base64),
      };
      dubStore.put(record);
      importedCount += 1;
    }

    // 還原後清除衍生合併檔，按需重建
    tx.objectStore(IDB_MERGED_STORE).clear();

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });

  return { importedCount };
}

export async function saveCharacterDub(record: CharacterDubRecord): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_DUBS_STORE, 'readwrite');
    tx.objectStore(IDB_DUBS_STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAllCharacterDubs(): Promise<CharacterDubRecord[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_DUBS_STORE, 'readonly');
    const req = tx.objectStore(IDB_DUBS_STORE).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as CharacterDubRecord[]) || []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function deleteCharacterDub(cueId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_DUBS_STORE, 'readwrite');
    tx.objectStore(IDB_DUBS_STORE).delete(cueId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
