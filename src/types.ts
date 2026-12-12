export interface RubyToken {
  /** 單一中文字、標點符號，或 '{childName}' 佔位符 */
  char: string;
  /** 台灣標準注音（例如 'ㄒㄧㄥ'、'˙ㄉㄜ'），標點或無注音留空字串 */
  bpmf?: string;
}

export interface StoryChoice {
  id: string;
  label: RubyToken[];
  nextNodeId: string;
  emoji: string;
}

export interface StoryCue {
  /** 唯一台詞段 ID，例如 'pigs-2-wolf' */
  cueId: string;
  kind: 'narrator' | 'character';
  speakerName?: string;
  speakerEmoji?: string;
  tokens: RubyToken[];
  ttsText: string;
  /** 該段獨立預製 .m4a */
  audio: string;
}

export interface MicInteractionSpec {
  type: 'blow' | 'clap';
  promptText: string;
  successText: string;
  targetCount?: number;
}

export interface StoryNode {
  nodeId: string;
  /** 內容版本號：文字改動時遞增，用於偵測過期爸爸錄音（保留不刪、僅提示） */
  rev: number;
  /** 畫面顯示文字（含手工校對台灣注音） */
  tokens: RubyToken[];
  /** 離線預製語音專用文字（全中性第二人稱，不含名字、破音字已校音） */
  ttsText: string;
  /** 對應 /art/*.jpg 純場景背景 */
  art: string;
  /** 選填：AI 生成之 5-8 秒無聲循環繪本動畫 /video/*.mp4（自動取代靜態底圖） */
  video?: string;
  /** 單頁完整預製音檔路徑 */
  audio: string;
  /** 是否屬於睡前主線（決定「睡前主線 N/6 頁」計算基準） */
  isMainline: boolean;
  /** 若有角色配音段，依序分段播放並允許 Cathy 的聲音自由取代特定角色台詞 */
  cues?: StoryCue[];
  /** 麥克風吹氣或拍手互動機關（含觸控備案） */
  interaction?: MicInteractionSpec;
  /** 若為線性頁，指向下一頁 */
  nextNodeId?: string;
  /** 若為分支頁，提供 2 個探索選擇 */
  choices?: StoryChoice[];
  /** 分支頁於睡覺純聽模式時固定走的主線節點 */
  sleepDefaultNextId?: string;
  /** 是否為結局頁 */
  isEnding?: boolean;
}

export interface StoryBook {
  id: string;
  titleTokens: RubyToken[];
  subtitle: string;
  ageTag: string;
  coverArt: string;
  startNodeId: string;
  /** 明定睡前主線 6 頁節點順序（含溫馨結局） */
  sleepMainlineNodeIds: string[];
  /** 預製整本連續睡前音檔（單一 .m4a，零換檔斷音） */
  sleepFullAudio: string;
  nodes: Record<string, StoryNode>;
}

export interface ChildPresetName {
  id: string;
  label: string;
  tokens: RubyToken[];
}

export type CompanionType = 'owl' | 'fox';

export interface AppSettings {
  childNameMode: 'preset' | 'custom';
  presetNameId: string;
  customName: string;
  showZhuyin: boolean;
  nightMode: boolean;
  companionType: CompanionType;
  companionColor: string;
  lastBackupAt: number | null;
  firstCompletePromptShown: boolean;
  /** 全域開關：播放故事時是否用 Cathy 錄的角色台詞取代原版配音 */
  useChildDubs: boolean;
  /** 單句獨立關閉清單：允許針對某幾句台詞單獨切回原版 */
  disabledDubCueIds: string[];
}

export interface RecordingRecord {
  key: string; // `${storyId}::${nodeId}`
  storyId: string;
  nodeId: string;
  nodeRev: number;
  mimeType: string;
  durationMs: number;
  updatedAt: number;
  data: ArrayBuffer;
}

export interface CharacterDubRecord {
  cueId: string;
  storyId: string;
  nodeId: string;
  mimeType: string;
  durationMs: number;
  updatedAt: number;
  data: ArrayBuffer;
}

export interface TrashedRecording extends RecordingRecord {
  deletedAt: number;
}

export interface ChapterMark {
  nodeId: string;
  startSec: number;
  endSec: number;
  usedFallback: boolean;
}

export interface MergedSleepWav {
  storyId: string;
  sourceSignature: string;
  sampleRate: number;
  durationSec: number;
  chapters: ChapterMark[];
  fallbackNodeIds: string[];
  createdAt: number;
  wavData: ArrayBuffer;
}

export interface BackupRecordingItem {
  key: string;
  storyId: string;
  nodeId: string;
  nodeRev: number;
  mimeType: string;
  durationMs: number;
  updatedAt: number;
  base64: string;
}

export interface BackupDubItem {
  cueId: string;
  storyId: string;
  nodeId: string;
  mimeType: string;
  durationMs: number;
  updatedAt: number;
  base64: string;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: number;
  settings: AppSettings;
  recordings: BackupRecordingItem[];
  characterDubs?: BackupDubItem[];
}
