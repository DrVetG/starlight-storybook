import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { withAudioVersion } from '../lib/audioCache';
import { canDevicePlayMime, setIOSAudioSession } from '../lib/platform';
import type {
  AppSettings,
  CharacterDubRecord,
  RecordingRecord,
  RubyToken,
  StoryBook,
} from '../types';
import { InteractiveStage } from './InteractiveStage';
import { MicInteraction } from './MicInteraction';
import { ZhuyinText } from './ZhuyinText';

interface StoryReaderProps {
  story: StoryBook;
  settings: AppSettings;
  childDisplayName: string;
  childNameTokens: RubyToken[];
  recordingsMap: Map<string, RecordingRecord>;
  dubsMap: Map<string, CharacterDubRecord>;
  preferDadVoice: boolean;
  onToggleZhuyin: () => void;
  onToggleUseChildDubs: () => void;
  onToggleCueEnabled: (cueId: string) => void;
  onOpenDubStudio: () => void;
  onExit: () => void;
}

export const StoryReader: React.FC<StoryReaderProps> = ({
  story,
  settings,
  childDisplayName,
  childNameTokens,
  recordingsMap,
  dubsMap,
  preferDadVoice,
  onToggleZhuyin,
  onToggleUseChildDubs,
  onToggleCueEnabled,
  onOpenDubStudio,
  onExit,
}) => {
  const [history, setHistory] = useState<string[]>([story.startNodeId]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [activeCueIdx, setActiveCueIdx] = useState<number>(-1);
  const [voiceNotice, setVoiceNotice] = useState<string>('');
  const [audioError, setAudioError] = useState<string>('');
  const [blowProgress, setBlowProgress] = useState(0);
  const [clapCount, setClapCount] = useState(0);
  const [interactionDone, setInteractionDone] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const cueIdxRef = useRef<number>(-1);
  const autoPlayNextPageRef = useRef<boolean>(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const handleInteractionProgress = useCallback(
    (blow: number, claps: number, done: boolean) => {
      setBlowProgress(blow);
      setClapCount(claps);
      setInteractionDone(done);
    },
    []
  );

  const currentNodeId = history[history.length - 1];
  const node = story.nodes[currentNodeId];
  const dadRec = recordingsMap.get(`${story.id}::${currentNodeId}`);

  // 若此頁有分段 cues，且未強制播爸爸整頁錄音（或爸爸沒錄這頁），則走分段串播以支援 Cathy 角色台詞取代
  const useCueSequence = Boolean(node?.cues && node.cues.length > 0 && !(preferDadVoice && dadRec));
  const pageHasCharacterCue = Boolean(node?.cues?.some((c) => c.kind === 'character'));

  const cleanupAudio = useCallback(() => {
    clearAutoAdvanceTimer();
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    cueIdxRef.current = -1;
    setActiveCueIdx(-1);
    setIsPlaying(false);
  }, [clearAutoAdvanceTimer]);

  useEffect(() => {
    setIOSAudioSession('playback');
    const onPageHide = () => cleanupAudio();
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      cleanupAudio();
    };
  }, [cleanupAudio]);

  const loadCueAt = useCallback(
    async (index: number, autoPlay: boolean) => {
      if (!node?.cues || index < 0 || index >= node.cues.length) {
        cleanupAudio();
        return;
      }
      const el = audioRef.current;
      if (!el) return;

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }

      const cue = node.cues[index];
      const dub = cue.kind === 'character' ? dubsMap.get(cue.cueId) : undefined;
      const cueEnabled =
        settings.useChildDubs && !settings.disabledDubCueIds.includes(cue.cueId);

      if (dub && cueEnabled && (!dub.mimeType || canDevicePlayMime(dub.mimeType))) {
        const blob = new Blob([dub.data], { type: dub.mimeType || 'audio/mp4' });
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        el.src = url;
        setVoiceNotice(`🎙️ 正在播放 ${childDisplayName} 的「${cue.speakerName}」配音！`);
      } else {
        el.src = withAudioVersion(cue.audio);
        setVoiceNotice(
          cue.kind === 'character'
            ? `原版「${cue.speakerName}」配音`
            : '小波精靈台灣國語旁白'
        );
      }

      cueIdxRef.current = index;
      setActiveCueIdx(index);

      if (autoPlay) {
        try {
          await el.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
          setAudioError('無法播放音檔，請確認裝置未靜音或已下載離線音檔。');
        }
      }
    },
    [node, dubsMap, settings.useChildDubs, settings.disabledDubCueIds, childDisplayName, cleanupAudio]
  );

  // 換頁或開關變更時準備音檔
  useEffect(() => {
    cleanupAudio();
    setAudioError('');
    setBlowProgress(0);
    setClapCount(0);
    setInteractionDone(false);
    const el = audioRef.current;
    if (!el || !node) return;

    if (useCueSequence && node.cues) {
      const activeDubCount = node.cues.filter(
        (c) =>
          c.kind === 'character' &&
          dubsMap.has(c.cueId) &&
          settings.useChildDubs &&
          !settings.disabledDubCueIds.includes(c.cueId)
      ).length;
      setVoiceNotice(
        activeDubCount > 0
          ? `本頁已套用 ${childDisplayName} 的 ${activeDubCount} 句角色配音`
          : '點擊「念給我聽」依序朗讀（可幫角色錄製專屬配音）'
      );
      if (autoPlayNextPageRef.current) {
        autoPlayNextPageRef.current = false;
        loadCueAt(0, true);
      }
      return;
    }

    if (preferDadVoice && dadRec) {
      if (dadRec.mimeType && !canDevicePlayMime(dadRec.mimeType)) {
        setVoiceNotice('此裝置無法播放跨裝置錄音格式，改由小波精靈朗讀');
        el.src = withAudioVersion(node.audio);
      } else {
        const blob = new Blob([dadRec.data], { type: dadRec.mimeType || 'audio/mp4' });
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        el.src = url;
        setVoiceNotice(
          dadRec.nodeRev < node.rev
            ? '爸爸的聲音（文字曾微調，仍可安心聽）'
            : '正在使用爸爸的專屬聲音'
        );
      }
    } else {
      el.src = withAudioVersion(node.audio);
      setVoiceNotice(
        preferDadVoice && !dadRec
          ? '爸爸還沒錄這一段，先由小波精靈為妳朗讀'
          : '小波精靈台灣國語朗讀'
      );
    }

    if (autoPlayNextPageRef.current) {
      autoPlayNextPageRef.current = false;
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [
    currentNodeId,
    preferDadVoice,
    dadRec,
    node,
    useCueSequence,
    dubsMap,
    settings.useChildDubs,
    settings.disabledDubCueIds,
    childDisplayName,
    cleanupAudio,
    loadCueAt,
  ]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setAudioError('');

    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    if (useCueSequence && node?.cues) {
      const startIdx = cueIdxRef.current >= 0 && cueIdxRef.current < node.cues.length ? cueIdxRef.current : 0;
      await loadCueAt(startIdx, true);
      return;
    }

    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setAudioError('無法播放音檔，請確認裝置未靜音或已下載離線音檔。');
    }
  };

  const scheduleAutoNextPage = useCallback(
    (delayMs: number) => {
      clearAutoAdvanceTimer();
      if (!autoAdvance || !node?.nextNodeId || (node.choices && node.choices.length > 0)) {
        return;
      }
      const targetId = node.nextNodeId;
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoPlayNextPageRef.current = true;
        setHistory((prev) => [...prev, targetId]);
      }, delayMs);
    },
    [autoAdvance, node, clearAutoAdvanceTimer]
  );

  const handleAudioEnded = () => {
    if (useCueSequence && node?.cues) {
      const nextIdx = cueIdxRef.current + 1;
      if (nextIdx < node.cues.length) {
        loadCueAt(nextIdx, true);
        return;
      }
      cueIdxRef.current = -1;
      setActiveCueIdx(-1);
    }
    setIsPlaying(false);

    // 播完本頁後：若無待完成互動、無分支選擇、且有下一頁，1.2 秒後自動翻頁並繼續朗讀
    const waitingForInteraction = Boolean(node?.interaction && !interactionDone);
    if (!waitingForInteraction) {
      scheduleAutoNextPage(1200);
    }
  };

  // 吹氣／拍手互動過關後，停頓 1.6 秒讓 Cathy 欣賞過關動畫，接著自動翻下一頁並繼續朗讀
  const handleInteractionSuccess = useCallback(() => {
    scheduleAutoNextPage(1600);
  }, [scheduleAutoNextPage]);

  const goToNode = (nextId: string) => {
    cleanupAudio();
    setHistory((prev) => [...prev, nextId]);
  };

  const goBack = () => {
    if (history.length <= 1) return;
    cleanupAudio();
    setHistory((prev) => prev.slice(0, -1));
  };

  const restart = () => {
    cleanupAudio();
    setHistory([story.startNodeId]);
  };

  const isNight = settings.nightMode;

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-500 ${
        isNight ? 'bg-[#121a33] text-amber-50' : 'bg-[#fdf8f0] text-slate-800'
      }`}
    >
      <audio
        ref={audioRef}
        playsInline
        preload="auto"
        onEnded={handleAudioEnded}
        onError={() => {
          setIsPlaying(false);
          setAudioError('音檔載入失敗，請檢查連線或到家長專區重新下載離線音檔。');
        }}
      />

      {/* 頂部導覽列 */}
      <header className="px-4 py-3 flex items-center justify-between gap-2 flex-wrap max-w-4xl w-full mx-auto">
        <button
          type="button"
          onClick={() => {
            cleanupAudio();
            onExit();
          }}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition ${
            isNight
              ? 'bg-white/10 hover:bg-white/15 text-amber-100'
              : 'bg-amber-100/80 hover:bg-amber-200/80 text-slate-700'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          回書架
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setAutoAdvance((v) => !v)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold transition ${
              autoAdvance
                ? 'bg-sky-400 text-[#141c36]'
                : isNight
                  ? 'bg-white/10 text-slate-300'
                  : 'bg-slate-200 text-slate-600'
            }`}
          >
            {autoAdvance ? '自動翻頁：開' : '自動翻頁：關'}
          </button>
          {pageHasCharacterCue && (
            <button
              type="button"
              onClick={onToggleUseChildDubs}
              className={`flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-bold transition ${
                settings.useChildDubs
                  ? 'bg-emerald-400 text-[#141c36]'
                  : isNight
                    ? 'bg-white/10 text-slate-300'
                    : 'bg-slate-200 text-slate-600'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {childDisplayName}配音：{settings.useChildDubs ? '開' : '關'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleZhuyin}
            className={`px-3.5 py-2 rounded-full text-xs font-bold transition ${
              settings.showZhuyin
                ? 'bg-amber-400 text-[#141c36]'
                : isNight
                  ? 'bg-white/10 text-slate-300'
                  : 'bg-slate-200 text-slate-600'
            }`}
          >
            {settings.showZhuyin ? '注音：開' : '注音：關'}
          </button>
          <span
            className={`text-xs px-3 py-1.5 rounded-full ${
              isNight ? 'bg-white/10 text-slate-300' : 'bg-slate-200/70 text-slate-600'
            }`}
          >
            第 {history.length} 頁
          </span>
        </div>
      </header>

      {/* 繪本主舞台 */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 pb-10 flex flex-col gap-5">
        {/* 動態繪本舞台（含 Ken Burns 呼吸感、吹飛屋子、霧散、大野狼嚇跑、珍珠貝殼綻放） */}
        <InteractiveStage
          node={node}
          isNight={isNight}
          isPlaying={isPlaying}
          companionType={settings.companionType}
          companionColor={settings.companionColor}
          blowProgress={blowProgress}
          clapCount={clapCount}
          interactionDone={interactionDone}
        >
          <button
            type="button"
            onClick={togglePlay}
            className="absolute bottom-4 left-4 flex items-center gap-2 px-4 py-2.5 rounded-full bg-amber-300/95 hover:bg-amber-200 text-[#141c36] font-bold shadow-lg transition active:scale-95"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            <span>{isPlaying ? '暫停朗讀' : '念給我聽'}</span>
          </button>
        </InteractiveStage>

        {/* 聲源提示條 */}
        <div className="flex items-center justify-between text-xs px-1 flex-wrap gap-2">
          <div className="flex items-center gap-1.5 opacity-85">
            {preferDadVoice && dadRec ? (
              <Mic className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span>{voiceNotice}</span>
          </div>
          {audioError && <span className="text-rose-400 font-medium">{audioError}</span>}
        </div>

        {/* 故事卡片：有分段台詞時呈現氣泡與單句取代開關 */}
        {node.cues && node.cues.length > 0 ? (
          <div
            className={`rounded-3xl p-5 sm:p-7 shadow-md border space-y-4 ${
              isNight
                ? 'bg-[#1b2547] border-amber-200/15 text-amber-50'
                : 'bg-white border-amber-200/60 text-slate-800'
            }`}
          >
            {node.cues.map((cue, idx) => {
              const isActive = activeCueIdx === idx;
              const dub = cue.kind === 'character' ? dubsMap.get(cue.cueId) : undefined;
              const isCueUsingChild =
                Boolean(dub) &&
                settings.useChildDubs &&
                !settings.disabledDubCueIds.includes(cue.cueId);

              if (cue.kind === 'narrator') {
                return (
                  <div
                    key={cue.cueId}
                    className={`rounded-2xl p-2 transition ${
                      isActive ? 'bg-amber-300/15 ring-2 ring-amber-300/60' : ''
                    }`}
                  >
                    <ZhuyinText
                      tokens={cue.tokens}
                      childNameTokens={childNameTokens}
                      showZhuyin={settings.showZhuyin}
                      size="md"
                    />
                  </div>
                );
              }

              return (
                <div
                  key={cue.cueId}
                  className={`rounded-2xl p-4 border-2 space-y-2.5 transition ${
                    isActive
                      ? 'border-amber-400 bg-amber-300/15 shadow'
                      : isNight
                        ? 'border-indigo-300/30 bg-[#141c36]/75'
                        : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="text-xl">{cue.speakerEmoji || '🎙️'}</span>
                      <span className="text-amber-500">{cue.speakerName} 說：</span>
                    </div>

                    {dub ? (
                      <button
                        type="button"
                        onClick={() => onToggleCueEnabled(cue.cueId)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                          isCueUsingChild
                            ? 'bg-emerald-400 text-[#141c36]'
                            : isNight
                              ? 'bg-white/10 text-slate-300'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isCueUsingChild
                          ? `套用 ${childDisplayName} 配音 ✓（點此切原版）`
                          : `目前用原版（點此切 ${childDisplayName} 配音）`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          cleanupAudio();
                          onOpenDubStudio();
                        }}
                        className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-300/25 text-amber-500 hover:bg-amber-300/40"
                      >
                        + 讓 {childDisplayName} 幫這句配音
                      </button>
                    )}
                  </div>

                  <ZhuyinText
                    tokens={cue.tokens}
                    childNameTokens={childNameTokens}
                    showZhuyin={settings.showZhuyin}
                    size="md"
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className={`rounded-3xl p-6 sm:p-8 shadow-md border ${
              isNight
                ? 'bg-[#1b2547] border-amber-200/15 text-amber-50'
                : 'bg-white border-amber-200/60 text-slate-800'
            }`}
          >
            <ZhuyinText
              tokens={node.tokens}
              childNameTokens={childNameTokens}
              showZhuyin={settings.showZhuyin}
              size="md"
            />
          </div>
        )}

        {/* 吹氣／拍手麥克風互動區 */}
        {node.interaction && (
          <MicInteraction
            spec={node.interaction}
            isNight={isNight}
            onProgressChange={handleInteractionProgress}
            onSuccess={handleInteractionSuccess}
          />
        )}

        {/* 分支選擇區 或 結局區 */}
        {node.choices && node.choices.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm font-bold text-center text-amber-500">
              接下來想怎麼做呢？選一個你喜歡的方向：
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {node.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => goToNode(choice.nextNodeId)}
                  className={`p-4 rounded-2xl border-2 text-left flex items-center gap-3 transition active:scale-[0.98] ${
                    isNight
                      ? 'bg-[#22305c] border-amber-300/40 hover:border-amber-300 text-amber-50'
                      : 'bg-amber-50 border-amber-300/80 hover:bg-amber-100 text-slate-800'
                  }`}
                >
                  <span className="text-3xl shrink-0">{choice.emoji}</span>
                  <ZhuyinText
                    tokens={choice.label}
                    childNameTokens={childNameTokens}
                    showZhuyin={settings.showZhuyin}
                    size="sm"
                  />
                </button>
              ))}
            </div>
          </div>
        ) : node.isEnding ? (
          <div
            className={`rounded-3xl p-6 text-center space-y-4 border ${
              isNight
                ? 'bg-[#1e294b] border-amber-200/20'
                : 'bg-amber-50/80 border-amber-200'
            }`}
          >
            <p className="text-lg font-bold text-amber-400">✨ 這個溫馨故事結束囉 ✨</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={restart}
                className="flex items-center gap-2 px-5 py-3 rounded-full bg-amber-300 hover:bg-amber-200 text-[#141c36] font-bold transition"
              >
                <RotateCcw className="w-4 h-4" />
                再聽一次
              </button>
              <button
                type="button"
                onClick={() => {
                  cleanupAudio();
                  onExit();
                }}
                className={`px-5 py-3 rounded-full font-medium transition ${
                  isNight
                    ? 'bg-white/10 hover:bg-white/20 text-amber-100'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                回到書架
              </button>
            </div>
          </div>
        ) : null}

        {/* 底部上下頁 */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={goBack}
            disabled={history.length <= 1}
            className={`flex items-center gap-1.5 px-5 py-3 rounded-full font-medium transition disabled:opacity-30 ${
              isNight ? 'bg-white/10 text-amber-100' : 'bg-slate-200/80 text-slate-700'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
            上一頁
          </button>

          {node.nextNodeId && !node.choices && (
            <button
              type="button"
              onClick={() => goToNode(node.nextNodeId!)}
              className="flex items-center gap-1.5 px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-[#141c36] font-bold shadow transition active:scale-95"
            >
              下一頁
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
