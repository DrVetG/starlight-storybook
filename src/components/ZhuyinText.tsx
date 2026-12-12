import React from 'react';
import type { RubyToken } from '../types';

interface ZhuyinTextProps {
  tokens: RubyToken[];
  childNameTokens: RubyToken[];
  showZhuyin: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function splitBpmf(bpmf: string): { lightTone: boolean; symbols: string[]; sideTone: string } {
  let lightTone = false;
  let sideTone = '';
  const symbols: string[] = [];

  for (const ch of Array.from(bpmf)) {
    if (ch === '˙') {
      lightTone = true;
    } else if (ch === 'ˊ' || ch === 'ˇ' || ch === 'ˋ') {
      sideTone = ch;
    } else {
      symbols.push(ch);
    }
  }
  return { lightTone, symbols, sideTone };
}

/**
 * 台灣國語課本標準「字右側直排注音」元件（DOM 分層定位，不依賴系統字型預設橫排 <ruby>）：
 * - 輕聲「˙」精準置於直排注音最上方
 * - 二、三、四聲「ˊ ˇ ˋ」置於直排注音右側
 * - 標點、英文或無注音字元不渲染注音欄，絕不留空白格
 */
export const ZhuyinText: React.FC<ZhuyinTextProps> = ({
  tokens,
  childNameTokens,
  showZhuyin,
  size = 'md',
  className = '',
}) => {
  const expanded: RubyToken[] = [];
  for (const tok of tokens) {
    if (tok.char === '{childName}') {
      expanded.push(...childNameTokens);
    } else {
      expanded.push(tok);
    }
  }

  const charSizeClass =
    size === 'lg'
      ? 'text-2xl sm:text-3xl leading-snug'
      : size === 'sm'
        ? 'text-base sm:text-lg leading-snug'
        : 'text-xl sm:text-2xl leading-relaxed';

  const bpmfSizeClass =
    size === 'lg'
      ? 'text-[11px] leading-[1.05]'
      : size === 'sm'
        ? 'text-[9px] leading-[1.02]'
        : 'text-[10px] leading-[1.04]';

  return (
    <span className={`inline-flex flex-wrap items-center gap-y-2 ${className}`}>
      {expanded.map((tok, idx) => {
        const hasBpmf = showZhuyin && Boolean(tok.bpmf && tok.bpmf.trim().length > 0);
        if (!hasBpmf) {
          return (
            <span key={idx} className={`inline-flex items-center ${charSizeClass}`}>
              {tok.char}
            </span>
          );
        }

        const { lightTone, symbols, sideTone } = splitBpmf(tok.bpmf!);
        return (
          <span
            key={idx}
            className="inline-flex items-center mr-[3px]"
            aria-label={tok.char}
          >
            <span className={`${charSizeClass} font-medium`}>{tok.char}</span>
            <span
              aria-hidden="true"
              className={`inline-flex items-center ml-[1px] select-none opacity-85 ${bpmfSizeClass}`}
            >
              <span className="inline-flex flex-col items-center justify-center">
                {lightTone && (
                  <span className="text-[10px] leading-none -mb-[2px] font-bold">˙</span>
                )}
                {symbols.map((sym, sIdx) => (
                  <span key={sIdx} className="block leading-[1.02]">
                    {sym}
                  </span>
                ))}
              </span>
              {sideTone && (
                <span className="inline-block ml-[0.5px] self-center text-[10px] leading-none font-bold">
                  {sideTone}
                </span>
              )}
            </span>
          </span>
        );
      })}
    </span>
  );
};
