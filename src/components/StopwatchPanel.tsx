import React from 'react';
import { Download, Trash2 } from 'lucide-react';
import { LapRecord } from '../types/timer';
import { exportLapsToCsv, formatCompactTime } from '../utils/formatTime';

interface StopwatchPanelProps {
  laps: LapRecord[];
  onClearLaps: () => void;
}

export const StopwatchPanel: React.FC<StopwatchPanelProps> = ({
  laps,
  onClearLaps,
}) => {
  const splitTimes = laps.map((l) => l.splitMs);
  const minSplit = splitTimes.length >= 2 ? Math.min(...splitTimes) : null;
  const maxSplit = splitTimes.length >= 2 ? Math.max(...splitTimes) : null;
  const avgSplit =
    splitTimes.length > 0
      ? splitTimes.reduce((acc, v) => acc + v, 0) / splitTimes.length
      : null;

  return (
    <div className="flex flex-col h-full">
      {/* Header & Actions */}
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          分圈紀錄 ({laps.length})
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={laps.length === 0}
            onClick={() => exportLapsToCsv(laps)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            匯出 CSV
          </button>
          <button
            type="button"
            disabled={laps.length === 0}
            onClick={onClearLaps}
            aria-label="清除分圈紀錄"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            清除
          </button>
        </div>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
        <div className="px-4 py-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">最快單圈</div>
          <div className="text-sm font-semibold font-mono-tabular text-emerald-700 dark:text-emerald-400 mt-0.5">
            {minSplit !== null ? formatCompactTime(minSplit, true) : '--:--.--'}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">平均單圈</div>
          <div className="text-sm font-semibold font-mono-tabular text-slate-900 dark:text-slate-100 mt-0.5">
            {avgSplit !== null ? formatCompactTime(avgSplit, true) : '--:--.--'}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">最慢單圈</div>
          <div className="text-sm font-semibold font-mono-tabular text-amber-700 dark:text-amber-400 mt-0.5">
            {maxSplit !== null ? formatCompactTime(maxSplit, true) : '--:--.--'}
          </div>
        </div>
      </div>

      {/* Laps Table or Empty State */}
      {laps.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            尚無分圈紀錄
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
            啟動碼錶後點擊「分圈」或按下鍵盤 <span className="font-mono-tabular font-semibold">L</span> 鍵，即可記錄每段圈速並自動標示最快與最慢單圈。
          </p>
        </div>
      ) : (
        <div className="overflow-y-auto max-h-[340px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-5">圈次</th>
                <th className="py-2.5 px-3 text-right">單圈時間</th>
                <th className="py-2.5 px-5 text-right">累計時間</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
              {laps.map((lap) => {
                const isFastest = minSplit !== null && lap.splitMs === minSplit && minSplit !== maxSplit;
                const isSlowest = maxSplit !== null && lap.splitMs === maxSplit && minSplit !== maxSplit;

                return (
                  <tr
                    key={lap.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-2.5 px-5 font-mono-tabular text-slate-700 dark:text-slate-300">
                      <span>#{String(lap.lapNumber).padStart(2, '0')}</span>
                      {isFastest && (
                        <span className="ml-2 text-xs font-sans font-medium text-emerald-700 dark:text-emerald-400">
                          · 最快
                        </span>
                      )}
                      {isSlowest && (
                        <span className="ml-2 text-xs font-sans font-medium text-amber-700 dark:text-amber-400">
                          · 最慢
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-tabular font-medium ${
                        isFastest
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : isSlowest
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {formatCompactTime(lap.splitMs, true)}
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono-tabular text-slate-500 dark:text-slate-400">
                      {formatCompactTime(lap.totalMs, true)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
