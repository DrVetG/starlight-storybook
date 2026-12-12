import type { AppSettings, ChildPresetName, RubyToken } from '../types';

const SETTINGS_STORAGE_KEY = 'starlight_storybook_settings_v1';
const LOCK_STATE_STORAGE_KEY = 'starlight_storybook_parent_lock_v1';

export const PRESET_CHILD_NAMES: ChildPresetName[] = [
  {
    id: 'star',
    label: '小星星',
    tokens: [
      { char: '小', bpmf: 'ㄒㄧㄠˇ' },
      { char: '星', bpmf: 'ㄒㄧㄥ' },
      { char: '星', bpmf: 'ㄒㄧㄥ' },
    ],
  },
  {
    id: 'moon',
    label: '小月亮',
    tokens: [
      { char: '小', bpmf: 'ㄒㄧㄠˇ' },
      { char: '月', bpmf: 'ㄩㄝˋ' },
      { char: '亮', bpmf: 'ㄌㄧㄤˋ' },
    ],
  },
  {
    id: 'cloud',
    label: '小雲朵',
    tokens: [
      { char: '小', bpmf: 'ㄒㄧㄠˇ' },
      { char: '雲', bpmf: 'ㄩㄣˊ' },
      { char: '朵', bpmf: 'ㄉㄨㄛˇ' },
    ],
  },
  {
    id: 'sun',
    label: '小太陽',
    tokens: [
      { char: '小', bpmf: 'ㄒㄧㄠˇ' },
      { char: '太', bpmf: 'ㄊㄞˋ' },
      { char: '陽', bpmf: 'ㄧㄤˊ' },
    ],
  },
];

export const COMPANION_COLORS = [
  { id: 'peach', name: '暖蜜桃', hex: '#F6B8A8' },
  { id: 'butter', name: '奶油黃', hex: '#F4D891' },
  { id: 'mint', name: '薄荷雲', hex: '#A9D9C7' },
  { id: 'sky', name: '晴空藍', hex: '#9EC8EA' },
  { id: 'lavender', name: '薰衣草', hex: '#C4B5E6' },
  { id: 'cream', name: '牛奶白', hex: '#F3EFE6' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  childNameMode: 'preset',
  presetNameId: 'star',
  customName: '',
  showZhuyin: true,
  nightMode: false,
  companionType: 'owl',
  companionColor: '#F4D891',
  lastBackupAt: null,
  firstCompletePromptShown: false,
  useChildDubs: true,
  disabledDubCueIds: [],
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function getChildNameTokens(settings: AppSettings): RubyToken[] {
  if (settings.childNameMode === 'custom' && settings.customName.trim().length > 0) {
    // 自由輸入暱稱（如英文或無注音中文字）不留注音空白格
    return Array.from(settings.customName.trim()).map((char) => ({ char }));
  }
  const preset = PRESET_CHILD_NAMES.find((p) => p.id === settings.presetNameId) || PRESET_CHILD_NAMES[0];
  return preset.tokens;
}

export function getChildDisplayName(settings: AppSettings): string {
  if (settings.childNameMode === 'custom' && settings.customName.trim().length > 0) {
    return settings.customName.trim();
  }
  const preset = PRESET_CHILD_NAMES.find((p) => p.id === settings.presetNameId) || PRESET_CHILD_NAMES[0];
  return preset.label;
}

export interface ParentLockState {
  failCount: number;
  cooldownTier: number;
  lockedUntil: number;
}

const COOLDOWN_STEPS_MS = [10_000, 60_000, 300_000]; // 10 秒 -> 1 分鐘 -> 5 分鐘

export function loadParentLockState(): ParentLockState {
  try {
    const raw = localStorage.getItem(LOCK_STATE_STORAGE_KEY);
    if (!raw) return { failCount: 0, cooldownTier: 0, lockedUntil: 0 };
    return JSON.parse(raw) as ParentLockState;
  } catch {
    return { failCount: 0, cooldownTier: 0, lockedUntil: 0 };
  }
}

export function recordParentLockFailure(): ParentLockState {
  const prev = loadParentLockState();
  const nextFail = prev.failCount + 1;
  if (nextFail >= 3) {
    const tier = Math.min(prev.cooldownTier, COOLDOWN_STEPS_MS.length - 1);
    const nextState: ParentLockState = {
      failCount: 0,
      cooldownTier: Math.min(prev.cooldownTier + 1, COOLDOWN_STEPS_MS.length - 1),
      lockedUntil: Date.now() + COOLDOWN_STEPS_MS[tier],
    };
    localStorage.setItem(LOCK_STATE_STORAGE_KEY, JSON.stringify(nextState));
    return nextState;
  }
  const nextState: ParentLockState = { ...prev, failCount: nextFail };
  localStorage.setItem(LOCK_STATE_STORAGE_KEY, JSON.stringify(nextState));
  return nextState;
}

export function resetParentLockState(): void {
  localStorage.setItem(
    LOCK_STATE_STORAGE_KEY,
    JSON.stringify({ failCount: 0, cooldownTier: 0, lockedUntil: 0 })
  );
}
