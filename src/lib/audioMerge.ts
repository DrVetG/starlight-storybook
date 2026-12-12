import type { ChapterMark, MergedSleepWav, RecordingRecord, StoryBook } from '../types';
import { withAudioVersion } from './audioCache';
import { saveMergedSleepWav } from './db';

const PAUSE_BETWEEN_PAGES_SEC = 0.85;
const PREFERRED_SAMPLE_RATES = [16000, 22050, 44100];

function mixToMono(buffer: AudioBuffer): Float32Array {
  const length = buffer.length;
  const mono = new Float32Array(length);
  const channels = buffer.numberOfChannels;
  for (let ch = 0; ch < channels; ch += 1) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      mono[i] += data[i] / channels;
    }
  }
  return mono;
}

/** 手動線性重取樣兜底（當 Safari OfflineAudioContext 不接受目標取樣率時） */
function linearResampleMono(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return input;
  const ratio = fromRate / toRate;
  const outLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLength);
  for (let i = 0; i < outLength; i += 1) {
    const srcIdx = i * ratio;
    const i0 = Math.floor(srcIdx);
    const i1 = Math.min(i0 + 1, input.length - 1);
    const frac = srcIdx - i0;
    out[i] = input[i0] * (1 - frac) + input[i1] * frac;
  }
  return out;
}

async function resampleMonoBuffer(buffer: AudioBuffer, targetRate: number): Promise<Float32Array> {
  if (buffer.sampleRate === targetRate) {
    return mixToMono(buffer);
  }
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;

  if (OfflineCtx) {
    try {
      const length = Math.max(1, Math.ceil(buffer.duration * targetRate));
      const offline = new OfflineCtx(1, length, targetRate);
      const src = offline.createBufferSource();
      src.buffer = buffer;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      return new Float32Array(rendered.getChannelData(0));
    } catch {
      // 降級為手動線性重取樣
    }
  }
  return linearResampleMono(mixToMono(buffer), buffer.sampleRate, targetRate);
}

function pickSupportedSampleRate(): number {
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!OfflineCtx) return 16000;
  for (const rate of PREFERRED_SAMPLE_RATES) {
    try {
      // 探測瀏覽器是否接受此取樣率
      new OfflineCtx(1, rate, rate);
      return rate;
    } catch {
      continue;
    }
  }
  return 16000;
}

function encodeMonoPcm16Wav(chunks: Float32Array[], sampleRate: number): ArrayBuffer {
  const totalSamples = chunks.reduce((sum, c) => sum + c.length, 0);
  const dataBytes = totalSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.length; i += 1) {
      const s = Math.max(-1, Math.min(1, chunk[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return buffer;
}

export function buildMainlineSignature(
  story: StoryBook,
  recordingsMap: Map<string, RecordingRecord>
): string {
  return story.sleepMainlineNodeIds
    .map((nodeId) => {
      const rec = recordingsMap.get(`${story.id}::${nodeId}`);
      return rec ? `${nodeId}:${rec.updatedAt}` : `${nodeId}:missing`;
    })
    .join('|');
}

/**
 * 端上逐頁解碼串接爸爸主線錄音為單一連續 WAV（16kHz 階梯 fallback）：
 * - 逐頁解碼 → 轉單聲道重取樣 → 釋放 AudioBuffer，避免 iPad 記憶體峰值過高
 * - 若單頁解碼失敗，優先以同頁預製 .m4a 替補進合併序列並記錄 fallbackNodeIds，維持單一連續鎖屏檔
 */
export async function mergeDadMainlineToWav(
  story: StoryBook,
  recordingsMap: Map<string, RecordingRecord>
): Promise<MergedSleepWav> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('此裝置不支援 Web Audio API');
  }

  const targetRate = pickSupportedSampleRate();
  const pauseSamples = Math.round(PAUSE_BETWEEN_PAGES_SEC * targetRate);
  const pauseSilence = new Float32Array(pauseSamples);

  const decodeCtx = new AudioCtx();
  const pcmChunks: Float32Array[] = [];
  const chapters: ChapterMark[] = [];
  const fallbackNodeIds: string[] = [];
  let cursorSamples = 0;

  try {
    for (let idx = 0; idx < story.sleepMainlineNodeIds.length; idx += 1) {
      const nodeId = story.sleepMainlineNodeIds[idx];
      const node = story.nodes[nodeId];
      const rec = recordingsMap.get(`${story.id}::${nodeId}`);
      let decoded: AudioBuffer | null = null;
      let usedFallback = false;

      if (rec) {
        try {
          decoded = await decodeCtx.decodeAudioData(rec.data.slice(0));
        } catch {
          decoded = null;
        }
      }

      // 頁級替補：爸爸該頁缺錄或解碼失敗時，抓取同頁預製 .m4a 補位
      if (!decoded) {
        usedFallback = true;
        fallbackNodeIds.push(nodeId);
        const resp = await fetch(withAudioVersion(node.audio));
        if (!resp.ok) {
          throw new Error(`無法載入替補音檔：${node.audio}`);
        }
        const arr = await resp.arrayBuffer();
        decoded = await decodeCtx.decodeAudioData(arr);
      }

      const mono = await resampleMonoBuffer(decoded, targetRate);
      const startSec = cursorSamples / targetRate;
      pcmChunks.push(mono);
      cursorSamples += mono.length;
      const endSec = cursorSamples / targetRate;

      chapters.push({ nodeId, startSec, endSec, usedFallback });

      if (idx < story.sleepMainlineNodeIds.length - 1) {
        pcmChunks.push(pauseSilence);
        cursorSamples += pauseSilence.length;
      }
    }
  } finally {
    await decodeCtx.close().catch(() => {});
  }

  const wavData = encodeMonoPcm16Wav(pcmChunks, targetRate);
  const entry: MergedSleepWav = {
    storyId: story.id,
    sourceSignature: buildMainlineSignature(story, recordingsMap),
    sampleRate: targetRate,
    durationSec: cursorSamples / targetRate,
    chapters,
    fallbackNodeIds,
    createdAt: Date.now(),
    wavData,
  };

  await saveMergedSleepWav(entry);
  return entry;
}
