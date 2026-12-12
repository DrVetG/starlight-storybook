import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Hand, Mic, Sparkles, Wind } from 'lucide-react';
import { setIOSAudioSession } from '../lib/platform';
import type { MicInteractionSpec } from '../types';

interface MicInteractionProps {
  spec: MicInteractionSpec;
  isNight: boolean;
  onProgressChange?: (blowProgress: number, clapCount: number, completed: boolean) => void;
  onSuccess?: () => void;
}

/**
 * 麥克風吹氣（持續音量累積）與拍手（短促峰值計數）互動元件：
 * - 內建大顆觸控備案按鈕，未授權麥克風或安靜環境絕不卡關
 * - 過關、關閉或離開頁面一律徹底釋放 MediaStream + AudioContext 並還原 iOS audioSession='playback'
 */
export const MicInteraction: React.FC<MicInteractionProps> = ({
  spec,
  isNight,
  onProgressChange,
  onSuccess,
}) => {
  const [listening, setListening] = useState(false);
  const [progress, setProgress] = useState(0); // 0..100 for blow
  const [clapCount, setClapCount] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const targetCount = spec.targetCount || 3;

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastClapAtRef = useRef<number>(0);

  const cleanupMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (srcRef.current) {
      try {
        srcRef.current.disconnect();
      } catch {
        // ignore
      }
      srcRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // ignore
      }
      analyserRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) {
        t.stop();
      }
      streamRef.current = null;
    }
    setListening(false);
    setIOSAudioSession('playback');
  }, []);

  // 每次進度變化即時同步給繪本動態舞台
  useEffect(() => {
    onProgressChange?.(progress, clapCount, completed);
  }, [progress, clapCount, completed, onProgressChange]);

  // 切換到新頁面互動時重置狀態
  useEffect(() => {
    cleanupMic();
    setProgress(0);
    setClapCount(0);
    setCompleted(false);
    setErrorMsg('');
  }, [spec.promptText, cleanupMic]);

  useEffect(() => {
    const onHide = () => cleanupMic();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      cleanupMic();
    };
  }, [cleanupMic]);

  const finishInteraction = useCallback(() => {
    cleanupMic();
    setCompleted(true);
    setProgress(100);
    setClapCount(targetCount);
    onSuccess?.();
  }, [cleanupMic, onSuccess, targetCount]);

  const startMic = async () => {
    setErrorMsg('');
    try {
      setIOSAudioSession('play-and-record');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);

      ctxRef.current = ctx;
      srcRef.current = src;
      analyserRef.current = analyser;
      setListening(true);

      const timeData = new Uint8Array(analyser.fftSize);
      let blowScore = 0;
      let claps = 0;

      const loop = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(timeData);
        let sumSq = 0;
        let peak = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const v = Math.abs((timeData[i] - 128) / 128);
          sumSq += v * v;
          if (v > peak) peak = v;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        if (spec.type === 'blow') {
          if (rms > 0.055) {
            blowScore = Math.min(100, blowScore + 2.4);
          } else {
            blowScore = Math.max(0, blowScore - 0.6);
          }
          setProgress(Math.round(blowScore));
          if (blowScore >= 100) {
            finishInteraction();
            return;
          }
        } else {
          // clap：瞬時高振幅脈衝 + 280ms 防抖
          const now = Date.now();
          if (peak > 0.32 && now - lastClapAtRef.current > 280) {
            lastClapAtRef.current = now;
            claps += 1;
            setClapCount(claps);
            if (claps >= targetCount) {
              finishInteraction();
              return;
            }
          }
        }

        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      cleanupMic();
      setErrorMsg('無法開啟麥克風，請改用下方大按鈕一起玩！');
    }
  };

  const handleManualAction = () => {
    if (completed) return;
    if (spec.type === 'blow') {
      setProgress((prev) => {
        const next = Math.min(100, prev + 35);
        if (next >= 100) {
          setTimeout(finishInteraction, 80);
        }
        return next;
      });
    } else {
      setClapCount((prev) => {
        const next = prev + 1;
        if (next >= targetCount) {
          setTimeout(finishInteraction, 80);
        }
        return next;
      });
    }
  };

  if (completed) {
    return (
      <div className="rounded-3xl p-5 bg-emerald-500/20 border-2 border-emerald-400/50 text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold text-base">
          <Sparkles className="w-5 h-5" />
          <span>互動成功！</span>
        </div>
        <p className="text-sm font-medium">{spec.successText}</p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl p-5 border-2 space-y-4 ${
        isNight
          ? 'bg-indigo-950/60 border-amber-300/40 text-amber-50'
          : 'bg-amber-50 border-amber-300 text-slate-800'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-2xl bg-amber-400 text-[#141c36] flex items-center justify-center shrink-0">
          {spec.type === 'blow' ? <Wind className="w-5 h-5" /> : <Hand className="w-5 h-5" />}
        </div>
        <div>
          <p className="text-xs font-bold text-amber-500">
            {spec.type === 'blow' ? '吹氣魔法互動' : '拍手魔法互動'}
          </p>
          <p className="text-sm font-bold">{spec.promptText}</p>
        </div>
      </div>

      {/* 進度條或拍手點點 */}
      {spec.type === 'blow' ? (
        <div className="space-y-1">
          <div className="w-full h-3.5 rounded-full bg-black/20 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-right opacity-75">風力：{progress}%</p>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3 py-1">
          {Array.from({ length: targetCount }).map((_, idx) => (
            <div
              key={idx}
              className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold border-2 transition ${
                idx < clapCount
                  ? 'bg-amber-400 border-amber-300 text-[#141c36] scale-110'
                  : 'bg-black/15 border-amber-300/40 opacity-50'
              }`}
            >
              👏
            </div>
          ))}
        </div>
      )}

      {errorMsg && <p className="text-xs text-rose-400 text-center">{errorMsg}</p>}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {!listening ? (
          <button
            type="button"
            onClick={startMic}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#141c36] font-bold text-sm shadow transition active:scale-95"
          >
            <Mic className="w-4 h-4" />
            開啟麥克風開始{spec.type === 'blow' ? '吹氣' : '拍手'}
          </button>
        ) : (
          <button
            type="button"
            onClick={cleanupMic}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-rose-500 text-white font-bold text-sm animate-pulse"
          >
            <Mic className="w-4 h-4" />
            正在感應中...（點此停止）
          </button>
        )}

        <button
          type="button"
          onClick={handleManualAction}
          className={`px-4 py-3 rounded-2xl text-xs font-bold border transition active:scale-95 ${
            isNight
              ? 'bg-white/10 border-white/20 text-amber-100'
              : 'bg-white border-amber-300 text-slate-700'
          }`}
        >
          {spec.type === 'blow' ? '💨 或點這裡吹風' : '👏 或點這裡拍手'}
        </button>
      </div>
    </div>
  );
};
