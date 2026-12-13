import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Mic,
  Play,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { STORIES } from '../data/stories';
import { mergeDadMainlineToWav } from '../lib/audioMerge';
import { clearMergedSleepWav, moveRecordingToTrash, saveRecording } from '../lib/db';
import { pickRecorderMimeType, requestStoragePersistence, setIOSAudioSession } from '../lib/platform';
import type { AppSettings, RecordingRecord, RubyToken, StoryBook } from '../types';
import { ZhuyinText } from './ZhuyinText';

interface RecordingStudioProps {
  settings: AppSettings;
  childNameTokens: RubyToken[];
  recordingsMap: Map<string, RecordingRecord>;
  onRecordingsChanged: () => Promise<void>;
  onFirstCompleteBackupPrompt: () => void;
  onExit: () => void;
}

export const RecordingStudio: React.FC<RecordingStudioProps> = ({
  settings,
  childNameTokens,
  recordingsMap,
  onRecordingsChanged,
  onFirstCompleteBackupPrompt,
  onExit,
}) => {
  const [selectedStoryId, setSelectedStoryId] = useState(STORIES[0].id);
  const [recordingNodeId, setRecordingNodeId] = useState<string | null>(null);
  const [previewingNodeId, setPreviewingNodeId] = useState<string | null>(null);
  const [meterLevel, setMeterLevel] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [merging, setMerging] = useState(false);
  const [mergedErrorNodes, setMergedErrorNodes] = useState<string[]>([]);
  const [showFirstCompleteModal, setShowFirstCompleteModal] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const story: StoryBook = STORIES.find((s) => s.id === selectedStoryId) || STORIES[0];
  const mainlineNodes = story.sleepMainlineNodeIds.map((id) => story.nodes[id]);
  const branchNodes = Object.values(story.nodes).filter((n) => !n.isMainline);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setMeterLevel(0);
  }, []);

  const cleanupPreviewAudio = useCallback(() => {
    const el = previewAudioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewingNodeId(null);
  }, []);

  /**
   * Opus 盲點 2 嚴格生命週期清理：
   * 離開錄音室、切背景、pagehide 時必須：
   * 1. 停止 MediaRecorder 與所有 MediaStreamTrack
   * 2. disconnect 所有 AudioNode 並 close AudioContext
   * 3. 還原 iOS audioSession.type = 'playback'
   */
  const teardownMicSession = useCallback(() => {
    stopMeter();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // ignore
      }
      analyserRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.onended = null;
        track.onmute = null;
        track.stop();
      }
      streamRef.current = null;
    }
    setRecordingNodeId(null);
    setIOSAudioSession('playback');
  }, [stopMeter]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        teardownMicSession();
        cleanupPreviewAudio();
      }
    };
    const onPageHide = () => {
      teardownMicSession();
      cleanupPreviewAudio();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      teardownMicSession();
      cleanupPreviewAudio();
    };
  }, [teardownMicSession, cleanupPreviewAudio]);

  /**
   * 取得或驗證存活中的單一 MediaStream（每頁開錄前檢查 readyState === 'live' && !muted）
   */
  const ensureLiveStream = async (): Promise<MediaStream> => {
    const existing = streamRef.current;
    if (existing) {
      const tracks = existing.getAudioTracks();
      const alive = tracks.length > 0 && tracks.every((t) => t.readyState === 'live' && !t.muted);
      if (alive) return existing;
      teardownMicSession();
    }

    setIOSAudioSession('play-and-record');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    streamRef.current = stream;

    // 監聽來電或系統中斷事件
    for (const track of stream.getAudioTracks()) {
      track.onended = () => {
        setStatusMsg('麥克風連線已中斷（可能因來電或切換 App），請重新錄製本頁。');
        teardownMicSession();
      };
      track.onmute = () => {
        setStatusMsg('麥克風被系統暫時靜音，請確認後重錄本頁。');
      };
    }

    // 建立即時音量條 Analyser
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      audioCtxRef.current = ctx;
      sourceNodeRef.current = src;
      analyserRef.current = analyser;
    }

    return stream;
  };

  const startMeterLoop = () => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      setMeterLevel(Math.min(100, Math.round(rms * 350)));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const startRecordingNode = async (nodeId: string) => {
    cleanupPreviewAudio();
    setStatusMsg('');
    try {
      const stream = await ensureLiveStream();
      const mimeType = pickRecorderMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      chunksRef.current = [];
      startedAtRef.current = Date.now();
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stopMeter();
        const durationMs = Math.max(200, Date.now() - startedAtRef.current);
        const actualMime = recorder.mimeType || mimeType || 'audio/mp4';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        const arrayBuffer = await blob.arrayBuffer();
        const node = story.nodes[nodeId];

        const record: RecordingRecord = {
          key: `${story.id}::${nodeId}`,
          storyId: story.id,
          nodeId,
          nodeRev: node.rev,
          mimeType: actualMime,
          durationMs,
          updatedAt: Date.now(),
          data: arrayBuffer,
        };

        await saveRecording(record);
        await clearMergedSleepWav(story.id);
        await onRecordingsChanged();
        setRecordingNodeId(null);
        setStatusMsg(`已儲存「${nodeId}」（${(durationMs / 1000).toFixed(1)} 秒）`);

        // 檢查是否剛完成整本睡前主線（6 頁）
        const nextMap = new Map(recordingsMap);
        nextMap.set(record.key, record);
        const allMainlineDone = story.sleepMainlineNodeIds.every((id) =>
          nextMap.has(`${story.id}::${id}`)
        );
        if (allMainlineDone) {
          await requestStoragePersistence();
          await rebuildMergedWav(nextMap);
          if (!settings.firstCompletePromptShown) {
            setShowFirstCompleteModal(true);
            onFirstCompleteBackupPrompt();
          }
        }
      };

      // 啟用 timeslice=1000ms 分段收 chunk，降低中斷丟檔風險
      recorder.start(1000);
      setRecordingNodeId(nodeId);
      startMeterLoop();
    } catch {
      setStatusMsg('無法啟動麥克風，請確認已在 iPad 設定允許麥克風權限。');
      teardownMicSession();
    }
  };

  const stopRecordingNode = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const rebuildMergedWav = async (mapOverride?: Map<string, RecordingRecord>) => {
    setMerging(true);
    setMergedErrorNodes([]);
    try {
      const merged = await mergeDadMainlineToWav(story, mapOverride || recordingsMap);
      if (merged.fallbackNodeIds.length > 0) {
        setMergedErrorNodes(merged.fallbackNodeIds);
        setStatusMsg(
          `連續睡前音檔已建置（${merged.sampleRate}Hz，約 ${(merged.wavData.byteLength / 1024 / 1024).toFixed(1)} MB），但有 ${merged.fallbackNodeIds.length} 頁暫用預製語音替補。`
        );
      } else {
        setStatusMsg(
          `爸爸專屬連續睡前音檔已建置完成（${merged.sampleRate}Hz，共 ${Math.round(merged.durationSec)} 秒，鎖屏不斷音）！`
        );
      }
    } catch {
      setStatusMsg('合併連續睡前檔失敗，請確認已下載離線音檔或重錄異常頁面。');
    } finally {
      setMerging(false);
    }
  };

  const previewRecording = async (nodeId: string) => {
    const rec = recordingsMap.get(`${story.id}::${nodeId}`);
    if (!rec) return;
    cleanupPreviewAudio();
    const el = previewAudioRef.current;
    if (!el) return;
    const blob = new Blob([rec.data], { type: rec.mimeType || 'audio/mp4' });
    const url = URL.createObjectURL(blob);
    previewUrlRef.current = url;
    el.src = url;
    setPreviewingNodeId(nodeId);
    try {
      await el.play();
    } catch {
      setStatusMsg('試聽失敗，建議離開錄音室後再試或重錄本頁。');
      cleanupPreviewAudio();
    }
  };

  const handleMoveToTrash = async (nodeId: string) => {
    await moveRecordingToTrash(`${story.id}::${nodeId}`);
    await clearMergedSleepWav(story.id);
    await onRecordingsChanged();
    setStatusMsg(`已將「${nodeId}」移入隔離區（可至家長專區還原）。`);
  };

  const mainlineRecordedCount = story.sleepMainlineNodeIds.filter((id) =>
    recordingsMap.has(`${story.id}::${id}`)
  ).length;

  return (
    <div className="min-h-screen bg-[#141c36] text-amber-50 pb-12">
      <audio
        ref={previewAudioRef}
        playsInline
        onEnded={() => cleanupPreviewAudio()}
      />

      <header className="sticky top-0 z-20 bg-[#141c36]/95 backdrop-blur border-b border-amber-200/15 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              teardownMicSession();
              cleanupPreviewAudio();
              onExit();
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            完成並釋放麥克風
          </button>
          <div className="text-right">
            <h1 className="text-base font-bold text-amber-200">爸爸夜班錄音室</h1>
            <p className="text-[11px] text-slate-300">
              睡前主線 {mainlineRecordedCount} / {story.sleepMainlineNodeIds.length} 頁
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-6">
        {/* 故事切換頁籤 */}
        <div className="flex flex-wrap gap-2">
          {STORIES.map((s) => {
            const count = s.sleepMainlineNodeIds.filter((id) =>
              recordingsMap.has(`${s.id}::${id}`)
            ).length;
            const active = s.id === story.id;
            return (
              <button
                key={s.id}
                type="button"
                disabled={recordingNodeId !== null}
                onClick={() => setSelectedStoryId(s.id)}
                className={`px-4 py-2.5 rounded-2xl text-sm font-bold border transition ${
                  active
                    ? 'bg-amber-300 text-[#141c36] border-amber-300'
                    : 'bg-[#1e294b] text-amber-100 border-amber-200/15 hover:border-amber-200/40'
                }`}
              >
                {s.id === 'three-little-pigs'
                  ? '三隻小豬'
                  : s.id === 'little-mermaid'
                    ? '小美人魚'
                    : s.id === 'cloud-vet'
                      ? '雲朵獸醫診所'
                      : '深夜燈塔列車'}
                （主線 {count}/{s.sleepMainlineNodeIds.length}）
              </button>
            );
          })}
        </div>

        {/* 即時音量條與狀態提示 */}
        <div className="rounded-2xl bg-[#1e294b] border border-amber-200/20 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-amber-200 font-semibold">
              {recordingNodeId ? `🔴 正在錄製 ${recordingNodeId}（可直接喊女兒的名字）` : '單一 Session 連續錄音：錄完 6 頁只要約 3 分鐘'}
            </span>
            {mainlineRecordedCount > 0 && (
              <button
                type="button"
                disabled={merging || recordingNodeId !== null}
                onClick={() => rebuildMergedWav()}
                className="px-3 py-1.5 rounded-xl bg-amber-300/20 hover:bg-amber-300/30 text-amber-200 font-bold disabled:opacity-40"
              >
                {merging ? '合併睡前音軌中...' : '手動重建連續睡前檔'}
              </button>
            )}
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#141c36] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-400 transition-all duration-75"
              style={{ width: `${meterLevel}%` }}
            />
          </div>

          {statusMsg && <p className="text-xs text-amber-200/90">{statusMsg}</p>}
        </div>

        {/* 第一區：睡前主線 6 頁（必錄，約 3 分鐘） */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-amber-200">
              一、睡前主線（6 頁・錄完即可開啟鎖屏連續睡前模式）
            </h2>
          </div>

          <div className="space-y-3">
            {mainlineNodes.map((node, idx) => {
              const rec = recordingsMap.get(`${story.id}::${node.nodeId}`);
              const isRec = recordingNodeId === node.nodeId;
              const isOutdated = rec && rec.nodeRev < node.rev;
              const isFallbackErr = mergedErrorNodes.includes(node.nodeId);

              return (
                <div
                  key={node.nodeId}
                  className={`rounded-2xl p-4 border space-y-3 ${
                    isFallbackErr
                      ? 'bg-rose-950/40 border-rose-400/50'
                      : isRec
                        ? 'bg-amber-400/15 border-amber-300'
                        : 'bg-[#1e294b] border-amber-200/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-300/20 text-amber-200 font-bold">
                        主線第 {idx + 1} 頁
                      </span>
                      {rec ? (
                        <span className="flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已錄（{(rec.durationMs / 1000).toFixed(1)}s）
                        </span>
                      ) : (
                        <span className="text-slate-400">尚未錄音</span>
                      )}
                      {isOutdated && (
                        <span className="text-amber-300 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          文字已更新，建議重錄
                        </span>
                      )}
                      {isFallbackErr && (
                        <span className="text-rose-300 font-bold">解碼異常，建議重錄此頁</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {rec && !isRec && (
                        <>
                          <button
                            type="button"
                            onClick={() => previewRecording(node.nodeId)}
                            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs flex items-center gap-1"
                          >
                            <Play className="w-3.5 h-3.5" />
                            {previewingNodeId === node.nodeId ? '播放中' : '試聽'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveToTrash(node.nodeId)}
                            className="p-1.5 rounded-xl bg-white/5 hover:bg-rose-500/30 text-slate-300 hover:text-rose-200"
                            title="移入隔離區"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      {isRec ? (
                        <button
                          type="button"
                          onClick={stopRecordingNode}
                          className="px-4 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5"
                        >
                          <Square className="w-3.5 h-3.5" />
                          停止並儲存
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={recordingNodeId !== null}
                          onClick={() => startRecordingNode(node.nodeId)}
                          className="px-4 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 disabled:opacity-40 text-[#141c36] text-xs font-bold flex items-center gap-1.5"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          {rec ? '重錄' : '開始錄這頁'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#141c36]/80 rounded-xl p-3.5">
                    <ZhuyinText
                      tokens={node.tokens}
                      childNameTokens={childNameTokens}
                      showZhuyin={false}
                      size="sm"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 第二區：分支彩蛋（選配） */}
        {branchNodes.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="text-sm font-bold text-slate-300">
              二、白天分支彩蛋（選配錄音・未錄時自動由小波精靈接手）
            </h2>
            <div className="space-y-3">
              {branchNodes.map((node, idx) => {
                const rec = recordingsMap.get(`${story.id}::${node.nodeId}`);
                const isRec = recordingNodeId === node.nodeId;
                return (
                  <div
                    key={node.nodeId}
                    className="rounded-2xl p-4 bg-[#192342] border border-white/10 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-400/20 text-indigo-200 font-bold">
                          分支彩蛋 {idx + 1}
                        </span>
                        {rec ? (
                          <span className="text-emerald-300">已錄（{(rec.durationMs / 1000).toFixed(1)}s）</span>
                        ) : (
                          <span className="text-slate-400">選配・未錄</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {rec && !isRec && (
                          <button
                            type="button"
                            onClick={() => previewRecording(node.nodeId)}
                            className="px-3 py-1.5 rounded-xl bg-white/10 text-xs flex items-center gap-1"
                          >
                            <Play className="w-3.5 h-3.5" />
                            試聽
                          </button>
                        )}
                        {isRec ? (
                          <button
                            type="button"
                            onClick={stopRecordingNode}
                            className="px-4 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5"
                          >
                            <Square className="w-3.5 h-3.5" />
                            停止
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={recordingNodeId !== null}
                            onClick={() => startRecordingNode(node.nodeId)}
                            className="px-4 py-1.5 rounded-xl bg-indigo-300 hover:bg-indigo-200 disabled:opacity-40 text-[#141c36] text-xs font-bold flex items-center gap-1.5"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            {rec ? '重錄' : '錄製彩蛋'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="bg-[#141c36]/60 rounded-xl p-3">
                      <ZhuyinText
                        tokens={node.tokens}
                        childNameTokens={childNameTokens}
                        showZhuyin={false}
                        size="sm"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* 首本主線錄完即時備份提醒（僅在家長錄音室觸發，關掉仍回落 7 天提醒） */}
      {showFirstCompleteModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#1e294b] border border-amber-300/40 rounded-3xl p-6 space-y-4 text-center">
            <ShieldCheck className="w-12 h-12 text-amber-300 mx-auto" />
            <h3 className="text-lg font-bold text-amber-100">第一本爸爸主線錄完囉！</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              爸爸的聲音只存在這台裝置裡。建議現在就到「家長專區 → 安全備份」存一份到 iCloud 檔案，防止意外清除。
            </p>
            <button
              type="button"
              onClick={() => setShowFirstCompleteModal(false)}
              className="w-full py-3 rounded-xl bg-amber-300 text-[#141c36] font-bold text-sm"
            >
              知道了，稍後去備份
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
