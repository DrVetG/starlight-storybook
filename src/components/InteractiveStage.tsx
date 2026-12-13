import React from 'react';
import type { CompanionType, StoryNode } from '../types';
import { assetUrl } from '../lib/assetUrl';
import { CompanionBadge } from './CompanionBadge';

interface InteractiveStageProps {
  node: StoryNode;
  isNight: boolean;
  isPlaying: boolean;
  companionType: CompanionType;
  companionColor: string;
  /** 0..100（吹氣風力） */
  blowProgress: number;
  /** 0..3（拍手次數） */
  clapCount: number;
  /** 互動是否已過關 */
  interactionDone: boolean;
  children?: React.ReactNode;
}

/**
 * 動態繪本舞台：
 * - 背景具極緩慢 Ken Burns 鏡頭呼吸與柔和星光微粒
 * - 每個互動頁皆具真實即時視覺回饋（吹飛稻草屋/木頭屋、吹散海上白霧、拍手嚇跑大野狼、拍手綻放珍珠貝殼）
 */
export const InteractiveStage: React.FC<InteractiveStageProps> = ({
  node,
  isNight,
  isPlaying,
  companionType,
  companionColor,
  blowProgress,
  clapCount,
  interactionDone,
  children,
}) => {
  const isBlowHouse = node.nodeId === 'pig-3' || node.nodeId === 'pig-4';
  const isWoodHouse = node.nodeId === 'pig-4';
  const isClapWolf = node.nodeId === 'pig-8';
  const isBlowMist = node.nodeId === 'mer-3';
  const isClapShell = node.nodeId === 'mer-9';

  const isBlowingNow = blowProgress > 5 && !interactionDone;

  return (
    <div className="relative w-full aspect-video rounded-3xl overflow-hidden shadow-xl border border-amber-200/25 bg-[#1b2547] select-none">
      {/* 1. 真繪本動畫影片背景（優先播無聲循環 .mp4，無影片時回退緩慢動態水彩底圖） */}
      {node.video ? (
        <video
          key={node.video}
          src={assetUrl(node.video)}
          poster={assetUrl(node.art)}
          autoPlay
          loop
          muted
          playsInline
          className={`w-full h-full object-cover transition-all duration-700 ${
            isNight ? 'brightness-80' : 'brightness-100'
          }`}
        />
      ) : (
        <img
          src={assetUrl(node.art)}
          alt="繪本插畫"
          className={`w-full h-full object-cover animate-ken-burns transition-all duration-700 ${
            isNight ? 'brightness-80' : 'brightness-100'
          } ${isPlaying ? 'scale-[1.02]' : ''}`}
        />
      )}

      {/* 2. 常駐低刺激柔和星光微粒 */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <span
          className="absolute top-[16%] left-[18%] w-2 h-2 rounded-full bg-amber-200/80 blur-[0.5px] animate-soft-twinkle"
          style={{ animationDelay: '0s' }}
        />
        <span
          className="absolute top-[24%] right-[24%] w-2.5 h-2.5 rounded-full bg-amber-100/80 blur-[0.5px] animate-soft-twinkle"
          style={{ animationDelay: '1.4s' }}
        />
        <span
          className="absolute top-[42%] left-[72%] w-1.5 h-1.5 rounded-full bg-sky-100/80 animate-soft-twinkle"
          style={{ animationDelay: '2.6s' }}
        />
      </div>

      {/* 3A. 互動特效：《三隻小豬》吹倒稻草屋 / 木頭屋 */}
      {isBlowHouse && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {/* 左側大野狼吹氣角色與風線 */}
          <div className="absolute left-6 sm:left-10 bottom-16 flex items-center gap-2">
            <div
              className={`text-5xl sm:text-6xl drop-shadow-lg transition-transform duration-200 ${
                isBlowingNow ? 'scale-115 -rotate-6' : ''
              }`}
            >
              🐺
            </div>
            {isBlowingNow && (
              <div className="flex flex-col gap-1.5">
                <div className="w-20 h-1.5 rounded-full bg-white/80 animate-wind-dash" />
                <div
                  className="w-28 h-2 rounded-full bg-sky-100/90 animate-wind-dash"
                  style={{ animationDelay: '0.2s' }}
                />
                <div
                  className="w-16 h-1.5 rounded-full bg-white/75 animate-wind-dash"
                  style={{ animationDelay: '0.4s' }}
                />
              </div>
            )}
          </div>

          {/* 中央可被吹飛的小屋（隨吹氣劇烈搖晃，過關直接飛出右上角！） */}
          <div
            className={`transition-all duration-700 ease-in ${
              interactionDone
                ? 'translate-x-[160%] -translate-y-[120%] rotate-[55deg] opacity-0 scale-75'
                : isBlowingNow
                  ? 'animate-house-shake'
                  : ''
            }`}
          >
            <div className="relative flex flex-col items-center">
              <div className="text-6xl sm:text-7xl drop-shadow-2xl">
                {isWoodHouse ? '🪵' : '🌾'}
              </div>
              <div className="mt-1 px-3 py-0.5 rounded-full bg-[#141c36]/75 text-amber-200 text-xs font-bold">
                {isWoodHouse ? '豬二哥的木頭屋' : '豬大哥的稻草屋'}
              </div>
            </div>
          </div>

          {/* 過關後出現逃跑的小豬 */}
          {interactionDone && (
            <div className="absolute right-24 bottom-16 flex items-center gap-2 animate-bounce">
              <span className="text-4xl sm:text-5xl drop-shadow-lg">🐷💨</span>
              <span className="px-3 py-1 rounded-full bg-amber-300 text-[#141c36] text-xs font-extrabold shadow">
                快跑去躲起來！
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3B. 互動特效：《三隻小豬》拍手嚇跑大野狼 */}
      {isClapWolf && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {/* 拍手聲波圓環 */}
          {clapCount > 0 && !interactionDone && (
            <div
              key={clapCount}
              className="absolute w-28 h-28 rounded-full border-4 border-amber-300/90 animate-clap-ripple flex items-center justify-center"
            >
              <span className="text-2xl font-extrabold text-amber-200 drop-shadow">啪！</span>
            </div>
          )}

          {/* 大野狼隨拍手往右退縮，第 3 下直接驚慌逃出畫面！ */}
          <div
            className="transition-all duration-500 ease-out flex flex-col items-center"
            style={{
              transform: interactionDone
                ? 'translateX(260%) translateY(-40%) rotate(28deg) scale(0.7)'
                : `translateX(${clapCount * 42}px) rotate(${clapCount * 6}deg)`,
              opacity: interactionDone ? 0 : 1,
            }}
          >
            <span className="text-6xl sm:text-7xl drop-shadow-2xl">🐺</span>
            <span className="mt-1 px-3 py-0.5 rounded-full bg-rose-500/85 text-white text-xs font-bold">
              {clapCount === 0 ? '大野狼在門口！' : clapCount === 1 ? '嚇了一跳！' : '快逃呀！'}
            </span>
          </div>

          {interactionDone && (
            <div className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-emerald-400/90 text-[#141c36] font-extrabold text-sm shadow-xl animate-bounce">
              <span className="text-2xl">🐷🐷🐷</span>
              <span>大野狼嚇跑囉！耶！</span>
            </div>
          )}
        </div>
      )}

      {/* 3C. 互動特效：《小美人魚》吹散海上白霧 */}
      {isBlowMist && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* 隨吹氣進度漸漸散開的左右濃霧層 */}
          <div
            className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-slate-200/90 via-slate-100/80 to-transparent blur-xl transition-all duration-300"
            style={{
              opacity: interactionDone ? 0 : Math.max(0.05, 0.92 - blowProgress / 110),
              transform: `translateX(-${interactionDone ? 100 : blowProgress * 0.85}%)`,
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-3/4 bg-gradient-to-l from-slate-200/90 via-slate-100/80 to-transparent blur-xl transition-all duration-300"
            style={{
              opacity: interactionDone ? 0 : Math.max(0.05, 0.92 - blowProgress / 110),
              transform: `translateX(${interactionDone ? 100 : blowProgress * 0.85}%)`,
            }}
          />

          {interactionDone && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-amber-300/95 text-[#141c36] text-xs font-extrabold shadow-lg">
              ✨ 濃霧散開，燈塔照亮大海了！
            </div>
          )}
        </div>
      )}

      {/* 3D. 互動特效：《小美人魚》拍手喚醒魔法珍珠貝殼 */}
      {isClapShell && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {clapCount > 0 && (
            <div
              key={clapCount}
              className="absolute w-32 h-32 rounded-full border-4 border-amber-200/90 animate-clap-ripple"
            />
          )}
          <div
            className={`relative flex flex-col items-center transition-all duration-500 ${
              interactionDone ? 'scale-125' : clapCount > 0 ? 'scale-110' : 'scale-95'
            }`}
          >
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500"
              style={{
                background: interactionDone
                  ? 'radial-gradient(circle, rgba(254,243,199,0.95) 0%, rgba(251,191,36,0.45) 55%, transparent 75%)'
                  : `radial-gradient(circle, rgba(254,243,199,${0.2 + clapCount * 0.2}) 0%, transparent 70%)`,
              }}
            >
              <span className="text-6xl drop-shadow-2xl">
                {interactionDone ? '🦪✨' : '🐚'}
              </span>
            </div>
            <span className="mt-1 px-3 py-0.5 rounded-full bg-[#141c36]/80 text-amber-200 text-xs font-bold">
              {interactionDone ? '魔法海螺打開，歌聲飛回來了！' : `震動海螺 ${clapCount} / 3`}
            </span>
          </div>
        </div>
      )}

      {/* 底部漸層與控制插槽 */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
      {children}

      {/* 右下角小精靈夥伴徽章 */}
      <div className="absolute bottom-3 right-3">
        <CompanionBadge type={companionType} color={companionColor} size={76} />
      </div>
    </div>
  );
};
