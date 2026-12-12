import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { BACKUP_SIZE_WARNING_MB } from '../config/version';
import { getAllPreloadAudioPaths } from '../data/stories';
import { preloadAllAudioAtomic, verifyAllAudioCached } from '../lib/audioCache';
import {
  applyBackupPayload,
  buildBackupBundle,
  getTrashedRecordings,
  restoreFromTrash,
  validateBackupJson,
  type BackupValidationResult,
} from '../lib/db';
import { requestStoragePersistence } from '../lib/platform';
import { PRESET_CHILD_NAMES } from '../lib/settings';
import type { AppSettings, TrashedRecording } from '../types';

interface ParentZoneProps {
  settings: AppSettings;
  recordingCount: number;
  onUpdateSettings: (next: AppSettings) => void;
  onDataChanged: () => Promise<void>;
  onOfflineStatusChanged: (ready: boolean) => void;
  onExit: () => void;
}

export const ParentZone: React.FC<ParentZoneProps> = ({
  settings,
  recordingCount,
  onUpdateSettings,
  onDataChanged,
  onOfflineStatusChanged,
  onExit,
}) => {
  const [persistState, setPersistState] = useState<string>('檢查中');
  const [offlineReady, setOfflineReady] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [preloadError, setPreloadError] = useState('');

  // 兩段式備份狀態（防止 iOS await 後失去 user activation 導致 navigator.share 失敗）
  const [packing, setPacking] = useState(false);
  const [preparedBackup, setPreparedBackup] = useState<{
    blob: Blob;
    filename: string;
    sizeBytes: number;
    recordingCount: number;
  } | null>(null);
  const [backupMsg, setBackupMsg] = useState('');

  // 還原狀態
  const [pendingRestore, setPendingRestore] = useState<BackupValidationResult | null>(null);
  const [overwriteConfirmText, setOverwriteConfirmText] = useState('');
  const [restoreMsg, setRestoreMsg] = useState('');

  // 隔離區錄音
  const [trashList, setTrashList] = useState<TrashedRecording[]>([]);

  const allAudioPaths = getAllPreloadAudioPaths();

  const refreshLocalMeta = async () => {
    const [cached, trashed] = await Promise.all([
      verifyAllAudioCached(allAudioPaths),
      getTrashedRecordings(),
    ]);
    setOfflineReady(cached);
    onOfflineStatusChanged(cached);
    setTrashList(trashed);
  };

  useEffect(() => {
    requestStoragePersistence().then(setPersistState);
    refreshLocalMeta();
  }, []);

  const handlePreloadAll = async () => {
    setPreloadError('');
    setPreloadProgress({ loaded: 0, total: allAudioPaths.length });
    const res = await preloadAllAudioAtomic(allAudioPaths, (p) => {
      setPreloadProgress({ loaded: p.loaded, total: p.total });
    });
    setPreloadProgress(null);
    if (res.success) {
      await refreshLocalMeta();
    } else {
      setPreloadError(`有 ${res.failedUrls.length} 個音檔下載失敗，請確認網路後再點一次續傳。`);
    }
  };

  // 兩段式備份 Step 1：先打包計算大小
  const handlePackBackup = async () => {
    setPacking(true);
    setBackupMsg('');
    try {
      const bundle = await buildBackupBundle(settings);
      setPreparedBackup(bundle);
    } catch {
      setBackupMsg('打包備份失敗，請重試。');
    } finally {
      setPacking(false);
    }
  };

  // 兩段式備份 Step 2：在使用者點擊手勢內同步觸發 navigator.share({ files })，失敗降級下載
  const handleShareOrDownloadBackup = async () => {
    if (!preparedBackup) return;
    const { blob, filename } = preparedBackup;
    const file = new File([blob], filename, { type: 'application/json' });

    let shared = false;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: '星光故事書・爸爸聲音備份',
          files: [file],
        });
        shared = true;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
      }
    }

    if (!shared) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    }

    onUpdateSettings({ ...settings, lastBackupAt: Date.now() });
    setBackupMsg('備份檔已匯出！建議存到 iCloud 檔案或 AirDrop 至電腦留存。');
    setPreparedBackup(null);
  };

  const handleSelectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoreMsg('正在驗證備份格式與本機音訊解碼相容性...');
    setPendingRestore(null);
    setOverwriteConfirmText('');
    const text = await file.text();
    const res = await validateBackupJson(text);
    setPendingRestore(res);
    setRestoreMsg(res.valid ? '' : res.error || '驗證失敗');
  };

  const executeRestore = async (mode: 'merge' | 'overwrite') => {
    if (!pendingRestore?.payload) return;
    if (mode === 'overwrite' && overwriteConfirmText.trim() !== '覆寫') {
      setRestoreMsg('請先在下方輸入「覆寫」兩個字再執行覆寫還原。');
      return;
    }

    // 還原前強制自動匯出現有資料快照，避免誤操作覆蓋新錄音
    try {
      if (recordingCount > 0) {
        const snap = await buildBackupBundle(settings);
        const url = URL.createObjectURL(snap.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `auto-snapshot-before-restore-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
      }

      const { importedCount } = await applyBackupPayload(pendingRestore.payload, mode);
      onUpdateSettings({
        ...settings,
        ...pendingRestore.payload.settings,
      });
      await onDataChanged();
      setPendingRestore(null);
      setOverwriteConfirmText('');
      setRestoreMsg(`還原完成！共匯入 ${importedCount} 段爸爸錄音（睡前連續檔將於下次播放時自動重建）。`);
    } catch {
      setRestoreMsg('還原寫入失敗，原始資料未被破壞。');
    }
  };

  const handleRestoreTrashItem = async (key: string) => {
    await restoreFromTrash(key);
    await onDataChanged();
    await refreshLocalMeta();
  };

  const backupMb = preparedBackup ? preparedBackup.sizeBytes / 1024 / 1024 : 0;

  return (
    <div className="min-h-screen bg-[#141c36] text-amber-50 pb-14">
      <header className="sticky top-0 z-20 bg-[#141c36]/95 backdrop-blur border-b border-amber-200/15 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            返回書架
          </button>
          <h1 className="text-base font-bold text-amber-200">家長專區</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        {/* 1. 小朋友暱稱設定（不寫死於 repo，保護 6 歲孩子隱私） */}
        <section className="rounded-3xl bg-[#1e294b] border border-amber-200/15 p-5 space-y-4">
          <h2 className="text-sm font-bold text-amber-200">1. 小朋友專屬暱稱（僅存本機）</h2>
          <div className="flex flex-wrap gap-2">
            {PRESET_CHILD_NAMES.map((preset) => {
              const active =
                settings.childNameMode === 'preset' && settings.presetNameId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      childNameMode: 'preset',
                      presetNameId: preset.id,
                    })
                  }
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold border transition ${
                    active
                      ? 'bg-amber-300 text-[#141c36] border-amber-300'
                      : 'bg-[#141c36] text-amber-100 border-white/10'
                  }`}
                >
                  {preset.label}（附注音）
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={12}
              value={settings.customName}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  childNameMode: e.target.value.trim() ? 'custom' : 'preset',
                  customName: e.target.value,
                })
              }
              placeholder="或自由輸入暱稱（例如 Cathy，畫面不留注音空位）"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#141c36] border border-amber-200/20 text-sm text-white focus:outline-none focus:border-amber-300"
            />
          </div>
          <p className="text-[11px] text-slate-400">
            說明：預製語音全程使用溫柔第二人稱「妳／小冒險家」絕不穿幫；爸爸錄音時可直接喊出小朋友名字。
          </p>
        </section>

        {/* 2. 離線音檔原子預載與自我驗證 */}
        <section className="rounded-3xl bg-[#1e294b] border border-amber-200/15 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-amber-300" />
              <h2 className="text-sm font-bold text-amber-200">2. 離線故事音檔下載（共 {allAudioPaths.length} 檔）</h2>
            </div>
            {offlineReady ? (
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                已驗證可離線
              </span>
            ) : (
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200">
                尚未下載完整
              </span>
            )}
          </div>

          {preloadProgress && (
            <div className="space-y-1.5">
              <div className="w-full h-2.5 rounded-full bg-[#141c36] overflow-hidden">
                <div
                  className="h-full bg-amber-300 transition-all"
                  style={{ width: `${Math.round((preloadProgress.loaded / preloadProgress.total) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-slate-300">
                下載進度：{preloadProgress.loaded} / {preloadProgress.total}
              </p>
            </div>
          )}

          {preloadError && <p className="text-xs text-rose-300">{preloadError}</p>}

          <div className="flex items-center justify-between flex-wrap gap-2">
            <button
              type="button"
              disabled={preloadProgress !== null}
              onClick={handlePreloadAll}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 disabled:opacity-40 text-[#141c36] text-sm font-bold"
            >
              <RefreshCw className={`w-4 h-4 ${preloadProgress ? 'animate-spin' : ''}`} />
              {offlineReady ? '重新驗證 / 更新離線音檔' : '一鍵下載全部離線音檔（約 4.4MB）'}
            </button>
            <span className="text-[11px] text-slate-400">
              本機持久化儲存權限：{persistState}
            </span>
          </div>
        </section>

        {/* 3. 兩段式安全備份與還原（防 iOS share activation 過期與誤覆寫） */}
        <section className="rounded-3xl bg-[#1e294b] border border-amber-200/15 p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-sm font-bold text-amber-200">
              3. 爸爸聲音安全備份與還原（目前已存 {recordingCount} 段）
            </h2>
            <span className="text-[11px] text-slate-400">
              上次備份：
              {settings.lastBackupAt
                ? new Date(settings.lastBackupAt).toLocaleDateString('zh-TW')
                : '尚未備份'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!preparedBackup ? (
              <button
                type="button"
                disabled={packing}
                onClick={handlePackBackup}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#141c36] text-sm font-bold"
              >
                <Download className="w-4 h-4" />
                {packing ? '打包中...' : '步驟 1：打包爸爸聲音備份檔'}
              </button>
            ) : (
              <div className="w-full rounded-2xl bg-[#141c36] p-4 space-y-3 border border-amber-300/40">
                <p className="text-xs text-amber-100">
                  已打包完成：{preparedBackup.recordingCount} 段錄音，檔案大小約{' '}
                  <span className="font-bold">{backupMb.toFixed(2)} MB</span>（不含可重建的衍生合併 WAV）。
                </p>
                {backupMb > BACKUP_SIZE_WARNING_MB && (
                  <p className="text-xs text-rose-300 flex items-center gap-1">
                    <ShieldAlert className="w-4 h-4" />
                    檔案超過 {BACKUP_SIZE_WARNING_MB}MB，建議在穩定環境下儲存。
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleShareOrDownloadBackup}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#141c36] text-sm font-bold"
                  >
                    <Share2 className="w-4 h-4" />
                    步驟 2：分享 / 存入檔案
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreparedBackup(null)}
                    className="px-3 py-2 rounded-xl bg-white/10 text-xs"
                  >
                    取消
                  </button>
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer">
              <Upload className="w-4 h-4" />
              匯入備份檔還原
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleSelectRestoreFile}
                className="hidden"
              />
            </label>
          </div>

          {backupMsg && <p className="text-xs text-emerald-300">{backupMsg}</p>}
          {restoreMsg && <p className="text-xs text-amber-200">{restoreMsg}</p>}

          {pendingRestore?.valid && pendingRestore.payload && (
            <div className="rounded-2xl bg-[#141c36] border border-amber-300/30 p-4 space-y-3">
              <p className="text-xs text-amber-100">
                備份驗證通過：含 {pendingRestore.payload.recordings.length} 段錄音（匯出於{' '}
                {new Date(pendingRestore.payload.exportedAt).toLocaleString('zh-TW')}）。
              </p>
              {pendingRestore.incompatibleKeys.length > 0 && (
                <p className="text-xs text-rose-300">
                  注意：其中 {pendingRestore.incompatibleKeys.length} 段（{pendingRestore.incompatibleKeys.join('、')}）
                  在本裝置無法解碼（可能由不同作業系統錄製），還原後需重錄或以預製語音替補。
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => executeRestore('merge')}
                  className="px-4 py-2 rounded-xl bg-amber-300 text-[#141c36] text-xs font-bold"
                >
                  安全合併（保留較新錄音）
                </button>
              </div>
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={overwriteConfirmText}
                  onChange={(e) => setOverwriteConfirmText(e.target.value)}
                  placeholder="輸入「覆寫」以啟用覆寫還原"
                  className="px-3 py-1.5 rounded-lg bg-[#1e294b] border border-rose-400/30 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => executeRestore('overwrite')}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-500/80 hover:bg-rose-500 text-white text-xs font-bold"
                >
                  全部覆寫（自動先存快照）
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 4. 隔離區（刪除保護，可復原） */}
        {trashList.length > 0 && (
          <section className="rounded-3xl bg-[#1e294b] border border-white/10 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-300">
              4. 錄音隔離區（已移除但尚未永久刪除，可隨時救回）
            </h2>
            <div className="space-y-2">
              {trashList.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between bg-[#141c36] rounded-xl px-3.5 py-2.5 text-xs"
                >
                  <span>
                    {item.key}（{(item.durationMs / 1000).toFixed(1)} 秒）
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRestoreTrashItem(item.key)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-400/20 text-emerald-300 font-bold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    復原錄音
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
