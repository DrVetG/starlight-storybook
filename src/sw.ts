/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import {
  ACTIVE_AUDIO_CACHE_META_KEY,
  AUDIO_CACHE_PREFIX,
  IDB_META_STORE,
  IDB_NAME,
  IDB_VERSION,
  TARGET_AUDIO_CACHE_NAME,
} from './config/version';

declare let self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

// 1. 僅預載 App Shell（.m4a 已於 vite.config.ts 排除，防 iOS 慢網路超時與 200/206 衝突）
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// 2. 嚴守 registerType: 'prompt'：只有使用者在閒置首頁按下更新鈕送來 SKIP_WAITING 才換版
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 3. 從 IndexedDB 讀取頁面端原子寫入的 activeAudioCacheName（SW 重啟不遺失）
async function readActiveAudioCacheFromIDB(): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onerror = () => resolve(null);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_META_STORE)) {
          db.createObjectStore(IDB_META_STORE);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_META_STORE)) {
          db.close();
          resolve(null);
          return;
        }
        const tx = db.transaction(IDB_META_STORE, 'readonly');
        const store = tx.objectStore(IDB_META_STORE);
        const getReq = store.get(ACTIVE_AUDIO_CACHE_META_KEY);
        getReq.onsuccess = () => {
          db.close();
          resolve(typeof getReq.result === 'string' ? getReq.result : null);
        };
        getReq.onerror = () => {
          db.close();
          resolve(null);
        };
      };
    } catch {
      resolve(null);
    }
  });
}

// 4. 手動切片回應 206 Partial Content（滿足 iOS Safari <audio> Range 請求與 seek）
async function buildRangeResponse(fullResponse: Response, rangeHeader: string): Promise<Response> {
  const blob = await fullResponse.blob();
  const total = blob.size;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
  if (!match) {
    return new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mp4',
        'Content-Length': String(total),
        'Accept-Ranges': 'bytes',
      },
    });
  }

  let start = match[1] ? Number.parseInt(match[1], 10) : 0;
  let end = match[2] ? Number.parseInt(match[2], 10) : total - 1;
  if (Number.isNaN(start) || start < 0) start = 0;
  if (Number.isNaN(end) || end >= total) end = total - 1;
  if (start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: {
        'Content-Range': `bytes */${total}`,
      },
    });
  }

  const sliced = blob.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mp4',
      'Content-Length': String(sliced.size),
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

// 5. 尋找快取：優先讀 IDB 指定的 activeAudioCacheName，未命中則依版本由新到舊遍歷 caches.keys() 兜底
async function matchAudioAcrossCaches(pathname: string): Promise<Response | undefined> {
  const canonicalUrl = new URL(pathname, self.location.origin).href;
  const activeName = await readActiveAudioCacheFromIDB();

  const tried = new Set<string>();
  const tryCache = async (name: string): Promise<Response | undefined> => {
    if (tried.has(name)) return undefined;
    tried.add(name);
    const cache = await caches.open(name);
    const hit = await cache.match(canonicalUrl, { ignoreSearch: true });
    return hit || undefined;
  };

  if (activeName) {
    const hit = await tryCache(activeName);
    if (hit) return hit;
  }

  const hitTarget = await tryCache(TARGET_AUDIO_CACHE_NAME);
  if (hitTarget) return hitTarget;

  const allKeys = await caches.keys();
  const audioKeys = allKeys
    .filter((k) => k.startsWith(AUDIO_CACHE_PREFIX))
    .sort()
    .reverse();

  for (const key of audioKeys) {
    const hit = await tryCache(key);
    if (hit) return hit;
  }
  return undefined;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(`${scopePath}audio/`) || !url.pathname.endsWith('.m4a')) return;

  event.respondWith(
    (async () => {
      const cached = await matchAudioAcrossCaches(url.pathname);
      const rangeHeader = event.request.headers.get('range');
      if (cached) {
        if (rangeHeader) {
          return buildRangeResponse(cached, rangeHeader);
        }
        return cached;
      }
      // 尚未預載時直接走網路（不於此處 cache.put 206，交由頁面端非 Range 預載）
      return fetch(event.request);
    })()
  );
});
