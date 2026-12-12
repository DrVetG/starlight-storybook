import React from 'react';
import { Share, PlusSquare, Smartphone } from 'lucide-react';

/**
 * Opus 終審必備防護：
 * iOS / iPadOS Safari 分頁與主畫面 PWA 儲存空間（IndexedDB / Cache Storage）彼此獨立。
 * 若不在主畫面安裝前直接攔截，媽媽在 Safari 預載或爸爸錄音後，加入主畫面會變成空白。
 */
export const IOSInstallGate: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#141c36] text-amber-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#1e294b] border border-amber-200/20 rounded-3xl p-7 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-300/20 text-amber-200 flex items-center justify-center">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-amber-100">請先加入主畫面再開始</h1>
            <p className="text-xs text-slate-300">保護爸爸的錄音與離線故事不會遺失</p>
          </div>
        </div>

        <div className="bg-[#141c36]/70 rounded-2xl p-4 text-sm text-slate-200 leading-relaxed space-y-2">
          <p>
            iPad / iPhone 的 Safari 瀏覽器分頁與主畫面 App 儲存空間各自獨立，且瀏覽器分頁 7 天未使用可能會自動清空錄音。
          </p>
          <p className="text-amber-200 font-medium">
            請先依以下 3 步驟加入主畫面，再從主畫面圖示打開使用：
          </p>
        </div>

        <ol className="space-y-4 text-sm">
          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-amber-300 text-[#141c36] font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <div className="pt-0.5">
              點擊 Safari 工具列的 <Share className="inline w-4 h-4 mx-1 text-amber-200" />
              <span className="font-semibold text-amber-100">「分享」</span>按鈕
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-amber-300 text-[#141c36] font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <div className="pt-0.5">
              往下滑選擇 <PlusSquare className="inline w-4 h-4 mx-1 text-amber-200" />
              <span className="font-semibold text-amber-100">「加入主畫面」</span>並點「新增」
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-amber-300 text-[#141c36] font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <div className="pt-0.5">
              回到桌面，點擊 <span className="font-semibold text-amber-100">「星光故事書」</span>圖示開啟（即可下載離線音檔與錄製爸爸聲音）
            </div>
          </li>
        </ol>
      </div>
    </div>
  );
};
