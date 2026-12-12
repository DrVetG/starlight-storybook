import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Headphones,
  Mic,
  Moon,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import { CharacterDubStudio } from './components/CharacterDubStudio';
import { CompanionBadge } from './components/CompanionBadge';
import { IOSInstallGate } from './components/IOSInstallGate';
import { ParentLockModal } from './components/ParentLockModal';
import { ParentZone } from './components/ParentZone';
import { RecordingStudio } from './components/RecordingStudio';
import { SleepPlayer } from './components/SleepPlayer';
import { StoryReader } from './components/StoryReader';
import { ZhuyinText } from './components/ZhuyinText';
import { BACKUP_REMINDER_DAYS } from './config/version';
import { getAllCharacterCues, getAllPreloadAudioPaths, STORIES } from './data/stories';
import { assetUrl } from './lib/assetUrl';
import { verifyAllAudioCached } from './lib/audioCache';
import { getAllCharacterDubs, getAllRecordings } from './lib/db';
import { detectPlatform, requestStoragePersistence } from './lib/platform';
import {
  COMPANION_COLORS,
  getChildDisplayName,
  getChildNameTokens,
  loadSettings,
  saveSettings,
} from './lib/settings';
import type { AppSettings, CharacterDubRecord, RecordingRecord, StoryBook } from './types';

type ViewMode =
  | { type: 'home' }
  | { type: 'read'; story: StoryBook; preferDadVoice: boolean }
  | { type: 'sleep'; story: StoryBook | null; preferDadVoice: boolean }
  | { type: 'studio' }
  | { type: 'dubStudio' }
  | { type: 'parent' };

