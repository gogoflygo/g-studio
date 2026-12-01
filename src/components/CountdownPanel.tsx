import React, { useState } from 'react';
import { Plus, Play, Pause, RotateCcw, Trash2, Layers } from 'lucide-react';
import { ParallelTimer, TimerPreset } from '../types/timer';
import { formatCompactTime, formatDurationText } from '../utils/formatTime';

interface CountdownPanelProps {
  presets: TimerPreset[];
  activeTotalSeconds: number;
  onSelectPreset: (preset: TimerPreset) => void;
  onAddPreset: (label: string, seconds: number) => void;
  onDeletePreset: (id: string) => void;
  parallelTimers: ParallelTimer[];
  onAddParallelTimer: (label: string, seconds: number) => void;
  onToggleParallelTimer: (id: string) => void;
  onResetParallelTimer: (id: string) => void;
  onRemoveParallelTimer: (id: string) => void;
}

export const CountdownPanel: React.FC<CountdownPanelProps> = ({
  presets,
  activeTotalSeconds,
  onSelectPreset,
  onAddPreset,
  onDeletePreset,
  parallelTimers,
  onAddParallelTimer,
  onToggleParallelTimer,
  onResetParallelTimer,
  onRemoveParallelTimer,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newMinutes, setNewMinutes] = useState('5');
  const [newSeconds, setNewSeconds] = useState('0');
  const [subTab, setSubTab] = useState<'presets' | 'parallel'>('presets');

  const handleCreatePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(0, Math.min(999, parseInt(newMinutes || '0', 10) || 0));
    const secs = Math.max(0, Math.min(59, parseInt(newSeconds || '0', 10) || 0));
    const total = Math.max(1, mins * 60 + secs);
    const cleanLabel = newLabel.trim() || formatDurationText(total);

    if (subTab === 'parallel') {
      onAddParallelTimer(cleanLabel, total);
    } else {
      onAddPreset(cleanLabel, total);
    }
    setNewLabel('');
    setNewMinutes('5');
    setNewSeconds('0');
    setShowAddForm(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Sub-navigation segmented control */}
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('presets')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'presets'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            常用預設 ({presets.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('parallel')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'parallel'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            平行計時 ({parallelTimers.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {subTab === 'parallel' ? '新增平行' : '新增預設'}
        </button>
      </div>

      {/* Inline Add Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreatePreset}
          className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-3"
        >
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {subTab === 'parallel' ? '建立平行倒數計時器' : '儲存新的時間預設'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="名稱（例如：水波蛋、敷面膜）"
              maxLength={24}
              className="sm:col-span-6 px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-orange-600 dark:focus:border-orange-500 text-slate-900 dark:text-slate-100"
            />
            <div className="sm:col-span-3 flex items-center gap-1">
              <input
                type="number"
                min={0}
                max={999}
                value={newMinutes}
                onChange={(e) => setNewMinutes(e.target.value)}
                aria-label="分鐘"
                className="w-full px-2.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-orange-600 text-slate-900 dark:text-slate-100"
              />
              <span className="text-xs text-slate-500 shrink-0">分</span>
            </div>
            <div className="sm:col-span-3 flex items-center gap-1">
              <input
                type="number"
                min={0}
                max={59}
                value={newSeconds}
                onChange={(e) => setNewSeconds(e.target.value)}
                aria-label="秒數"
                className="w-full px-2.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-orange-600 text-slate-900 dark:text-slate-100"
              />
              <span className="text-xs text-slate-500 shrink-0">秒</span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium bg-orange-600 text-white hover:bg-orange-700 rounded-lg transition-colors cursor-pointer"
            >
              {subTab === 'parallel' ? '建立計時器' : '儲存預設'}
            </button>
          </div>
        </form>
      )}

      {/* Presets List */}
      {subTab === 'presets' ? (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 overflow-y-auto max-h-[420px]">
          {presets.map((preset) => {
            const isSelected = activeTotalSeconds === preset.seconds;
            return (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className="flex-1 flex items-center justify-between text-left min-w-0 py-1 cursor-pointer group"
                >
                  <div className="min-w-0 pr-3">
                    <div
                      className={`text-sm font-medium truncate transition-colors ${
                        isSelected
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-slate-900 dark:text-slate-100 group-hover:text-orange-600 dark:group-hover:text-orange-400'
                      }`}
                    >
                      {preset.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {preset.category} · {formatDurationText(preset.seconds)}
                    </div>
                  </div>
                  <span className="font-mono-tabular text-sm font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                    {formatCompactTime(preset.seconds * 1000)}
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onAddParallelTimer(preset.label, preset.seconds);
                      setSubTab('parallel');
                    }}
                    title="加入平行計時器"
                    aria-label={`將 ${preset.label} 加入平行計時器`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                  </button>
                  {preset.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeletePreset(preset.id)}
                      title="刪除自訂預設"
                      aria-label={`刪除 ${preset.label}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Parallel Multi-Timers List */
        <div className="flex-1 overflow-y-auto max-h-[420px]">
          {parallelTimers.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                尚未建立平行計時器
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
                可同時追蹤多項倒數任務（例如料理多個步驟、多組實驗或會議議程），互不干擾主計時器。
              </p>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                建立第一組平行計時
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {parallelTimers.map((timer) => {
                const pct = Math.max(
                  0,
                  Math.min(100, (timer.remainingMs / (timer.totalSeconds * 1000)) * 100)
                );
                return (
                  <div key={timer.id} className="px-5 py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {timer.label}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {timer.isCompleted
                            ? '已完成 · 時間到'
                            : timer.isRunning
                              ? '進行中'
                              : '已暫停'}{' '}
                          · 設定 {formatDurationText(timer.totalSeconds)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono-tabular text-lg font-semibold ${
                            timer.isCompleted
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {formatCompactTime(Math.ceil(timer.remainingMs / 1000) * 1000)}
                        </span>
                      </div>
                    </div>

                    {/* Progress bar + Actions */}
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-150 ${
                            timer.isCompleted
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-orange-600 dark:bg-orange-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {!timer.isCompleted && (
                          <button
                            type="button"
                            onClick={() => onToggleParallelTimer(timer.id)}
                            aria-label={timer.isRunning ? '暫停' : '開始'}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            {timer.isRunning ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onResetParallelTimer(timer.id)}
                          aria-label="重設"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveParallelTimer(timer.id)}
                          aria-label="移除"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
