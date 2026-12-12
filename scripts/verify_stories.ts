import fs from 'node:fs';
import path from 'node:path';
import { getAllPreloadAudioPaths, SLEEP_ALL_AUDIO_PATH, STORIES } from '../src/data/stories';

const publicDir = path.resolve('public');
const bpmfRegex = /^[ㄅ-ㄩˊˇˋ˙]+$/;
const cjkRegex = /^[\u4e00-\u9fff]$/;

let errors = 0;

function fail(msg: string) {
  console.error(`❌ ${msg}`);
  errors += 1;
}

function checkAudioFile(rel: string, label: string) {
  const full = path.join(publicDir, rel.replace(/^\//, ''));
  if (!fs.existsSync(full)) {
    fail(`缺少音檔 (${label})：${rel}`);
  } else if (fs.statSync(full).size < 1000) {
    fail(`音檔異常過小 (${label})：${rel}`);
  }
}

checkAudioFile(SLEEP_ALL_AUDIO_PATH, '合輯');

for (const story of STORIES) {
  if (!story.nodes[story.startNodeId]) {
    fail(`[${story.id}] startNodeId 不存在：${story.startNodeId}`);
  }
  checkAudioFile(story.sleepFullAudio, `${story.id}:sleepFull`);

  for (const nid of story.sleepMainlineNodeIds) {
    const node = story.nodes[nid];
    if (!node) {
      fail(`[${story.id}] sleepMainlineNodeIds 節點不存在：${nid}`);
    } else if (!node.isMainline) {
      fail(`[${story.id}] 節點 ${nid} 在 sleepMainlineNodeIds 中但 isMainline=false`);
    }
  }

  for (const node of Object.values(story.nodes)) {
    if (node.ttsText.includes('{childName}') || /cathy/i.test(node.ttsText)) {
      fail(`[${story.id}:${node.nodeId}] ttsText 不可含名字或佔位符`);
    }
    if (!fs.existsSync(path.join(publicDir, node.art.replace(/^\//, '')))) {
      fail(`[${story.id}:${node.nodeId}] 缺少插圖：${node.art}`);
    }
    if (node.video && !fs.existsSync(path.join(publicDir, node.video.replace(/^\//, '')))) {
      fail(`[${story.id}:${node.nodeId}] 缺少影片：${node.video}`);
    }
    checkAudioFile(node.audio, `${story.id}:${node.nodeId}`);

    if (node.nextNodeId && !story.nodes[node.nextNodeId]) {
      fail(`[${story.id}:${node.nodeId}] nextNodeId 斷鏈：${node.nextNodeId}`);
    }
    if (node.sleepDefaultNextId && !story.nodes[node.sleepDefaultNextId]) {
      fail(`[${story.id}:${node.nodeId}] sleepDefaultNextId 斷鏈：${node.sleepDefaultNextId}`);
    }
    if (node.choices) {
      if (!node.sleepDefaultNextId) {
        fail(`[${story.id}:${node.nodeId}] 分支頁缺少 sleepDefaultNextId`);
      }
      for (const ch of node.choices) {
        if (!story.nodes[ch.nextNodeId]) {
          fail(`[${story.id}:${node.nodeId}] 選項 ${ch.id} 斷鏈：${ch.nextNodeId}`);
        }
      }
    }

    for (const tok of node.tokens) {
      if (tok.char === '{childName}') continue;
      if (cjkRegex.test(tok.char) && (!tok.bpmf || !bpmfRegex.test(tok.bpmf))) {
        fail(`[${story.id}:${node.nodeId}] 中文字「${tok.char}」缺少合法台灣注音：${tok.bpmf}`);
      }
    }

    if (node.cues) {
      for (const cue of node.cues) {
        if (cue.ttsText.includes('{childName}') || /cathy/i.test(cue.ttsText)) {
          fail(`[${story.id}:${cue.cueId}] cue ttsText 不可含名字或佔位符`);
        }
        checkAudioFile(cue.audio, `${story.id}:${cue.cueId}`);
        for (const tok of cue.tokens) {
          if (tok.char === '{childName}') continue;
          if (cjkRegex.test(tok.char) && (!tok.bpmf || !bpmfRegex.test(tok.bpmf))) {
            fail(`[${story.id}:${cue.cueId}] 中文字「${tok.char}」缺少合法台灣注音：${tok.bpmf}`);
          }
        }
      }
    }
  }
}

if (errors > 0) {
  console.error(`\n共發現 ${errors} 項故事資料錯誤`);
  process.exit(1);
}
console.log(
  `✅ 4 本故事（共 ${STORIES.reduce((s, b) => s + Object.keys(b.nodes).length, 0)} 節點、${getAllPreloadAudioPaths().length} 個音檔）完整性與台灣注音驗證全數通過！`
);
