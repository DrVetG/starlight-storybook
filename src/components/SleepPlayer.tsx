import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Moon, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { SLEEP_ALL_AUDIO_PATH } from '../data/stories';
import { assetUrl } from '../lib/assetUrl';
import { withAudioVersion } from '../lib/audioCache';
import { buildMainlineSignature, mergeDadMainlineToWav } from '../lib/audioMerge';
import { getMergedSleepWav } from '../lib/db';
import { setIOSAudioSession } from '../lib/platform';
import type { RecordingRecord, StoryBook } from '../types';

interface SleepPlayerProps {
  /** null 表示「兩本合輯預製連續睡前檔 sleep-all.m4a」 */
  story: StoryBook | null;
  preferDadVoice: boolean;
  recordingsMap: Map<string, RecordingRecord>;
  onExit: () => void;
}

function getStoryPlainTitle(story: StoryBook | null): string {
  if (!story) return '全部晚安故事合輯（4 本連播）';
  const map: Record<string, string> = {
    'three-little-pigs': '三隻小豬與吹氣大冒險',
    'little-mermaid': '小美人魚的星光願望',
    'cloud-vet': '雲朵獸醫的星光診所',
    'starlight-train': '深夜燈塔與星光列車',
  };
  return map[story.id] || story.id;
}

