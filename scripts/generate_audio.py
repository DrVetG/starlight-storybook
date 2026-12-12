#!/usr/bin/env python3
"""
使用微軟台灣神經網路多角色語音（Edge Neural TTS）重製全部 51 個故事音檔：
- 旁白 / 小美人魚：zh-TW-HsiaoChenNeural（溫柔台灣女聲）
- 三隻小豬兄弟：zh-TW-HsiaoYuNeural（活潑輕快台灣女聲）
- 大野狼：zh-TW-YunJheNeural（低沉台灣男聲 -10Hz）
- 溫柔王子：zh-TW-YunJheNeural（柔和台灣男聲）
- 睡前連續版：zh-TW-HsiaoChenNeural（-10% 舒緩語速）
並經 macOS afconvert 統一轉為 64kbps AAC .m4a，確保 iOS Safari Range 206 與離線播放 100% 相容。
"""
import asyncio
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"
FORCE = "--force" in sys.argv

export_cmd = [
    "npx",
    "tsx",
    "-e",
    "import { STORIES, SLEEP_ALL_AUDIO_PATH } from './src/data/stories.ts'; console.log(JSON.stringify({ STORIES, SLEEP_ALL_AUDIO_PATH }));",
]
raw = subprocess.check_output(export_cmd, cwd=str(ROOT), text=True)
data = json.loads(raw)
stories = data["STORIES"]
sleep_all_path = data["SLEEP_ALL_AUDIO_PATH"]

VOICE_NARRATOR = "zh-TW-HsiaoChenNeural"
VOICE_LIVELY = "zh-TW-HsiaoYuNeural"
VOICE_MALE = "zh-TW-YunJheNeural"


def pick_voice_for_cue(cue: dict) -> tuple[str, str, str]:
    """回傳 (voice, rate, pitch)"""
    if cue["kind"] != "character":
        return (VOICE_NARRATOR, "-4%", "+0Hz")
    speaker = cue.get("speakerName") or ""
    if "大野狼" in speaker:
        return (VOICE_MALE, "-6%", "-6Hz")
    if "王子" in speaker:
        return (VOICE_MALE, "-5%", "+2Hz")
    if "豬" in speaker:
        return (VOICE_LIVELY, "+4%", "+6Hz")
    if "美人魚" in speaker:
        return (VOICE_NARRATOR, "-2%", "+6Hz")
    return (VOICE_LIVELY, "+0%", "+2Hz")


async def synth_to_m4a(
    text: str,
    rel_audio_path: str,
    voice: str = VOICE_NARRATOR,
    rate: str = "-4%",
    pitch: str = "+0Hz",
):
    out_path = PUBLIC_DIR / rel_audio_path.lstrip("/")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if not FORCE and out_path.exists() and out_path.stat().st_size > 1000:
        import time
        # 若檔案是 5 分鐘內剛用神經語音生成好的就跳過
        if time.time() - out_path.stat().st_mtime < 300:
            return False

    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tmp:
        mp3_path = tmp.name
    try:
        comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
        await comm.save(mp3_path)
        subprocess.run(
            ["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", mp3_path, str(out_path)],
            check=True,
        )
        return True
    finally:
        if os.path.exists(mp3_path):
            os.remove(mp3_path)


async def main():
    tasks = []
    all_mainline_texts = []

    for story in stories:
        nodes = story["nodes"]
        for _nid, node in nodes.items():
            # 單頁完整音檔
            tasks.append((node["ttsText"], node["audio"], VOICE_NARRATOR, "-5%", "+0Hz"))
            # 分段角色台詞音檔（真正分男女聲與角色性格！）
            for cue in node.get("cues") or []:
                v, r, p = pick_voice_for_cue(cue)
                tasks.append((cue["ttsText"], cue["audio"], v, r, p))

        main_text = "……\n\n".join(
            nodes[nid]["ttsText"] for nid in story["sleepMainlineNodeIds"]
        )
        all_mainline_texts.append(main_text)
        tasks.append((main_text, story["sleepFullAudio"], VOICE_NARRATOR, "-10%", "-2Hz"))

    all_text = "……\n\n接下來，聽下一個晚安故事。\n\n".join(all_mainline_texts)
    tasks.append((all_text, sleep_all_path, VOICE_NARRATOR, "-10%", "-2Hz"))

    # 併發上限 2，避免觸發暫時斷線
    sem = asyncio.Semaphore(2)
    done = 0

    async def run_one(item):
        nonlocal done
        text, rel, v, r, p = item
        async with sem:
            for attempt in range(3):
                try:
                    await synth_to_m4a(text, rel, v, r, p)
                    done += 1
                    print(f"  ✓ [{done}/{len(tasks)}] {rel} ({v}, {r}, {p})", flush=True)
                    return
                except Exception as e:
                    if attempt == 2:
                        raise
                    await asyncio.sleep(1.5)

    await asyncio.gather(*(run_one(t) for t in tasks))
    print(f"\n✅ 全部 {len(tasks)} 個台灣神經網路多角色音檔重製完成！")


if __name__ == "__main__":
    asyncio.run(main())
