import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import {
  loadParentLockState,
  recordParentLockFailure,
  resetParentLockState,
} from '../lib/settings';

interface ParentLockModalProps {
  title?: string;
  onUnlocked: () => void;
  onCancel: () => void;
}

function generateQuestion() {
  const isAdd = Math.random() > 0.4;
  if (isAdd) {
    const a = Math.floor(Math.random() * 40) + 18;
    const b = Math.floor(Math.random() * 35) + 14;
    return { text: `${a} + ${b} = ?`, answer: a + b };
  }
  const a = Math.floor(Math.random() * 45) + 45;
  const b = Math.floor(Math.random() * 28) + 12;
  return { text: `${a} - ${b} = ?`, answer: a - b };
}

export const ParentLockModal: React.FC<ParentLockModalProps> = ({
  title = '家長專區驗證',
  onUnlocked,
  onCancel,
}) => {
  const [question, setQuestion] = useState(generateQuestion);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const [lockState, setLockState] = useState(loadParentLockState);

  const remainingSec = Math.max(0, Math.ceil((lockState.lockedUntil - now) / 1000));

  useEffect(() => {
    if (remainingSec <= 0) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [remainingSec]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (remainingSec > 0) return;
    const val = Number.parseInt(input.trim(), 10);
    if (val === question.answer) {
      resetParentLockState();
      onUnlocked();
      return;
    }
    const next = recordParentLockFailure();
    setLockState(next);
    setNow(Date.now());
    setInput('');
    setQuestion(generateQuestion());
    if (next.lockedUntil > Date.now()) {
      setError('連續答錯 3 次，請稍候冷卻後再試。');
    } else {
      setError(`答案不正確（剩餘 ${3 - next.failCount} 次機會）`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#1e294b] text-amber-50 border border-amber-200/20 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-200 font-bold">
            <Lock className="w-5 h-5" />
            <span>{title}</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-full hover:bg-white/10 text-slate-300"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-300">請爸爸或媽媽解開這題算術題以進入：</p>

        <div className="text-center py-4 bg-[#141c36] rounded-2xl text-2xl font-bold tracking-wider text-amber-100">
          {question.text}
        </div>

        {remainingSec > 0 ? (
          <div className="text-center text-sm text-rose-300 py-2">
            答錯次數過多，請等待 {remainingSec} 秒後再試
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="number"
              inputMode="numeric"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="輸入答案"
              autoFocus
              className="w-full px-4 py-3 rounded-xl bg-[#141c36] border border-amber-200/30 text-center text-xl font-bold text-white focus:outline-none focus:border-amber-300"
            />
            {error && <p className="text-xs text-rose-300 text-center">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#141c36] font-bold transition"
            >
              確認解鎖
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
