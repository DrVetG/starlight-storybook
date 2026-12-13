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
 * 麥克風吹氣與拍手互動元件（已針對 iPadOS Safari 修復）：
 * - 明確呼叫 await ctx.resume()，解決 iOS Safari AudioContext 預設 suspended 導致讀值為 0
 * - 開啟 autoGainControl + 調降靈敏度門檻 + 顯示即時收音音量條，讓使用者一眼確認麥克風有收到聲音
 * - 內建大顆觸控備案按鈕；過關或離頁徹底釋放軌道與 AudioContext 並還原 audioSession='playback'
 */
export const MicInteraction: React.FC<MicInteractionProps> = ({
  spec,
  isNight,
  onProgressChange,
  onSuccess,
}) => {
  const [listening, setListening] = useState(false);
  const [liveMicLevel, setLiveMicLevel] = useState(0); // 0..100 即時收音指示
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
    setLiveMicLevel(0);
    setIOSAudioSession('playback');
  }, []);

  useEffect(() => {
    onProgressChange?.(progress, clapCount, completed);
  }, [progress, clapCount, completed, onProgressChange]);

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
      // 必須在使用者點擊手勢內同步建立並 resume AudioContext（iOS Safari 鐵律）
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      setIOSAudioSession('play-and-record');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      streamRef.current = stream;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.25;
      src.connect(analyser);

      ctxRef.current = ctx;
      srcRef.current = src;
      analyserRef.current = analyser;
      setListening(true);

      const timeData = new Uint8Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      let blowScore = 0;
      let claps = 0;

      const loop = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(timeData);
        analyserRef.current.getByteFrequencyData(freqData);

        let sumSq = 0;
        let peak = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const v = Math.abs((timeData[i] - 128) / 128);
          sumSq += v * v;
          if (v > peak) peak = v;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        // 計算低頻能量（吹氣聲大多集中在低頻前 24 個 bin）
        let lowFreqSum = 0;
        const lowBins = Math.min(24, freqData.length);
        for (let i = 1; i < lowBins; i += 1) {
          lowFreqSum += freqData[i];
        }
        const lowFreqAvg = lowFreqSum / (lowBins - 1) / 255;

        const visualLevel = Math.min(100, Math.round(Math.max(rms * 500, lowFreqAvg * 140)));
        setLiveMicLevel(visualLevel);

        if (spec.type === 'blow') {
          // 針對 iPad 距離 20-30cm 吹氣最佳化：RMS > 0.016 或低頻氣流 > 0.14 即累積風力
          if (rms > 0.016 || lowFreqAvg > 0.14) {
            const boost = Math.min(5.5, 2.2 + rms * 45 + lowFreqAvg * 6);
            blowScore = Math.min(100, blowScore + boost);
          } else {
            blowScore = Math.max(0, blowScore - 0.35);
          }
          setProgress(Math.round(blowScore));
          if (blowScore >= 100) {
            finishInteraction();
            return;
          }
        } else {
          // clap：調降 iPad 拍手門檻（peak > 0.15 或 rms > 0.045）+ 260ms 防抖
          const now = Date.now();
          if ((peak > 0.15 || rms > 0.045) && now - lastClapAtRef.current > 260) {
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

      {/* 即時麥克風收音指示條（讓使用者確認 iPad 真的有收到聲音） */}
      {listening && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] opacity-75">
            <span>🎙️ 麥克風即時收音音量</span>
            <span>{liveMicLevel > 8 ? '有收到聲音！' : '請靠近一點吹氣或拍手'}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-black/20 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-75"
              style={{ width: `${liveMicLevel}%` }}
            />
          </div>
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