export default function App() {
  const platform = useMemo(() => detectPlatform(), []);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [view, setView] = useState<ViewMode>({ type: 'home' });
  const [recordings, setRecordings] = useState<RecordingRecord[]>([]);
  const [characterDubs, setCharacterDubs] = useState<CharacterDubRecord[]>([]);
  const [offlineReady, setOfflineReady] = useState(false);

  // 家長鎖待進入目標
  const [lockTarget, setLockTarget] = useState<'studio' | 'parent' | null>(null);

  // 部分錄音確認彈窗（避免靜默混播驚醒孩子）
  const [partialConfirm, setPartialConfirm] = useState<{
    story: StoryBook;
    mode: 'read' | 'sleep';
    recorded: number;
    total: number;
  } | null>(null);

  // PWA 更新控制（registerType: 'prompt'，僅首頁閒置時顯示按鈕，點後觸發 skipWaiting + controllerchange reload）
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateSWFn, setUpdateSWFn] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  const recordingsMap = useMemo(
    () => new Map(recordings.map((r) => [r.key, r])),
    [recordings]
  );
  const dubsMap = useMemo(
    () => new Map(characterDubs.map((d) => [d.cueId, d])),
    [characterDubs]
  );
  const totalCharacterCues = useMemo(() => getAllCharacterCues().length, []);

  const childNameTokens = useMemo(() => getChildNameTokens(settings), [settings]);
  const childDisplayName = useMemo(() => getChildDisplayName(settings), [settings]);

  const reloadRecordings = useCallback(async () => {
    try {
      const [list, dubs] = await Promise.all([getAllRecordings(), getAllCharacterDubs()]);
      setRecordings(list);
      setCharacterDubs(dubs);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (platform.shouldBlockForStandalone) return;
    reloadRecordings();
    requestStoragePersistence();
    verifyAllAudioCached(getAllPreloadAudioPaths()).then(setOfflineReady);

    const updateSW = registerSW({
      immediate: false,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
    });
    setUpdateSWFn(() => updateSW);

    const onControllerChange = () => {
      // 僅在首頁閒置時允許自動重載，絕不砍斷播放與錄音
      setView((current) => {
        if (current.type === 'home') {
          window.location.reload();
        }
        return current;
      });
    };
    navigator.serviceWorker?.addEventListener('controllerchange', onControllerChange);
    return () => {
      navigator.serviceWorker?.removeEventListener('controllerchange', onControllerChange);
    };
  }, [platform.shouldBlockForStandalone, reloadRecordings]);

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  // Opus 盲點 1 防護：iOS / iPadOS Safari 非主畫面一律全頁攔截引導
  if (platform.shouldBlockForStandalone) {
    return <IOSInstallGate />;
  }

  // 檢查是否需要 7 天未備份提醒
  const needsBackupReminder = useMemo(() => {
    if (recordings.length === 0) return false;
    if (!settings.lastBackupAt) return true;
    const days = (Date.now() - settings.lastBackupAt) / (1000 * 60 * 60 * 24);
    return days >= BACKUP_REMINDER_DAYS;
  }, [recordings.length, settings.lastBackupAt]);

  const startStoryWithVoiceCheck = (story: StoryBook, mode: 'read' | 'sleep', preferDad: boolean) => {
    if (!preferDad) {
      setView(mode === 'read' ? { type: 'read', story, preferDadVoice: false } : { type: 'sleep', story, preferDadVoice: false });
      return;
    }
    const mainlineDone = story.sleepMainlineNodeIds.filter((nid) =>
      recordingsMap.has(`${story.id}::${nid}`)
    ).length;
    const total = story.sleepMainlineNodeIds.length;

    if (mainlineDone === 0) {
      setPartialConfirm({ story, mode, recorded: 0, total });
      return;
    }
    if (mainlineDone < total) {
      setPartialConfirm({ story, mode, recorded: mainlineDone, total });
      return;
    }
    setView(mode === 'read' ? { type: 'read', story, preferDadVoice: true } : { type: 'sleep', story, preferDadVoice: true });
  };

  const toggleCueEnabled = (cueId: string) => {
    const exists = settings.disabledDubCueIds.includes(cueId);
    const nextDisabled = exists
      ? settings.disabledDubCueIds.filter((id) => id !== cueId)
      : [...settings.disabledDubCueIds, cueId];
    updateSettings({ ...settings, disabledDubCueIds: nextDisabled });
  };

  if (view.type === 'read') {
    return (
      <StoryReader
        story={view.story}
        settings={settings}
        childDisplayName={childDisplayName}
        childNameTokens={childNameTokens}
        recordingsMap={recordingsMap}
        dubsMap={dubsMap}
        preferDadVoice={view.preferDadVoice}
        onToggleZhuyin={() => updateSettings({ ...settings, showZhuyin: !settings.showZhuyin })}
        onToggleUseChildDubs={() =>
          updateSettings({ ...settings, useChildDubs: !settings.useChildDubs })
        }
        onToggleCueEnabled={toggleCueEnabled}
        onOpenDubStudio={() => setView({ type: 'dubStudio' })}
        onExit={() => setView({ type: 'home' })}
      />
    );
  }

  if (view.type === 'dubStudio') {
    return (
      <CharacterDubStudio
        settings={settings}
        childDisplayName={childDisplayName}
        childNameTokens={childNameTokens}
        dubsMap={dubsMap}
        onDubsChanged={reloadRecordings}
        onToggleCueEnabled={toggleCueEnabled}
        onExit={() => setView({ type: 'home' })}
      />
    );
  }

  if (view.type === 'sleep') {
    return (
      <SleepPlayer
        story={view.story}
        preferDadVoice={view.preferDadVoice}
        recordingsMap={recordingsMap}
        onExit={() => setView({ type: 'home' })}
      />
    );
  }

  if (view.type === 'studio') {
    return (
      <RecordingStudio
        settings={settings}
        childNameTokens={childNameTokens}
        recordingsMap={recordingsMap}
        onRecordingsChanged={reloadRecordings}
        onFirstCompleteBackupPrompt={() =>
          updateSettings({ ...settings, firstCompletePromptShown: true })
        }
        onExit={() => setView({ type: 'home' })}
      />
    );
  }

  if (view.type === 'parent') {
    return (
      <ParentZone
        settings={settings}
        recordingCount={recordings.length}
        onUpdateSettings={updateSettings}
        onDataChanged={reloadRecordings}
        onOfflineStatusChanged={setOfflineReady}
        onExit={() => setView({ type: 'home' })}
      />
    );
  }

  const isNight = settings.nightMode;

  return (
    <div
      className={`min-h-screen transition-colors duration-500 pb-14 ${
        isNight ? 'bg-[#121a33] text-amber-50' : 'bg-[#fdf8f0] text-slate-800'
      }`}
    >
      {/* 頂部導覽 */}
      <header className="max-w-5xl mx-auto px-4 pt-5 pb-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-[#141c36] flex items-center justify-center shadow">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              {childDisplayName}的星光故事書
            </h1>
            <div className="flex items-center gap-2 text-xs opacity-75">
              <span>低刺激繪本・爸爸晚安聲音</span>
              {offlineReady && (
                <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  已可離線
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateSettings({ ...settings, nightMode: !settings.nightMode })}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition ${
              isNight
                ? 'bg-amber-300/20 text-amber-200 border border-amber-300/30'
                : 'bg-slate-800 text-amber-100'
            }`}
          >
            {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isNight ? '切換白天模式' : '夜間護眼深藍'}
          </button>

          <button
            type="button"
            onClick={() => setLockTarget('parent')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition ${
              isNight
                ? 'bg-white/10 hover:bg-white/15 text-amber-100'
                : 'bg-amber-100 hover:bg-amber-200 text-slate-700'
            }`}
          >
            <Settings className="w-4 h-4" />
            家長專區
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 space-y-6 pt-2">
        {/* SW 新版手動更新提示條（僅首頁顯示） */}
        {needRefresh && updateSWFn && (
          <div className="rounded-2xl bg-indigo-600 text-white px-4 py-3 flex items-center justify-between gap-3 flex-wrap shadow">
            <span className="text-xs font-medium">
              有新版本故事書可用（更新後需連網完成音檔下載才可離線）。
            </span>
            <button
              type="button"
              onClick={() => updateSWFn(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-300 text-[#141c36] text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              點此更新
            </button>
          </div>
        )}

        {/* 7 天備份提醒 */}
        {needsBackupReminder && (
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>已錄製 {recordings.length} 段爸爸聲音，建議到家長專區備份一次防遺失。</span>
            </div>
            <button
              type="button"
              onClick={() => setLockTarget('parent')}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-[#141c36] text-xs font-bold"
            >
              前往備份
            </button>
          </div>
        )}

        {/* 第一順位核心：爸爸夜班聲音陪伴快捷區 */}
        <section
          className={`rounded-3xl p-5 sm:p-6 border shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
            isNight
              ? 'bg-gradient-to-br from-[#1e294b] to-[#17203e] border-amber-200/20'
              : 'bg-gradient-to-br from-[#1e294b] to-[#263563] text-amber-50 border-indigo-900/20'
          }`}
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Moon className="w-4 h-4" />
              爸爸夜班專屬陪伴模式
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-amber-50">
              就算爸爸不在身邊，也能聽著爸爸的聲音入睡
            </h2>
            <p className="text-xs text-slate-300">
              單一連續音軌支援 iPad 鎖屏不中斷；或一鍵連播兩本晚安故事合輯（約 5 分鐘）。
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setView({ type: 'dubStudio' })}
              className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-[#141c36] font-bold text-sm transition shadow"
            >
              <Sparkles className="w-4 h-4" />
              {childDisplayName}角色配音室（{characterDubs.length}/{totalCharacterCues}）
            </button>
            <button
              type="button"
              onClick={() => setLockTarget('studio')}
              className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-300 hover:bg-amber-200 text-[#141c36] font-bold text-sm transition"
            >
              <Mic className="w-4 h-4" />
              爸爸 3 分鐘錄音室
            </button>
            <button
              type="button"
              onClick={() => setView({ type: 'sleep', story: null, preferDadVoice: false })}
              className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-amber-100 font-bold text-sm transition"
            >
              <Headphones className="w-4 h-4" />
              4 本晚安合輯連播
            </button>
          </div>
        </section>

        {/* 2 本 6 歲專屬故事書架 */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {STORIES.map((story) => {
            const mainlineCount = story.sleepMainlineNodeIds.filter((nid) =>
              recordingsMap.has(`${story.id}::${nid}`)
            ).length;
            const branchNodes = Object.values(story.nodes).filter((n) => !n.isMainline);
            const branchCount = branchNodes.filter((n) =>
              recordingsMap.has(`${story.id}::${n.nodeId}`)
            ).length;

            return (
              <div
                key={story.id}
                className={`rounded-3xl overflow-hidden border shadow-md flex flex-col ${
                  isNight
                    ? 'bg-[#1b2547] border-amber-200/15'
                    : 'bg-white border-amber-200/70'
                }`}
              >
                <div className="relative aspect-video bg-[#141c36]">
                  <img
                    src={assetUrl(story.coverArt)}
                    alt={story.id}
                    className={`w-full h-full object-cover ${isNight ? 'brightness-80' : ''}`}
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#141c36]/80 text-amber-200 text-xs font-bold backdrop-blur-sm">
                    {story.ageTag}
                  </span>
                  <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#141c36]/80 text-amber-100 text-[11px] backdrop-blur-sm">
                    爸爸已錄：睡前主線 {mainlineCount}/{story.sleepMainlineNodeIds.length} 頁
                    {branchNodes.length > 0 ? `（＋分支 ${branchCount}/${branchNodes.length} 頁）` : ''}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <ZhuyinText
                      tokens={story.titleTokens}
                      childNameTokens={childNameTokens}
                      showZhuyin={settings.showZhuyin}
                      size="sm"
                      className="font-bold"
                    />
                    <p className="text-xs opacity-70">{story.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        startStoryWithVoiceCheck(story, 'read', mainlineCount > 0)
                      }
                      className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#141c36] font-bold text-sm transition"
                    >
                      <BookOpen className="w-4 h-4" />
                      白天一起讀
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        startStoryWithVoiceCheck(story, 'sleep', mainlineCount > 0)
                      }
                      className={`flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl font-bold text-sm transition ${
                        isNight
                          ? 'bg-indigo-400/25 hover:bg-indigo-400/35 text-amber-100 border border-indigo-300/30'
                          : 'bg-[#1e294b] hover:bg-[#283766] text-amber-100'
                      }`}
                    >
                      <Moon className="w-4 h-4" />
                      睡覺純聽版
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* 輕量個人化：選一隻小精靈夥伴陪讀（完整線稿著色畫板留待 M1） */}
        <section
          className={`rounded-3xl p-5 border flex flex-col sm:flex-row items-center justify-between gap-5 ${
            isNight
              ? 'bg-[#1b2547] border-amber-200/15'
              : 'bg-white border-amber-200/70'
          }`}
        >
          <div className="flex items-center gap-4">
            <CompanionBadge
              type={settings.companionType}
              color={settings.companionColor}
              size={84}
            />
            <div className="space-y-1">
              <h3 className="font-bold text-base">選一隻陪妳聽故事的小精靈</h3>
              <p className="text-xs opacity-70">牠會出現在每一頁故事插畫的右下角陪妳冒險！</p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ ...settings, companionType: 'owl' })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    settings.companionType === 'owl'
                      ? 'bg-amber-400 text-[#141c36]'
                      : isNight
                        ? 'bg-white/10 text-slate-300'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  小雲朵貓頭鷹
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ ...settings, companionType: 'fox' })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    settings.companionType === 'fox'
                      ? 'bg-amber-400 text-[#141c36]'
                      : isNight
                        ? 'bg-white/10 text-slate-300'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  星光小狐狸
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {COMPANION_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.name}
                onClick={() => updateSettings({ ...settings, companionColor: c.hex })}
                style={{ backgroundColor: c.hex }}
                className={`w-9 h-9 rounded-full border-2 transition ${
                  settings.companionColor === c.hex
                    ? 'border-amber-400 scale-110 shadow-md'
                    : 'border-slate-400/40'
                }`}
              />
            ))}
          </div>
        </section>
      </main>

      {/* 家長鎖驗證彈窗 */}
      {lockTarget && (
        <ParentLockModal
          title={lockTarget === 'studio' ? '進入爸爸夜班錄音室' : '進入家長專區'}
          onUnlocked={() => {
            const target = lockTarget;
            setLockTarget(null);
            setView({ type: target });
          }}
          onCancel={() => setLockTarget(null)}
        />
      )}

      {/* 部分錄音確認彈窗（防睡前無預警聲音突變） */}
      {partialConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#1e294b] text-amber-50 border border-amber-200/25 rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-amber-200">
              {partialConfirm.recorded === 0
                ? '爸爸還沒錄這本故事'
                : `爸爸已錄主線 ${partialConfirm.recorded} / ${partialConfirm.total} 頁`}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {partialConfirm.recorded === 0
                ? '目前將使用小波精靈台灣國語朗讀。爸爸有空時只要 3 分鐘就能錄完主線 6 頁！'
                : '睡前混播爸爸與預製語音可能會讓孩子察覺聲音切換。請問今晚要怎麼播放？'}
            </p>
            <div className="space-y-2">
              {partialConfirm.recorded > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const { story, mode } = partialConfirm;
                    setPartialConfirm(null);
                    setView(
                      mode === 'read'
                        ? { type: 'read', story, preferDadVoice: true }
                        : { type: 'sleep', story, preferDadVoice: true }
                    );
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-300 text-[#141c36] font-bold text-sm"
                >
                  仍要播爸爸版（缺頁由小波精靈替補）
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const { story, mode } = partialConfirm;
                  setPartialConfirm(null);
                  setView(
                    mode === 'read'
                      ? { type: 'read', story, preferDadVoice: false }
                      : { type: 'sleep', story, preferDadVoice: false }
                  );
                }}
                className="w-full py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-amber-100 font-bold text-sm"
              >
                改播小波精靈完整版
              </button>
              <button
                type="button"
                onClick={() => setPartialConfirm(null)}
                className="w-full py-2 text-xs text-slate-400"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
