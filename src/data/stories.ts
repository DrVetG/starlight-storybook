import type { StoryBook, StoryCue } from '../types';
import { CLASSIC_STORIES } from './classicStories';
import { parseAnnotated } from './parseAnnotated';

export { parseAnnotated };

export const SLEEP_ALL_AUDIO_PATH = '/audio/sleep-all.m4a';

const ORIGINAL_STORIES: StoryBook[] = [
  {
    id: 'cloud-vet',
    titleTokens: parseAnnotated('{childName}與(ㄩˇ)雲(ㄩㄣˊ)朵(ㄉㄨㄛˇ)獸(ㄕㄡˋ)醫(ㄧ)的(˙ㄉㄜ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)診(ㄓㄣˇ)所(ㄙㄨㄛˇ)'),
    subtitle: '分支選擇冒險・3 個溫馨結局・含睡前主線 6 頁',
    ageTag: '6 歲互動探索',
    coverArt: '/art/cloud-clinic-exterior.jpg',
    startNodeId: 'cv-1',
    // 明定睡前主線 6 頁（含溫馨結局），連續檔與「是否全錄」皆以此為準
    sleepMainlineNodeIds: ['cv-1', 'cv-2', 'cv-3a', 'cv-4a', 'cv-5a', 'cv-end-feather'],
    sleepFullAudio: '/audio/cloud-vet-sleep-full.m4a',
    nodes: {
      'cv-1': {
        nodeId: 'cv-1',
        rev: 1,
        isMainline: true,
        art: '/art/cloud-clinic-exterior.jpg',
        video: '/video/cloud-vet-clinic.mp4',
        audio: '/audio/cv-1.m4a',
        tokens: parseAnnotated(
          '傍(ㄅㄤˋ)晚(ㄨㄢˇ)時(ㄕˊ)，一(ㄧˊ)座(ㄗㄨㄛˋ)軟(ㄖㄨㄢˇ)綿(ㄇㄧㄢˊ)綿(ㄇㄧㄢˊ)的(˙ㄉㄜ)雲(ㄩㄣˊ)朵(ㄉㄨㄛˇ)小(ㄒㄧㄠˇ)屋(ㄨ)飄(ㄆㄧㄠ)到(ㄉㄠˋ)窗(ㄔㄨㄤ)邊(ㄅㄧㄢ)。屋(ㄨ)簷(ㄧㄢˊ)下(ㄒㄧㄚˋ)掛(ㄍㄨㄚˋ)著(˙ㄓㄜ)暖(ㄋㄨㄢˇ)黃(ㄏㄨㄤˊ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)燈(ㄉㄥ)，門(ㄇㄣˊ)牌(ㄆㄞˊ)寫(ㄒㄧㄝˇ)著(˙ㄓㄜ)「星(ㄒㄧㄥ)光(ㄍㄨㄤ)獸(ㄕㄡˋ)醫(ㄧ)診(ㄓㄣˇ)所(ㄙㄨㄛˇ)」。{childName}輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)推(ㄊㄨㄟ)開(ㄎㄞ)木(ㄇㄨˋ)門(ㄇㄣˊ)，準(ㄓㄨㄣˇ)備(ㄅㄟˋ)當(ㄉㄤ)今(ㄐㄧㄣ)晚(ㄨㄢˇ)的(˙ㄉㄜ)小(ㄒㄧㄠˇ)助(ㄓㄨˋ)手(ㄕㄡˇ)。'
        ),
        ttsText:
          '傍晚時，一座軟綿綿的雲朵小屋飄到窗邊。屋簷下掛著暖黃星光燈，門牌寫著「星光獸醫診所」。小冒險家輕輕推開木門，準備當今晚的小助手。',
        nextNodeId: 'cv-2',
      },
      'cv-2': {
        nodeId: 'cv-2',
        rev: 1,
        isMainline: true,
        art: '/art/cloud-clinic-interior.jpg',
        video: '/video/cloud-vet-clinic.mp4',
        audio: '/audio/cv-2.m4a',
        tokens: parseAnnotated(
          '診(ㄓㄣˇ)所(ㄙㄨㄛˇ)裡(ㄌㄧˇ)暖(ㄋㄨㄢˇ)呼(ㄏㄨ)呼(ㄏㄨ)的(˙ㄉㄜ)，架(ㄐㄧㄚˋ)上(ㄕㄤˋ)擺(ㄅㄞˇ)滿(ㄇㄢˇ)發(ㄈㄚ)光(ㄍㄨㄤ)玻(ㄅㄛ)璃(ㄌㄧˊ)瓶(ㄆㄧㄥˊ)。一(ㄧˋ)隻(ㄓ)圓(ㄩㄢˊ)滾(ㄍㄨㄣˇ)滾(ㄍㄨㄣˇ)的(˙ㄉㄜ)小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)躲(ㄉㄨㄛˇ)在(ㄗㄞˋ)毛(ㄇㄠˊ)毯(ㄊㄢˇ)裡(ㄌㄧˇ)小(ㄒㄧㄠˇ)聲(ㄕㄥ)說(ㄕㄨㄛ)：「我(ㄨㄛˇ)最(ㄗㄨㄟˋ)亮(ㄌㄧㄤˋ)的(˙ㄉㄜ)那(ㄋㄚˋ)根(ㄍㄣ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)羽(ㄩˇ)毛(ㄇㄠˊ)不(ㄅㄨˊ)見(ㄐㄧㄢˋ)了(˙ㄌㄜ)，沒(ㄇㄟˊ)有(ㄧㄡˇ)它(ㄊㄚ)，我(ㄨㄛˇ)不(ㄅㄨˋ)敢(ㄍㄢˇ)飛(ㄈㄟ)回(ㄏㄨㄟˊ)家(ㄐㄧㄚ)睡(ㄕㄨㄟˋ)覺(ㄐㄧㄠˋ)。」'
        ),
        ttsText:
          '診所裡暖呼呼的，架上擺滿發光玻璃瓶。一隻圓滾滾的小貓頭鷹躲在毛毯裡小聲說：「我最亮的那根星光羽毛不見了，沒有它，我不敢飛回家睡覺。」',
        sleepDefaultNextId: 'cv-3a',
        choices: [
          {
            id: 'check-gentle',
            emoji: '🪶',
            label: parseAnnotated('先(ㄒㄧㄢ)陪(ㄆㄟˊ)牠(ㄊㄚ)去(ㄑㄩˋ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)花(ㄏㄨㄚ)園(ㄩㄢˊ)找(ㄓㄠˇ)羽(ㄩˇ)毛(ㄇㄠˊ)'),
            nextNodeId: 'cv-3a',
          },
          {
            id: 'listen-heart',
            emoji: '🎐',
            label: parseAnnotated('先(ㄒㄧㄢ)幫(ㄅㄤ)牠(ㄊㄚ)泡(ㄆㄠˋ)溫(ㄨㄣ)牛(ㄋㄧㄡˊ)奶(ㄋㄞˇ)再(ㄗㄞˋ)去(ㄑㄩˋ)雲(ㄩㄣˊ)橋(ㄑㄧㄠˊ)聽(ㄊㄧㄥ)風(ㄈㄥ)鈴(ㄌㄧㄥˊ)'),
            nextNodeId: 'cv-3b',
          },
        ],
      },
      'cv-3a': {
        nodeId: 'cv-3a',
        rev: 1,
        isMainline: true,
        art: '/art/cloud-clinic-interior.jpg',
        video: '/video/cloud-vet-clinic.mp4',
        audio: '/audio/cv-3a.m4a',
        tokens: parseAnnotated(
          '{childName}從(ㄘㄨㄥˊ)木(ㄇㄨˋ)架(ㄐㄧㄚˋ)上(ㄕㄤˋ)拿(ㄋㄚˊ)起(ㄑㄧˇ)一(ㄧˋ)盞(ㄓㄢˇ)小(ㄒㄧㄠˇ)螢(ㄧㄥˊ)火(ㄏㄨㄛˇ)提(ㄊㄧˊ)燈(ㄉㄥ)，對(ㄉㄨㄟˋ)小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)說(ㄕㄨㄛ)：「別(ㄅㄧㄝˊ)擔(ㄉㄢ)心(ㄒㄧㄣ)，我(ㄨㄛˇ)陪(ㄆㄟˊ)你(ㄋㄧˇ)慢(ㄇㄢˋ)慢(ㄇㄢˋ)找(ㄓㄠˇ)。」小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)深(ㄕㄣ)吸(ㄒㄧ)一(ㄧˋ)口(ㄎㄡˇ)氣(ㄑㄧˋ)，輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)點(ㄉㄧㄢˇ)了(˙ㄌㄜ)點(ㄉㄧㄢˇ)頭(ㄊㄡˊ)。'
        ),
        ttsText:
          '妳從木架上拿起一盞小螢火提燈，對小貓頭鷹說：「別擔心，我陪你慢慢找。」小貓頭鷹深吸一口氣，輕輕點了點頭。',
        nextNodeId: 'cv-4a',
      },
      'cv-4a': {
        nodeId: 'cv-4a',
        rev: 1,
        isMainline: true,
        art: '/art/starlight-garden.jpg',
        video: '/video/cloud-vet-garden.mp4',
        audio: '/audio/cv-4a.m4a',
        tokens: parseAnnotated(
          '他(ㄊㄚ)們(˙ㄇㄣ)走(ㄗㄡˇ)進(ㄐㄧㄣˋ)安(ㄢ)靜(ㄐㄧㄥˋ)的(˙ㄉㄜ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)花(ㄏㄨㄚ)園(ㄩㄢˊ)，草(ㄘㄠˇ)地(ㄉㄧˋ)上(ㄕㄤˋ)飄(ㄆㄧㄠ)著(˙ㄓㄜ)發(ㄈㄚ)亮(ㄌㄧㄤˋ)的(˙ㄉㄜ)蒲(ㄆㄨˊ)公(ㄍㄨㄥ)英(ㄧㄥ)。忽(ㄏㄨ)然(ㄖㄢˊ)，草(ㄘㄠˇ)叢(ㄘㄨㄥˊ)旁(ㄆㄤˊ)傳(ㄔㄨㄢˊ)來(ㄌㄞˊ)微(ㄨㄟˊ)弱(ㄖㄨㄛˋ)的(˙ㄉㄜ)金(ㄐㄧㄣ)黃(ㄏㄨㄤˊ)微(ㄨㄟˊ)光(ㄍㄨㄤ)，原(ㄩㄢˊ)來(ㄌㄞˊ)那(ㄋㄚˋ)根(ㄍㄣ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)羽(ㄩˇ)毛(ㄇㄠˊ)正(ㄓㄥˋ)乖(ㄍㄨㄞ)乖(ㄍㄨㄞ)躺(ㄊㄤˇ)在(ㄗㄞˋ)露(ㄌㄨˋ)珠(ㄓㄨ)旁(ㄆㄤˊ)！'
        ),
        ttsText:
          '你們走進安靜的星光花園，草地上飄著發亮的蒲公英。忽然，草叢旁傳來微弱的金黃微光，原來那根星光羽毛正乖乖躺在露珠旁！',
        sleepDefaultNextId: 'cv-5a',
        choices: [
          {
            id: 'share-light',
            emoji: '✨',
            label: parseAnnotated('幫(ㄅㄤ)羽(ㄩˇ)毛(ㄇㄠˊ)輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)擦(ㄘㄚ)乾(ㄍㄢ)露(ㄌㄨˋ)珠(ㄓㄨ)收(ㄕㄡ)好(ㄏㄠˇ)'),
            nextNodeId: 'cv-5a',
          },
          {
            id: 'make-lantern',
            emoji: '🏮',
            label: parseAnnotated('把(ㄅㄚˇ)羽(ㄩˇ)毛(ㄇㄠˊ)放(ㄈㄤˋ)進(ㄐㄧㄣˋ)提(ㄊㄧˊ)燈(ㄉㄥ)送(ㄙㄨㄥˋ)給(ㄍㄟˇ)雲(ㄩㄣˊ)朵(ㄉㄨㄛˇ)診(ㄓㄣˇ)所(ㄙㄨㄛˇ)'),
            nextNodeId: 'cv-end-home',
          },
        ],
      },
      'cv-5a': {
        nodeId: 'cv-5a',
        rev: 1,
        isMainline: true,
        art: '/art/starlight-garden.jpg',
        video: '/video/cloud-vet-garden.mp4',
        audio: '/audio/cv-5a.m4a',
        tokens: parseAnnotated(
          '{childName}用(ㄩㄥˋ)柔(ㄖㄡˊ)軟(ㄖㄨㄢˇ)的(˙ㄉㄜ)小(ㄒㄧㄠˇ)手(ㄕㄡˇ)帕(ㄆㄚˋ)幫(ㄅㄤ)羽(ㄩˇ)毛(ㄇㄠˊ)擦(ㄘㄚ)去(ㄑㄩˋ)露(ㄌㄨˋ)珠(ㄓㄨ)，羽(ㄩˇ)毛(ㄇㄠˊ)立(ㄌㄧˋ)刻(ㄎㄜˋ)發(ㄈㄚ)出(ㄔㄨ)溫(ㄨㄣ)暖(ㄋㄨㄢˇ)的(˙ㄉㄜ)奶(ㄋㄞˇ)油(ㄧㄡˊ)色(ㄙㄜˋ)光(ㄍㄨㄤ)芒(ㄇㄤˊ)。小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)開(ㄎㄞ)心(ㄒㄧㄣ)地(˙ㄉㄜ)把(ㄅㄚˇ)羽(ㄩˇ)毛(ㄇㄠˊ)插(ㄔㄚ)回(ㄏㄨㄟˊ)翅(ㄔˋ)膀(ㄅㄤˇ)，原(ㄩㄢˊ)來(ㄌㄞˊ)慢(ㄇㄢˋ)慢(ㄇㄢˋ)找(ㄓㄠˇ)就(ㄐㄧㄡˋ)能(ㄋㄥˊ)找(ㄓㄠˇ)到(ㄉㄠˋ)勇(ㄩㄥˇ)氣(ㄑㄧˋ)。'
        ),
        ttsText:
          '妳用柔軟的小手帕幫羽毛擦去露珠，羽毛立刻發出溫暖的奶油色光芒。小貓頭鷹開心地把羽毛插回翅膀，原來慢慢找就能找到勇氣。',
        nextNodeId: 'cv-end-feather',
      },
      'cv-end-feather': {
        nodeId: 'cv-end-feather',
        rev: 1,
        isMainline: true,
        isEnding: true,
        art: '/art/starlight-garden.jpg',
        video: '/video/cloud-vet-garden.mp4',
        audio: '/audio/cv-end-feather.m4a',
        tokens: parseAnnotated(
          '星(ㄒㄧㄥ)光(ㄍㄨㄤ)羽(ㄩˇ)毛(ㄇㄠˊ)照(ㄓㄠˋ)亮(ㄌㄧㄤˋ)了(˙ㄌㄜ)回(ㄏㄨㄟˊ)家(ㄐㄧㄚ)的(˙ㄉㄜ)路(ㄌㄨˋ)，小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)朝(ㄔㄠˊ){childName}揮(ㄏㄨㄟ)揮(ㄏㄨㄟ)翅(ㄔˋ)膀(ㄅㄤˇ)說(ㄕㄨㄛ)晚(ㄨㄢˇ)安(ㄢ)。微(ㄨㄟˊ)風(ㄈㄥ)輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)吹(ㄔㄨㄟ)過(ㄍㄨㄛˋ)，雲(ㄩㄣˊ)朵(ㄉㄨㄛˇ)診(ㄓㄣˇ)所(ㄙㄨㄛˇ)也(ㄧㄝˇ)熄(ㄒㄧˊ)了(˙ㄌㄜ)燈(ㄉㄥ)，祝(ㄓㄨˋ)你(ㄋㄧˇ)有(ㄧㄡˇ)個(˙ㄍㄜ)甜(ㄊㄧㄢˊ)甜(ㄊㄧㄢˊ)的(˙ㄉㄜ)好(ㄏㄠˇ)夢(ㄇㄥˋ)。'
        ),
        ttsText:
          '星光羽毛照亮了回家的路，小貓頭鷹朝妳揮揮翅膀說晚安。微風輕輕吹過，雲朵診所也熄了燈，祝妳有個甜甜的好夢。',
      },
      // ===== 分支彩蛋節點（選配錄音，不計入睡前主線 6 頁）=====
      'cv-3b': {
        nodeId: 'cv-3b',
        rev: 1,
        isMainline: false,
        art: '/art/cloud-clinic-interior.jpg',
        video: '/video/cloud-vet-clinic.mp4',
        audio: '/audio/cv-3b.m4a',
        tokens: parseAnnotated(
          '{childName}先(ㄒㄧㄢ)倒(ㄉㄠˋ)了(˙ㄌㄜ)一(ㄧˋ)杯(ㄅㄟ)溫(ㄨㄣ)溫(ㄨㄣ)的(˙ㄉㄜ)蜂(ㄈㄥ)蜜(ㄇㄧˋ)雲(ㄩㄣˊ)朵(ㄉㄨㄛˇ)奶(ㄋㄞˇ)。小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)小(ㄒㄧㄠˇ)口(ㄎㄡˇ)喝(ㄏㄜ)完(ㄨㄢˊ)，肚(ㄉㄨˋ)子(˙ㄗ)暖(ㄋㄨㄢˇ)呼(ㄏㄨ)呼(ㄏㄨ)的(˙ㄉㄜ)，緊(ㄐㄧㄣˇ)張(ㄓㄤ)的(˙ㄉㄜ)心(ㄒㄧㄣ)情(ㄑㄧㄥˊ)馬(ㄇㄚˇ)上(ㄕㄤˋ)放(ㄈㄤˋ)鬆(ㄙㄨㄥ)了(˙ㄌㄜ)一(ㄧˊ)大(ㄉㄚˋ)半(ㄅㄢˋ)。'
        ),
        ttsText:
          '妳先倒了一杯溫溫的蜂蜜雲朵奶。小貓頭鷹小口喝完，肚子暖呼呼的，緊張的心情馬上放鬆了一大半。',
        nextNodeId: 'cv-4b',
      },
      'cv-4b': {
        nodeId: 'cv-4b',
        rev: 1,
        isMainline: false,
        art: '/art/moon-bridge.jpg',
        video: '/video/cloud-vet-garden.mp4',
        audio: '/audio/cv-4b.m4a',
        tokens: parseAnnotated(
          '他(ㄊㄚ)們(˙ㄇㄣ)來(ㄌㄞˊ)到(ㄉㄠˋ)彎(ㄨㄢ)彎(ㄨㄢ)的(˙ㄉㄜ)月(ㄩㄝˋ)光(ㄍㄨㄤ)木(ㄇㄨˋ)橋(ㄑㄧㄠˊ)，淡(ㄉㄢˋ)藍(ㄌㄢˊ)色(ㄙㄜˋ)風(ㄈㄥ)鈴(ㄌㄧㄥˊ)叮(ㄉㄧㄥ)咚(ㄉㄨㄥ)作(ㄗㄨㄛˋ)響(ㄒㄧㄤˇ)。小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)驚(ㄐㄧㄥ)喜(ㄒㄧˇ)地(˙ㄉㄜ)發(ㄈㄚ)現(ㄒㄧㄢˋ)，原(ㄩㄢˊ)來(ㄌㄞˊ)順(ㄕㄨㄣˋ)著(˙ㄓㄜ)風(ㄈㄥ)鈴(ㄌㄧㄥˊ)的(˙ㄉㄜ)聲(ㄕㄥ)音(ㄧㄣ)，不(ㄅㄨˊ)用(ㄩㄥˋ)發(ㄈㄚ)光(ㄍㄨㄤ)羽(ㄩˇ)毛(ㄇㄠˊ)也(ㄧㄝˇ)能(ㄋㄥˊ)認(ㄖㄣˋ)得(˙ㄉㄜ)回(ㄏㄨㄟˊ)家(ㄐㄧㄚ)的(˙ㄉㄜ)方(ㄈㄤ)向(ㄒㄧㄤˋ)！'
        ),
        ttsText:
          '你們來到彎彎的月光木橋，淡藍色風鈴叮咚作響。小貓頭鷹驚喜地發現，原來順著風鈴的聲音，不用發光羽毛也能認得回家的方向！',
        nextNodeId: 'cv-end-song',
      },
      'cv-end-song': {
        nodeId: 'cv-end-song',
        rev: 1,
        isMainline: false,
        isEnding: true,
        art: '/art/moon-bridge.jpg',
        video: '/video/cloud-vet-garden.mp4',
        audio: '/audio/cv-end-song.m4a',
        tokens: parseAnnotated(
          '清(ㄑㄧㄥ)脆(ㄘㄨㄟˋ)的(˙ㄉㄜ)風(ㄈㄥ)鈴(ㄌㄧㄥˊ)聲(ㄕㄥ)像(ㄒㄧㄤˋ)搖(ㄧㄠˊ)籃(ㄌㄢˊ)曲(ㄑㄩˇ)一(ㄧˊ)樣(ㄧㄤˋ)陪(ㄆㄟˊ)伴(ㄅㄢˋ)小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)平(ㄆㄧㄥˊ)安(ㄢ)飛(ㄈㄟ)回(ㄏㄨㄟˊ)樹(ㄕㄨˋ)洞(ㄉㄨㄥˋ)。{childName}明(ㄇㄧㄥˊ)白(ㄅㄞˊ)了(˙ㄌㄜ)，原(ㄩㄢˊ)來(ㄌㄞˊ)換(ㄏㄨㄢˋ)一(ㄧˋ)種(ㄓㄨㄥˇ)方(ㄈㄤ)法(ㄈㄚˇ)，也(ㄧㄝˇ)會(ㄏㄨㄟˋ)遇(ㄩˋ)見(ㄐㄧㄢˋ)好(ㄏㄠˇ)棒(ㄅㄤˋ)的(˙ㄉㄜ)結(ㄐㄧㄝˊ)局(ㄐㄩˊ)。晚(ㄨㄢˇ)安(ㄢ)囉(˙ㄌㄛ)！'
        ),
        ttsText:
          '清脆的風鈴聲像搖籃曲一樣陪伴小貓頭鷹平安飛回樹洞。小冒險家明白了，原來換一種方法，也會遇見好棒的結局。晚安囉！',
      },
      'cv-end-home': {
        nodeId: 'cv-end-home',
        rev: 1,
        isMainline: false,
        isEnding: true,
        art: '/art/cloud-clinic-exterior.jpg',
        video: '/video/cloud-vet-clinic.mp4',
        audio: '/audio/cv-end-home.m4a',
        tokens: parseAnnotated(
          '小(ㄒㄧㄠˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)決(ㄐㄩㄝˊ)定(ㄉㄧㄥˋ)把(ㄅㄚˇ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)羽(ㄩˇ)毛(ㄇㄠˊ)掛(ㄍㄨㄚˋ)在(ㄗㄞˋ)雲(ㄩㄣˊ)朵(ㄉㄨㄛˇ)診(ㄓㄣˇ)所(ㄙㄨㄛˇ)門(ㄇㄣˊ)口(ㄎㄡˇ)，讓(ㄖㄤˋ)每(ㄇㄟˇ)個(˙ㄍㄜ)夜(ㄧㄝˋ)晚(ㄨㄢˇ)路(ㄌㄨˋ)過(ㄍㄨㄛˋ)的(˙ㄉㄜ)小(ㄒㄧㄠˇ)動(ㄉㄨㄥˋ)物(ㄨˋ)都(ㄉㄡ)能(ㄋㄥˊ)看(ㄎㄢˋ)見(ㄐㄧㄢˋ)溫(ㄨㄣ)暖(ㄋㄨㄢˇ)的(˙ㄉㄜ)光(ㄍㄨㄤ)。這(ㄓㄜˋ)是(ㄕˋ){childName}和(ㄏㄢˋ)牠(ㄊㄚ)的(˙ㄉㄜ)秘(ㄇㄧˋ)密(ㄇㄧˋ)約(ㄩㄝ)定(ㄉㄧㄥˋ)。晚(ㄨㄢˇ)安(ㄢ)！'
        ),
        ttsText:
          '小貓頭鷹決定把星光羽毛掛在雲朵診所門口，讓每個夜晚路過的小動物都能看見溫暖的光。這是妳和牠的秘密約定。晚安！',
      },
    },
  },
  {
    id: 'starlight-train',
    titleTokens: parseAnnotated('深(ㄕㄣ)夜(ㄧㄝˋ)燈(ㄉㄥ)塔(ㄊㄚˇ)與(ㄩˇ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)列(ㄌㄧㄝˋ)車(ㄔㄜ)'),
    subtitle: '8 頁低刺激睡前舒緩・慢節奏溫柔晚安儀式',
    ageTag: '8 頁睡前專屬',
    coverArt: '/art/lighthouse-dusk.jpg',
    startNodeId: 'sl-1',
    sleepMainlineNodeIds: ['sl-1', 'sl-2', 'sl-3', 'sl-4', 'sl-5', 'sl-6', 'sl-7', 'sl-8'],
    sleepFullAudio: '/audio/starlight-train-sleep-full.m4a',
    nodes: {
      'sl-1': {
        nodeId: 'sl-1',
        rev: 2,
        isMainline: true,
        art: '/art/lighthouse-dusk.jpg',
        video: '/video/starlight-lighthouse.mp4',
        audio: '/audio/sl-1.m4a',
        tokens: parseAnnotated(
          '橘(ㄐㄩˊ)紅(ㄏㄨㄥˊ)色(ㄙㄜˋ)的(˙ㄉㄜ)太(ㄊㄞˋ)陽(ㄧㄤˊ)慢(ㄇㄢˋ)慢(ㄇㄢˋ)沉(ㄔㄣˊ)進(ㄐㄧㄣˋ)平(ㄆㄧㄥˊ)靜(ㄐㄧㄥˋ)的(˙ㄉㄜ)海(ㄏㄞˇ)裡(ㄌㄧˇ)，山(ㄕㄢ)丘(ㄑㄧㄡ)上(ㄕㄤˋ)的(˙ㄉㄜ)奶(ㄋㄞˇ)油(ㄧㄡˊ)色(ㄙㄜˋ)燈(ㄉㄥ)塔(ㄊㄚˇ)亮(ㄌㄧㄤˋ)起(ㄑㄧˇ)溫(ㄨㄣ)柔(ㄖㄡˊ)的(˙ㄉㄜ)暖(ㄋㄨㄢˇ)光(ㄍㄨㄤ)。海(ㄏㄞˇ)浪(ㄌㄤˋ)一(ㄧˋ)聲(ㄕㄥ)一(ㄧˋ)聲(ㄕㄥ)輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)拍(ㄆㄞ)打(ㄉㄚˇ)著(˙ㄓㄜ)沙(ㄕㄚ)灘(ㄊㄢ)，像(ㄒㄧㄤˋ)在(ㄗㄞˋ)溫(ㄨㄣ)柔(ㄖㄡˊ)地(˙ㄉㄜ)說(ㄕㄨㄛ)：「白(ㄅㄞˊ)天(ㄊㄧㄢ)玩(ㄨㄢˊ)得(˙ㄉㄜ)好(ㄏㄠˇ)開(ㄎㄞ)心(ㄒㄧㄣ)，現(ㄒㄧㄢˋ)在(ㄗㄞˋ)休(ㄒㄧㄡ)息(ㄒㄧˊ)囉(˙ㄌㄛ)。」'
        ),
        ttsText:
          '橘紅色的太陽慢慢沉進平靜的海裡，山丘上的奶油色燈塔亮起溫柔的暖光。海浪一聲一聲輕輕拍打著沙灘，像在溫柔地說：「白天玩得好開心，現在休息囉。」',
        nextNodeId: 'sl-2',
      },
      'sl-2': {
        nodeId: 'sl-2',
        rev: 2,
        isMainline: true,
        art: '/art/lighthouse-dusk.jpg',
        video: '/video/starlight-lighthouse.mp4',
        audio: '/audio/sl-2.m4a',
        tokens: parseAnnotated(
          '燈(ㄉㄥ)塔(ㄊㄚˇ)發(ㄈㄚ)出(ㄔㄨ)一(ㄧˊ)道(ㄉㄠˋ)柔(ㄖㄡˊ)和(ㄏㄜˊ)的(˙ㄉㄜ)金(ㄐㄧㄣ)黃(ㄏㄨㄤˊ)光(ㄍㄨㄤ)束(ㄕㄨˋ)，輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)照(ㄓㄠˋ)在(ㄗㄞˋ)軟(ㄖㄨㄢˇ)綿(ㄇㄧㄢˊ)綿(ㄇㄧㄢˊ)的(˙ㄉㄜ)雲(ㄩㄣˊ)海(ㄏㄞˇ)上(ㄕㄤˋ)。遠(ㄩㄢˇ)處(ㄔㄨˋ)傳(ㄔㄨㄢˊ)來(ㄌㄞˊ)一(ㄧˋ)聲(ㄕㄥ)低(ㄉㄧ)低(ㄉㄧ)長(ㄔㄤˊ)長(ㄔㄤˊ)的(˙ㄉㄜ)汽(ㄑㄧˋ)笛(ㄉㄧˊ)聲(ㄕㄥ)，原(ㄩㄢˊ)來(ㄌㄞˊ)是(ㄕˋ)每(ㄇㄟˇ)晚(ㄨㄢˇ)準(ㄓㄨㄣˇ)時(ㄕˊ)出(ㄔㄨ)發(ㄈㄚ)的(˙ㄉㄜ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)列(ㄌㄧㄝˋ)車(ㄔㄜ)快(ㄎㄨㄞˋ)進(ㄐㄧㄣˋ)站(ㄓㄢˋ)了(˙ㄌㄜ)。'
        ),
        ttsText:
          '燈塔發出一道柔和的金黃光束，輕輕照在軟綿綿的雲海上。遠處傳來一聲低低長長的汽笛聲，原來是每晚準時出發的星光列車快進站了。',
        nextNodeId: 'sl-3',
      },
      'sl-3': {
        nodeId: 'sl-3',
        rev: 2,
        isMainline: true,
        art: '/art/starlight-station.jpg',
        video: '/video/starlight-lighthouse.mp4',
        audio: '/audio/sl-3.m4a',
        tokens: parseAnnotated(
          '{childName}走(ㄗㄡˇ)上(ㄕㄤˋ)安(ㄢ)靜(ㄐㄧㄥˋ)的(˙ㄉㄜ)木(ㄇㄨˋ)頭(ㄊㄡˊ)月(ㄩㄝˋ)台(ㄊㄞˊ)，一(ㄧˋ)盞(ㄓㄢˇ)復(ㄈㄨˋ)古(ㄍㄨˇ)提(ㄊㄧˊ)燈(ㄉㄥ)照(ㄓㄠˋ)亮(ㄌㄧㄤˋ)閃(ㄕㄢˇ)閃(ㄕㄢˇ)發(ㄈㄚ)亮(ㄌㄧㄤˋ)的(˙ㄉㄜ)雲(ㄩㄣˊ)朵(ㄉㄨㄛˇ)鐵(ㄊㄧㄝˇ)軌(ㄍㄨㄟˇ)。這(ㄓㄜˋ)班(ㄅㄢ)列(ㄌㄧㄝˋ)車(ㄔㄜ)不(ㄅㄨˊ)需(ㄒㄩ)要(ㄧㄠˋ)買(ㄇㄞˇ)車(ㄔㄜ)票(ㄆㄧㄠˋ)，只(ㄓˇ)要(ㄧㄠˋ)打(ㄉㄚˇ)一(ㄧˊ)個(˙ㄍㄜ)大(ㄉㄚˋ)大(ㄉㄚˋ)的(˙ㄉㄜ)哈(ㄏㄚ)欠(ㄑㄧㄢˋ)，木(ㄇㄨˋ)頭(ㄊㄡˊ)車(ㄔㄜ)門(ㄇㄣˊ)就(ㄐㄧㄡˋ)會(ㄏㄨㄟˋ)緩(ㄏㄨㄢˇ)緩(ㄏㄨㄢˇ)打(ㄉㄚˇ)開(ㄎㄞ)。'
        ),
        ttsText:
          '妳走上安靜的木頭月台，一盞復古提燈照亮閃閃發亮的雲朵鐵軌。這班列車不需要買車票，只要打一個大大的哈欠，木頭車門就會緩緩打開。',
        nextNodeId: 'sl-4',
      },
      'sl-4': {
        nodeId: 'sl-4',
        rev: 2,
        isMainline: true,
        art: '/art/starlight-train-cabin.jpg',
        video: '/video/starlight-cabin.mp4',
        audio: '/audio/sl-4.m4a',
        tokens: parseAnnotated(
          '走(ㄗㄡˇ)進(ㄐㄧㄣˋ)溫(ㄨㄣ)暖(ㄋㄨㄢˇ)的(˙ㄉㄜ)車(ㄔㄜ)廂(ㄒㄧㄤ)，裡(ㄌㄧˇ)面(ㄇㄧㄢˋ)鋪(ㄆㄨ)著(˙ㄓㄜ)剛(ㄍㄤ)曬(ㄕㄞˋ)過(ㄍㄨㄛˋ)太(ㄊㄞˋ)陽(ㄧㄤˊ)的(˙ㄉㄜ)軟(ㄖㄨㄢˇ)綿(ㄇㄧㄢˊ)綿(ㄇㄧㄢˊ)棉(ㄇㄧㄢˊ)被(ㄅㄟˋ)和(ㄏㄢˋ)圓(ㄩㄢˊ)圓(ㄩㄢˊ)靠(ㄎㄠˋ)墊(ㄉㄧㄢˋ)。列(ㄌㄧㄝˋ)車(ㄔㄜ)長(ㄓㄤˇ)貓(ㄇㄠ)頭(ㄊㄡˊ)鷹(ㄧㄥ)輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)端(ㄉㄨㄢ)來(ㄌㄞˊ)一(ㄧˋ)杯(ㄅㄟ)溫(ㄨㄣ)牛(ㄋㄧㄡˊ)奶(ㄋㄞˇ)，點(ㄉㄧㄢˇ)亮(ㄌㄧㄤˋ)了(˙ㄌㄜ)床(ㄔㄨㄤˊ)頭(ㄊㄡˊ)暖(ㄋㄨㄢˇ)黃(ㄏㄨㄤˊ)的(˙ㄉㄜ)小(ㄒㄧㄠˇ)夜(ㄧㄝˋ)燈(ㄉㄥ)。'
        ),
        ttsText:
          '走進溫暖的車廂，裡面鋪著剛曬過太陽的軟綿綿棉被和圓圓靠墊。列車長貓頭鷹輕輕端來一杯溫牛奶，點亮了床頭暖黃的小夜燈。',
        nextNodeId: 'sl-5',
      },
      'sl-5': {
        nodeId: 'sl-5',
        rev: 2,
        isMainline: true,
        art: '/art/starlight-train-cabin.jpg',
        video: '/video/starlight-cabin.mp4',
        audio: '/audio/sl-5.m4a',
        tokens: parseAnnotated(
          '列(ㄌㄧㄝˋ)車(ㄔㄜ)緩(ㄏㄨㄢˇ)緩(ㄏㄨㄢˇ)開(ㄎㄞ)動(ㄉㄨㄥˋ)了(˙ㄌㄜ)，輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)搖(ㄧㄠˊ)晃(ㄏㄨㄤˋ)，扣(ㄎㄡˋ)隆(ㄌㄨㄥˊ)、扣(ㄎㄡˋ)隆(ㄌㄨㄥˊ)，像(ㄒㄧㄤˋ)爸(ㄅㄚˋ)爸(˙ㄅㄚ)輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)拍(ㄆㄞ)著(˙ㄓㄜ)背(ㄅㄟˋ)的(˙ㄉㄜ)節(ㄐㄧㄝˊ)奏(ㄗㄡˋ)。肩(ㄐㄧㄢ)膀(ㄅㄤˇ)放(ㄈㄤˋ)鬆(ㄙㄨㄥ)，小(ㄒㄧㄠˇ)手(ㄕㄡˇ)放(ㄈㄤˋ)鬆(ㄙㄨㄥ)，讓(ㄖㄤˋ)眼(ㄧㄢˇ)皮(ㄆㄧˊ)慢(ㄇㄢˋ)慢(ㄇㄢˋ)變(ㄅㄧㄢˋ)得(˙ㄉㄜ)好(ㄏㄠˇ)重(ㄓㄨㄥˋ)好(ㄏㄠˇ)舒(ㄕㄨ)服(ㄈㄨˊ)。'
        ),
        ttsText:
          '列車緩緩開動了，輕輕搖晃，扣隆、扣隆，像爸爸輕輕拍著背的節奏。肩膀放鬆，小手放鬆，讓眼皮慢慢變得好重好舒服。',
        nextNodeId: 'sl-6',
      },
      'sl-6': {
        nodeId: 'sl-6',
        rev: 2,
        isMainline: true,
        art: '/art/starlight-train-cabin.jpg',
        video: '/video/starlight-cabin.mp4',
        audio: '/audio/sl-6.m4a',
        tokens: parseAnnotated(
          '往(ㄨㄤˇ)拱(ㄍㄨㄥˇ)形(ㄒㄧㄥˊ)車(ㄔㄜ)窗(ㄔㄨㄤ)外(ㄨㄞˋ)看(ㄎㄢˋ)，深(ㄕㄣ)藍(ㄌㄢˊ)色(ㄙㄜˋ)的(˙ㄉㄜ)夜(ㄧㄝˋ)空(ㄎㄨㄥ)飄(ㄆㄧㄠ)過(ㄍㄨㄛˋ)一(ㄧˋ)朵(ㄉㄨㄛˇ)又(ㄧㄡˋ)一(ㄧˋ)朵(ㄉㄨㄛˇ)棉(ㄇㄧㄢˊ)花(ㄏㄨㄚ)糖(ㄊㄤˊ)雲(ㄩㄣˊ)。列(ㄌㄧㄝˋ)車(ㄔㄜ)經(ㄐㄧㄥ)過(ㄍㄨㄛˋ)安(ㄢ)靜(ㄐㄧㄥˋ)的(˙ㄉㄜ)銀(ㄧㄣˊ)河(ㄏㄜˊ)橋(ㄑㄧㄠˊ)，每(ㄇㄟˇ)一(ㄧˋ)顆(ㄎㄜ)小(ㄒㄧㄠˇ)星(ㄒㄧㄥ)星(ㄒㄧㄥ)都(ㄉㄡ)在(ㄗㄞˋ)安(ㄢ)靜(ㄐㄧㄥˋ)地(˙ㄉㄜ)眨(ㄓㄚˇ)眼(ㄧㄢˇ)睛(ㄐㄧㄥ)。'
        ),
        ttsText:
          '往拱形車窗外看，深藍色的夜空飄過一朵又一朵棉花糖雲。列車經過安靜的銀河橋，每一顆小星星都在安靜地眨眼睛。',
        nextNodeId: 'sl-7',
      },
      'sl-7': {
        nodeId: 'sl-7',
        rev: 2,
        isMainline: true,
        art: '/art/dream-harbor.jpg',
        video: '/video/starlight-cabin.mp4',
        audio: '/audio/sl-7.m4a',
        tokens: parseAnnotated(
          '夜(ㄧㄝˋ)風(ㄈㄥ)輕(ㄑㄧㄥ)輕(ㄑㄧㄥ)吹(ㄔㄨㄟ)過(ㄍㄨㄛˋ)車(ㄔㄜ)頂(ㄉㄧㄥˇ)，把(ㄅㄚˇ)白(ㄅㄞˊ)天(ㄊㄧㄢ)所(ㄙㄨㄛˇ)有(ㄧㄡˇ)的(˙ㄉㄜ)小(ㄒㄧㄠˇ)煩(ㄈㄢˊ)惱(ㄋㄠˇ)都(ㄉㄡ)吹(ㄔㄨㄟ)得(˙ㄉㄜ)遠(ㄩㄢˇ)遠(ㄩㄢˇ)的(˙ㄉㄜ)。深(ㄕㄣ)深(ㄕㄣ)吸(ㄒㄧ)一(ㄧˋ)口(ㄎㄡˇ)氣(ㄑㄧˋ)，再(ㄗㄞˋ)慢(ㄇㄢˋ)慢(ㄇㄢˋ)吐(ㄊㄨˇ)氣(ㄑㄧˋ)，整(ㄓㄥˇ)座(ㄗㄨㄛˋ)星(ㄒㄧㄥ)光(ㄍㄨㄤ)列(ㄌㄧㄝˋ)車(ㄔㄜ)都(ㄉㄡ)變(ㄅㄧㄢˋ)得(˙ㄉㄜ)好(ㄏㄠˇ)安(ㄢ)靜(ㄐㄧㄥˋ)、好(ㄏㄠˇ)安(ㄢ)心(ㄒㄧㄣ)。'
        ),
        ttsText:
          '夜風輕輕吹過車頂，把白天所有的小煩惱都吹得遠遠的。深深吸一口氣，再慢慢吐氣，整座星光列車都變得好安靜、好安心。',
        nextNodeId: 'sl-8',
      },
      'sl-8': {
        nodeId: 'sl-8',
        rev: 2,
        isMainline: true,
        isEnding: true,
        art: '/art/dream-harbor.jpg',
        video: '/video/starlight-cabin.mp4',
        audio: '/audio/sl-8.m4a',
        tokens: parseAnnotated(
          '星(ㄒㄧㄥ)光(ㄍㄨㄤ)列(ㄌㄧㄝˋ)車(ㄔㄜ)緩(ㄏㄨㄢˇ)緩(ㄏㄨㄢˇ)停(ㄊㄧㄥˊ)靠(ㄎㄠˋ)在(ㄗㄞˋ)平(ㄆㄧㄥˊ)靜(ㄐㄧㄥˋ)的(˙ㄉㄜ)夢(ㄇㄥˋ)境(ㄐㄧㄥˋ)港(ㄍㄤˇ)灣(ㄨㄢ)，月(ㄩㄝˋ)亮(ㄌㄧㄤˋ)溫(ㄨㄣ)柔(ㄖㄡˊ)地(˙ㄉㄜ)倒(ㄉㄠˋ)映(ㄧㄥˋ)在(ㄗㄞˋ)海(ㄏㄞˇ)面(ㄇㄧㄢˋ)上(ㄕㄤˋ)。蓋(ㄍㄞˋ)好(ㄏㄠˇ)小(ㄒㄧㄠˇ)被(ㄅㄟˋ)子(˙ㄗ)，閉(ㄅㄧˋ)上(ㄕㄤˋ)眼(ㄧㄢˇ)睛(ㄐㄧㄥ)，{childName}晚(ㄨㄢˇ)安(ㄢ)，明(ㄇㄧㄥˊ)天(ㄊㄧㄢ)見(ㄐㄧㄢˋ)。'
        ),
        ttsText:
          '星光列車緩緩停靠在平靜的夢境港灣，月亮溫柔地倒映在海面上。蓋好小被子，閉上眼睛，晚安，明天見。',
      },
    },
  },
];

export const STORIES: StoryBook[] = [...CLASSIC_STORIES, ...ORIGINAL_STORIES];

export interface CharacterCueEntry {
  story: StoryBook;
  nodeId: string;
  cue: StoryCue;
}

export function getAllCharacterCues(): CharacterCueEntry[] {
  const result: CharacterCueEntry[] = [];
  for (const story of STORIES) {
    for (const node of Object.values(story.nodes)) {
      if (!node.cues) continue;
      for (const cue of node.cues) {
        if (cue.kind === 'character') {
          result.push({ story, nodeId: node.nodeId, cue });
        }
      }
    }
  }
  return result;
}

export function getAllPreloadAudioPaths(): string[] {
  const paths = new Set<string>();
  paths.add(SLEEP_ALL_AUDIO_PATH);
  for (const story of STORIES) {
    paths.add(story.sleepFullAudio);
    for (const node of Object.values(story.nodes)) {
      paths.add(node.audio);
      if (node.cues) {
        for (const cue of node.cues) {
          paths.add(cue.audio);
        }
      }
    }
  }
  return Array.from(paths);
}