export const SleepPlayer: React.FC<SleepPlayerProps> = ({
  story,
  preferDadVoice,
  recordingsMap,
  onExit,
}) => {
  const [status, setStatus] = useState<'preparing' | 'ready' | 'playing' | 'paused' | 'finished' | 'error'>('preparing');
  const [sourceLabel, setSourceLabel] = useState('');
  const [warning, setWarning] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [blackScreen, setBlackScreen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const releaseAudio = (clearMediaSession: boolean) => {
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
    if (clearMediaSession && 'mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'none';
    }
  };

  useEffect(() => {
    setIOSAudioSession('playback');
    let cancelled = false;

    async function prepareTrack() {
      setStatus('preparing');
      setWarning('');
      releaseAudio(false);

      const el = audioRef.current;
      if (!el) return;

      // 模式 A：全部合輯單一預製連續檔（零換檔鎖屏不斷音）
      if (!story) {
        el.src = withAudioVersion(SLEEP_ALL_AUDIO_PATH);
        setSourceLabel('4 本晚安合輯（單一連續檔，無互動干擾・鎖屏不斷音）');
        setStatus('ready');
        return;
      }

      // 模式 B：單本故事，若選擇爸爸聲音，優先取得或重建端上合併單一 WAV
      if (preferDadVoice) {
        const expectedSig = buildMainlineSignature(story, recordingsMap);
        const recordedCount = story.sleepMainlineNodeIds.filter((nid) =>
          recordingsMap.has(`${story.id}::${nid}`)
        ).length;

        if (recordedCount > 0) {
          try {
            let merged = await getMergedSleepWav(story.id);
            if (!merged || merged.sourceSignature !== expectedSig) {
              merged = await mergeDadMainlineToWav(story, recordingsMap);
            }
            if (cancelled) return;

            const blob = new Blob([merged.wavData], { type: 'audio/wav' });
            const url = URL.createObjectURL(blob);
            blobUrlRef.current = url;
            el.src = url;
            setSourceLabel(
              merged.fallbackNodeIds.length > 0
                ? `爸爸連續睡前版（其中 ${merged.fallbackNodeIds.length} 頁以預製語音替補）`
                : '爸爸專屬連續睡前版（單一連續音軌・鎖屏不斷音）'
            );
            if (merged.fallbackNodeIds.length > 0) {
              setWarning(`第 ${merged.fallbackNodeIds.join('、')} 頁尚未錄音或解碼異常，已自動用預製語音替補，維持不斷音。`);
            }
            setStatus('ready');
            return;
          } catch {
            if (cancelled) return;
            setWarning('爸爸合併音軌暫時無法建立，已自動切換為預製連續睡前版。');
          }
        }
      }

      // 模式 C：單本預製連續睡前 .m4a
      el.src = withAudioVersion(story.sleepFullAudio);
      setSourceLabel('小波精靈連續睡前版（單一連續音軌）');
      setStatus('ready');
    }

    prepareTrack();

    const onPageHide = () => releaseAudio(false);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', onPageHide);
      releaseAudio(true);
    };
  }, [story, preferDadVoice, recordingsMap]);

  // 設定 Media Session 鎖屏控制
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${getStoryPlainTitle(story)}（睡覺版）`,
      artist: preferDadVoice && story ? '爸爸的晚安聲音' : '星光故事書',
      album: '晚安睡前故事',
    });

    navigator.mediaSession.setActionHandler('play', () => {
      audioRef.current?.play().catch(() => {});
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      audioRef.current?.pause();
    });
  }, [story, preferDadVoice]);

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (status === 'playing') {
      el.pause();
      setStatus('paused');
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    } else {
      try {
        await el.play();
        setStatus('playing');
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      } catch {
        setStatus('error');
        setWarning('無法播放，請確認已連網或先到家長專區完成離線音檔下載。');
      }
    }
  };

  const handleReplay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setBlackScreen(false);
    el.currentTime = 0;
    try {
      await el.play();
      setStatus('playing');
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    } catch {
      setStatus('error');
    }
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  // 純黑底睡眠畫面（誠實說明：降低畫面亮度，建議配合 iPad 自動鎖定）
  if (blackScreen) {
    return (
      <div
        onClick={() => setBlackScreen(false)}
        className="fixed inset-0 z-50 bg-black text-slate-600 flex flex-col items-center justify-center p-8 select-none cursor-pointer"
      >
        <Moon className="w-8 h-8 mb-3 opacity-30" />
        <p className="text-sm opacity-45">
          {status === 'finished' ? '故事已播完，晚安好夢' : '黑底睡眠畫面・輕觸任意處返回'}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c1224] text-amber-50 flex flex-col">
      <audio
        ref={audioRef}
        playsInline
        preload="auto"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        onEnded={() => {
          // 播完即停進入黑底睡眠畫面，保留鎖屏 paused 狀態供半夜重播
          setStatus('finished');
          setBlackScreen(true);
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
        }}
        onError={() => {
          setStatus('error');
          setWarning('音檔載入失敗，請先確認是否已完成離線預載。');
        }}
      />

      <header className="px-4 py-4 flex items-center justify-between max-w-2xl w-full mx-auto">
        <button
          type="button"
          onClick={() => {
            releaseAudio(true);
            onExit();
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-sm text-amber-100"
        >
          <ArrowLeft className="w-4 h-4" />
          離開睡覺模式
        </button>

        <button
          type="button"
          onClick={() => setBlackScreen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-indigo-950/90 border border-indigo-400/20 text-xs text-indigo-200"
        >
          <Moon className="w-3.5 h-3.5" />
          黑底睡眠畫面
        </button>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-6 py-6 flex flex-col items-center justify-center text-center gap-6">
        <div className="w-48 h-48 rounded-full overflow-hidden border-2 border-amber-200/25 shadow-2xl relative">
          <img
            src={assetUrl(story ? story.coverArt : '/art/dream-harbor.jpg')}
            alt="晚安封面"
            className="w-full h-full object-cover brightness-75"
          />
          <div className="absolute inset-0 bg-indigo-950/35 flex items-center justify-center">
            <Sparkles className="w-10 h-10 text-amber-200/80 animate-gentle-float" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-amber-100">
            {getStoryPlainTitle(story)}
          </h1>
          <p className="text-xs text-amber-200/75">{sourceLabel || '正在準備連續睡前音軌...'}</p>
        </div>

        {warning && (
          <div className="w-full rounded-2xl bg-amber-500/15 border border-amber-300/30 p-3 text-xs text-amber-200">
            {warning}
          </div>
        )}

        {/* 進度條（支援拖曳 seek 驗證 206 Range） */}
        <div className="w-full space-y-2">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={Math.min(currentTime, duration || 100)}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (audioRef.current) {
                audioRef.current.currentTime = val;
                setCurrentTime(val);
              }
            }}
            className="w-full accent-amber-300"
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>{formatTime(currentTime)}</span>
            <span>{duration ? formatTime(duration) : '--:--'}</span>
          </div>
        </div>

        {/* 主控制按鈕 */}
        <div className="flex items-center gap-4">
          {status === 'finished' ? (
            <button
              type="button"
              onClick={handleReplay}
              className="flex items-center gap-2 px-7 py-4 rounded-full bg-amber-300 text-[#0c1224] font-bold text-lg shadow-lg"
            >
              <RotateCcw className="w-5 h-5" />
              再聽一次
            </button>
          ) : (
            <button
              type="button"
              disabled={status === 'preparing'}
              onClick={handleTogglePlay}
              className="w-20 h-20 rounded-full bg-amber-300 hover:bg-amber-200 disabled:opacity-40 text-[#0c1224] flex items-center justify-center shadow-xl transition active:scale-95"
              aria-label={status === 'playing' ? '暫停' : '播放'}
            >
              {status === 'playing' ? (
                <Pause className="w-9 h-9" />
              ) : (
                <Play className="w-9 h-9 ml-1" />
              )}
            </button>
          )}
        </div>

        <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
          播完後將自動停止並切換至黑底睡眠畫面。您可以直接按 iPad 電源鍵鎖定螢幕，讓孩子純聽聲音入睡。
        </p>
      </main>
    </div>
  );
};
