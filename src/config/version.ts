// 單一版本號來源：同時注入頁面預載與 Service Worker 原子快取切換
export const AUDIO_CACHE_VERSION = 'v5';
export const AUDIO_CACHE_PREFIX = 'starlight-audio-';
export const TARGET_AUDIO_CACHE_NAME = `${AUDIO_CACHE_PREFIX}${AUDIO_CACHE_VERSION}`;

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_SIZE_WARNING_MB = 40;
export const BACKUP_REMINDER_DAYS = 7;

export const IDB_NAME = 'starlight-storybook-db';
export const IDB_VERSION = 2;
export const IDB_META_STORE = 'meta';
export const IDB_RECORDINGS_STORE = 'recordings';
export const IDB_TRASH_STORE = 'trash';
export const IDB_MERGED_STORE = 'merged_sleep_wav';
export const IDB_DUBS_STORE = 'character_dubs';

export const ACTIVE_AUDIO_CACHE_META_KEY = 'activeAudioCacheName';
