import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { SessionLogItem } from '../types/timer';
import { formatClockTimestamp, formatDurationText } from '../utils/formatTime';

interface SessionHistorySectionProps {
  logs: SessionLogItem[];
  onClearLogs: () => void;
}

export const SessionHistorySection: React.FC<SessionHistorySectionProps> = ({
  logs,
  onClearLogs,
}) => {
  const [filter, setFilter] = useState<'all' | 'countdown' | 'pomodoro'>('all');

  const filteredLogs = logs.filter((item) =>
    filter === 'all' ? true : item.mode === filter
  );

  const totalSeconds = filteredLogs.reduce((acc, item) => acc + item.durationSeconds, 0);

  return (
    <section
      id="session-history"
      className="bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            計時完成紀錄
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
            共 {filteredLogs.length} 筆 · 累計 {formatDurationText(totalSeconds)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              全部
            </button>
            <button
              type="button"
              onClick={() => setFilter('countdown')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'countdown'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              倒數計時
            </button>
            <button
              type="button"
              onClick={() => setFilter('pomodoro')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'pomodoro'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              番茄鐘
            </button>
          </div>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              清除紀錄
            </button>
          )}
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            目前尚無完成紀錄
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            每當一輪倒數計時或番茄鐘結束時，系統會自動記錄於此以追蹤時間分配。
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 max-h-[280px] overflow-y-auto">
          {filteredLogs.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 px-6 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {item.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {item.mode === 'pomodoro'
                    ? item.phase === 'focus'
                      ? '番茄鐘專注'
                      : '番茄鐘休息'
                    : '倒數計時'}{' '}
                  · 完成於 {formatClockTimestamp(item.completedAt)}
                </div>
              </div>
              <div className="font-mono-tabular text-sm font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                {formatDurationText(item.durationSeconds)}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
