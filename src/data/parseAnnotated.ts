import type { RubyToken } from '../types';

/**
 * 將手工校對的「字(注音)」字串解析為 RubyToken[]，
 * 支援 `{childName}` 佔位符，標點符號自動不附注音。
 */
export function parseAnnotated(input: string): RubyToken[] {
  const tokens: RubyToken[] = [];
  let i = 0;
  while (i < input.length) {
    if (input.startsWith('{childName}', i)) {
      tokens.push({ char: '{childName}' });
      i += '{childName}'.length;
      continue;
    }
    const ch = input[i];
    if (input[i + 1] === '(') {
      const closeIdx = input.indexOf(')', i + 2);
      if (closeIdx !== -1) {
        const bpmf = input.slice(i + 2, closeIdx);
        tokens.push({ char: ch, bpmf });
        i = closeIdx + 1;
        continue;
      }
    }
    tokens.push({ char: ch });
    i += 1;
  }
  return tokens;
}
