export interface PlatformInfo {
  isIOSOrIPadOS: boolean;
  isStandalone: boolean;
  shouldBlockForStandalone: boolean;
}

/**
 * 嚴格遵守 iPadOS 13+ 桌面版 UA 規則：
 * iPad Safari 預設回報 Macintosh，必須搭配 maxTouchPoints > 1 或 'standalone' in navigator 判定。
 */
export function detectPlatform(): PlatformInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isIOSOrIPadOS: false, isStandalone: true, shouldBlockForStandalone: false };
  }

  const ua = navigator.userAgent || '';
  const hasStandaloneProp = 'standalone' in navigator;
  const isIPadDesktopUA = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  const isClassicIOS = /iPhone|iPad|iPod/i.test(ua);
  const isIOSOrIPadOS = isClassicIOS || isIPadDesktopUA || hasStandaloneProp;

  const navStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches === true;
  const isStandalone = navStandalone || mediaStandalone;

  // 僅在 iOS/iPadOS 非 standalone 時全頁引導加入主畫面，避免 Safari 與主畫面儲存分家；桌機開發測試放行
  const shouldBlockForStandalone = isIOSOrIPadOS && !isStandalone;

  return { isIOSOrIPadOS, isStandalone, shouldBlockForStandalone };
}

export async function requestStoragePersistence(): Promise<'granted' | 'denied' | 'unsupported'> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      const granted = await navigator.storage.persist();
      return granted ? 'granted' : 'denied';
    }
    return 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export function setIOSAudioSession(mode: 'playback' | 'play-and-record'): void {
  try {
    const nav = navigator as Navigator & {
      audioSession?: { type: string };
    };
    if (nav.audioSession && 'type' in nav.audioSession) {
      nav.audioSession.type = mode;
    }
  } catch {
    // 非支援瀏覽器靜默略過
  }
}

export function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/mp4';
  const candidates = [
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function canDevicePlayMime(mimeType: string): boolean {
  if (typeof document === 'undefined') return true;
  const audio = document.createElement('audio');
  const res = audio.canPlayType(mimeType);
  return res === 'probably' || res === 'maybe';
}
