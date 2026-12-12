import {
  ACTIVE_AUDIO_CACHE_META_KEY,
  AUDIO_CACHE_PREFIX,
  AUDIO_CACHE_VERSION,
  TARGET_AUDIO_CACHE_NAME,
} from '../config/version';
import { assetUrl } from './assetUrl';
import { getMeta, setMeta } from './db';

export interface PreloadProgress {
  loaded: number;
  total: number;
  failedUrls: string[];
}

export function withAudioVersion(audioPath: string): string {
  const resolved = assetUrl(audioPath);
  const sep = resolved.includes('?') ? '&' : '?';
  return `${resolved}${sep}v=${AUDIO_CACHE_VERSION}`;
}

/**
 * 實際以 caches.match 逐檔驗證是否全部已在快取中（不靠旗標猜測）
 */
export async function verifyAllAudioCached(audioPaths: string[]): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const activeName = (await getMeta<string>(ACTIVE_AUDIO_CACHE_META_KEY)) || TARGET_AUDIO_CACHE_NAME;
    const cache = await caches.open(activeName);
    for (const path of audioPaths) {
      const canonical = new URL(assetUrl(path), window.location.origin).href;
      const hit = await cache.match(canonical, { ignoreSearch: true });
      if (!hit) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * 頁面端驅動預載（不塞 SW install）：
 * 1. 以非 Range fetch 下載完整 200 寫入新版本 cache（可續傳、單檔失敗不中斷）
 * 2. 全部驗證存在後，原子更新 IndexedDB activeAudioCacheName
 * 3. 最後才清理舊版 audio cache，確保更新無離線空窗
 */
export async function preloadAllAudioAtomic(
  audioPaths: string[],
  onProgress?: (p: PreloadProgress) => void
): Promise<{ success: boolean; failedUrls: string[] }> {
  if (typeof caches === 'undefined') {
    return { success: false, failedUrls: audioPaths };
  }

  const cache = await caches.open(TARGET_AUDIO_CACHE_NAME);
  let loaded = 0;
  const failedUrls: string[] = [];

  for (const path of audioPaths) {
    const canonical = new URL(assetUrl(path), window.location.origin).href;
    try {
      const existing = await cache.match(canonical, { ignoreSearch: true });
      if (existing && existing.status === 200) {
        loaded += 1;
        onProgress?.({ loaded, total: audioPaths.length, failedUrls: [...failedUrls] });
        continue;
      }

      const resp = await fetch(withAudioVersion(path), {
        method: 'GET',
        cache: 'reload',
      });

      if (!resp.ok || resp.status !== 200) {
        throw new Error(`HTTP ${resp.status}`);
      }

      await cache.put(canonical, resp.clone());
      loaded += 1;
    } catch {
      failedUrls.push(path);
    }
    onProgress?.({ loaded, total: audioPaths.length, failedUrls: [...failedUrls] });
  }

  if (failedUrls.length > 0) {
    return { success: false, failedUrls };
  }

  // 全數驗證成功才原子切換指標並清舊版
  await setMeta(ACTIVE_AUDIO_CACHE_META_KEY, TARGET_AUDIO_CACHE_NAME);

  const allKeys = await caches.keys();
  for (const key of allKeys) {
    if (key.startsWith(AUDIO_CACHE_PREFIX) && key !== TARGET_AUDIO_CACHE_NAME) {
      await caches.delete(key);
    }
  }

  return { success: true, failedUrls: [] };
}
