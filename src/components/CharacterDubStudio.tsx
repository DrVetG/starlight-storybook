import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Mic,
  Play,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { getAllCharacterCues } from '../data/stories';
import { withAudioVersion } from '../lib/audioCache';
import { deleteCharacterDub, saveCharacterDub } from '../lib/db';
import { pickRecorderMimeType, requestStoragePersistence, setIOSAudioSession } from '../lib/platform';
import type { AppSettings, CharacterDubRecord, RubyToken } from '../types';
import { ZhuyinText } from './ZhuyinText';

interface CharacterDubStudioProps {
  settings: AppSettings;
  childDisplayName: string;
  childNameTokens: RubyToken[];
  dubsMap: Map<string, CharacterDubRecord>;
  onDubsChanged: () => Promise<void>;
  onToggleCueEnabled: (cueId: string) => void;
  onExit: () => void;
}

/**
 * Cathy 小小配音員錄音室：
 * 讓 6 歲女兒自由幫經典童話裡的角色台詞配音（如豬大哥、大野狼、小美人魚、王子），
 * 並可隨時開關「播放時要不要用她的聲音取代該句台詞」。
 */
export const CharacterDubStudio: React.FC<CharacterDubStudioProps> = ({
  settings,
  childDisplayName,
  childNameTokens,
  dubsMap,
  onDubsChanged,
  onToggleCueEnabled,
  onExit,
}) => {
  const allCues = getAllCharacterCues();
  const [recordingCueId, setRecordingCueId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const cleanupAudio = useCallback(() => {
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
    setPlayingId(null);
  }, []);

  const teardownMic = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) {
        t.stop();
      }
      streamRef.current = null;
    }
    setRecordingCueId(null);
    setIOSAudioSession('playback');
  }, []);

  useEffect(() => {
    const onHide = () => {
      teardownMic();
      cleanupAudio();
    };
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      teardownMic();
      cleanupAudio();
    };
  }, [teardownMic, cleanupAudio]);

  const startDubbing = async (storyId: string, nodeId: string, cueId: string) => {
    cleanupAudio();
    setStatusMsg('');
    try {
      let stream = streamRef.current;
      const alive =
        stream &&
        stream.getAudioTracks().length > 0 &&
        stream.getAudioTracks().every((t) => t.readyState === 'live' && !t.muted);

      if (!alive) {
        teardownMic();
        setIOSAudioSession('play-and-record');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        streamRef.current = stream;
      }

      const mimeType = pickRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream!, { mimeType })
        : new MediaRecorder(stream!);

      chunksRef.current = [];
      startedAtRef.current = Date.now();
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const durationMs = Math.max(200, Date.now() - startedAtRef.current);
        const actualMime = recorder.mimeType || mimeType || 'audio/mp4';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        const data = await blob.arrayBuffer();

        await saveCharacterDub({
          cueId,
          storyId,
          nodeId,
          mimeType: actualMime,
          durationMs,
          updatedAt: Date.now(),
          data,
        });
        await requestStoragePersistence();
        await onDubsChanged();
        setRecordingCueId(null);
        setStatusMsg(`太棒了！${childDisplayName}的配音已存好，播故事時就會聽到囉！`);
      };

      recorder.start(500);
      setRecordingCueId(cueId);
    } catch {
      teardownMic();
      setStatusMsg('無法開啟麥克風，請確認瀏覽器已允許麥克風權限。');
    }
  };

  const stopDubbing = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const playDemoOrDub = async (id: string, dubRecord?: CharacterDubRecord, demoAudio?: string) => {
    cleanupAudio();
    const el = audioRef.current;
    if (!el) return;
    if (dubRecord) {
      const blob = new Blob([dubRecord.data], { type: dubRecord.mimeType || 'audio/mp4' });
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      el.src = url;
    } else if (demoAudio) {
      el.src = withAudioVersion(demoAudio);
    } else {
      return;
    }
    setPlayingId(id);
    try {
      await el.play();
    } catch {
      cleanupAudio();
    }
  };

  const handleDeleteDub = async (cueId: string) => {
    await deleteCharacterDub(cueId);
    await onDubsChanged();
    setStatusMsg('已刪除這句配音，播故事時會改用原版聲音。');
  };

  return (
    <div className="min-h-screen bg-[#1b2447] text-amber-50 pb-14">
      <audio ref={audioRef} playsInline onEnded={() => cleanupAudio()} />

      <header className="sticky top-0 z-20 bg-[#1b2447]/95 backdrop-blur border-b border-amber-200/15 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              teardownMic();
              cleanupAudio();
              onExit();
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-sm font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            回書架聽故事
          </button>
          <div className="flex items-center gap-2 text-amber-200 font-bold">
            <Sparkles className="w-5 h-5" />
            <span>{childDisplayName}的小小配音室</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-5">
        <div className="rounded-3xl bg-gradient-to-r from-amber-300/20 to-pink-400/15 border border-amber-300/30 p-5 space-y-1.5">
          <h1 className="text-lg font-extrabold text-amber-200">
            選一個喜歡的角色，念出這句台詞吧！
          </h1>
          <p className="text-xs text-slate-200 leading-relaxed">
            錄完之後，播放《三隻小豬》或《小美人魚》時，就會自動在該句切進{childDisplayName}的聲音喔！也可以隨時開關要不要取代。
          </p>
          {statusMsg && <p className="text-xs text-emerald-300 font-bold pt-1">{statusMsg}</p>}
        </div>

        <div className="space-y-4">
          {allCues.map(({ story, nodeId, cue }) => {
            const dub = dubsMap.get(cue.cueId);
            const isRec = recordingCueId === cue.cueId;
            const isEnabled = !settings.disabledDubCueIds.includes(cue.cueId);

            return (
              <div
                key={cue.cueId}
                className={`rounded-3xl p-5 border-2 space-y-4 transition ${
                  isRec
                    ? 'bg-rose-500/15 border-rose-400'
                    : dub
                      ? 'bg-[#232f5c] border-emerald-400/40'
                      : 'bg-[#212c54] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl">{cue.speakerEmoji || '🎙️'}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-amber-200 text-base">
                          {cue.speakerName}
                        </span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300">
                          {story.id === 'three-little-pigs' ? '三隻小豬' : '小美人魚'}
                        </span>
                      </div>
                      {dub ? (
                        <span className="text-xs text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已錄好（{(dub.durationMs / 1000).toFixed(1)} 秒）
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">還沒錄音・目前播原版</span>
                      )}
                    </div>
                  </div>

                  {dub && (
                    <button
                      type="button"
                      onClick={() => onToggleCueEnabled(cue.cueId)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                        isEnabled
                          ? 'bg-emerald-400 text-[#141c36] border-emerald-400'
                          : 'bg-white/10 text-slate-300 border-white/20'
                      }`}
                    >
                      {isEnabled ? `播故事用：${childDisplayName}的聲音 ✓` : '播故事用：原版配音'}
                    </button>
                  )}
                </div>

                {/* 大字台灣直排注音台詞卡 */}
                <div className="rounded-2xl bg-[#141c36]/80 p-4">
                  <ZhuyinText
                    tokens={cue.tokens}
                    childNameTokens={childNameTokens}
                    showZhuyin={settings.showZhuyin}
                    size="md"
                  />
                </div>

                {/* 大按鈕操作區（適合 6 歲點擊） */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={recordingCueId !== null}
                    onClick={() => playDemoOrDub(`demo-${cue.cueId}`, undefined, cue.audio)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-bold"
                  >
                    <Volume2 className="w-4 h-4 text-sky-300" />
                    {playingId === `demo-${cue.cueId}` ? '示範中...' : '聽原版示範'}
                  </button>

                  {isRec ? (
                    <button
                      type="button"
                      onClick={stopDubbing}
                      className="flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold animate-pulse"
                    >
                      <Square className="w-4 h-4" />
                      唸完了！停止錄音
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={recordingCueId !== null}
                      onClick={() => startDubbing(story.id, nodeId, cue.cueId)}
                      className="flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-amber-300 hover:bg-amber-200 disabled:opacity-40 text-[#141c36] text-sm font-bold shadow"
                    >
                      <Mic className="w-4 h-4" />
                      {dub ? '再錄一次' : '按這裡開始配音'}
                    </button>
                  )}

                  {dub && !isRec && (
                    <>
                      <button
                        type="button"
                        onClick={() => playDemoOrDub(`dub-${cue.cueId}`, dub)}
                        className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-emerald-400/20 hover:bg-emerald-400/30 text-emerald-200 text-xs font-bold"
                      >
                        <Play className="w-4 h-4" />
                        {playingId === `dub-${cue.cueId}` ? '播放中...' : '聽我的配音'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDub(cue.cueId)}
                        className="p-2.5 rounded-2xl bg-white/5 hover:bg-rose-500/30 text-slate-300 hover:text-rose-200"
                        title="刪除這句配音"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
