import React from 'react';
import type { CompanionType } from '../types';

interface CompanionBadgeProps {
  type: CompanionType;
  color: string;
  size?: number;
  className?: string;
}

/**
 * 清晰向量小精靈夥伴徽章（自帶柔和圓形星光墊底，確保疊加於任何場景右下角都不互蓋）
 */
export const CompanionBadge: React.FC<CompanionBadgeProps> = ({
  type,
  color,
  size = 84,
  className = '',
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-full bg-[#151e3a]/65 backdrop-blur-sm border-2 border-amber-200/60 shadow-lg flex items-center justify-center p-1.5 animate-gentle-float ${className}`}
      title={type === 'owl' ? '小雲朵貓頭鷹夥伴' : '星光小狐狸夥伴'}
    >
      {type === 'owl' ? (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* 小雲朵貓頭鷹 */}
          <ellipse cx="50" cy="58" rx="31" ry="30" fill={color} stroke="#475569" strokeWidth="2.5" />
          <path d="M27 36 L34 22 L43 32 Z" fill={color} stroke="#475569" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M73 36 L66 22 L57 32 Z" fill={color} stroke="#475569" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="50" cy="68" rx="18" ry="15" fill="#fffdf7" opacity="0.9" />
          {/* 翅膀 */}
          <path d="M19 56 Q13 68 24 76" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <path d="M81 56 Q87 68 76 76" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          {/* 大眼睛 */}
          <circle cx="38" cy="48" r="10" fill="#ffffff" stroke="#475569" strokeWidth="2" />
          <circle cx="62" cy="48" r="10" fill="#ffffff" stroke="#475569" strokeWidth="2" />
          <circle cx="39" cy="48" r="4.5" fill="#1e293b" />
          <circle cx="61" cy="48" r="4.5" fill="#1e293b" />
          <circle cx="40.5" cy="46.5" r="1.5" fill="#ffffff" />
          <circle cx="62.5" cy="46.5" r="1.5" fill="#ffffff" />
          {/* 嘴巴與腮紅 */}
          <polygon points="46,55 54,55 50,62" fill="#f59e0b" stroke="#475569" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="29" cy="56" r="3.5" fill="#fda4af" opacity="0.65" />
          <circle cx="71" cy="56" r="3.5" fill="#fda4af" opacity="0.65" />
          {/* 頭頂小星星 */}
          <path d="M50 14 L52 19 L57 19 L53 22 L54.5 27 L50 24 L45.5 27 L47 22 L43 19 L48 19 Z" fill="#fde68a" />
        </svg>
      ) : (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* 星光小狐狸 */}
          <path d="M22 44 L26 18 L44 34 Z" fill={color} stroke="#475569" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M78 44 L74 18 L56 34 Z" fill={color} stroke="#475569" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M27 38 L29 24 L39 34 Z" fill="#fffbeb" opacity="0.85" />
          <path d="M73 38 L71 24 L61 34 Z" fill="#fffbeb" opacity="0.85" />
          <ellipse cx="50" cy="56" rx="31" ry="26" fill={color} stroke="#475569" strokeWidth="2.5" />
          {/* 白色臉頰毛 */}
          <path d="M20 56 Q34 52 50 66 Q66 52 80 56 Q72 82 50 82 Q28 82 20 56 Z" fill="#fffdf7" opacity="0.95" />
          {/* 眼睛 */}
          <circle cx="37" cy="50" r="4.5" fill="#1e293b" />
          <circle cx="63" cy="50" r="4.5" fill="#1e293b" />
          <circle cx="38.5" cy="48.5" r="1.5" fill="#ffffff" />
          <circle cx="64.5" cy="48.5" r="1.5" fill="#ffffff" />
          {/* 小鼻子與微笑 */}
          <ellipse cx="50" cy="60" rx="4" ry="3" fill="#334155" />
          <path d="M44 66 Q50 71 56 66" fill="none" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="29" cy="59" r="3.8" fill="#fda4af" opacity="0.65" />
          <circle cx="71" cy="59" r="3.8" fill="#fda4af" opacity="0.65" />
          {/* 額頭小月亮 */}
          <path d="M52 36 A5 5 0 1 0 56 44 A4 4 0 1 1 52 36 Z" fill="#fde68a" />
        </svg>
      )}
    </div>
  );
};
