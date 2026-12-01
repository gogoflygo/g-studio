import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { PomodoroPhase, PomodoroSettings } from '../types/timer';

interface PomodoroPanelProps {
  phase: PomodoroPhase;
  cycle: number;
  settings: PomodoroSettings;
  todayCompletedFocusCount: number;
  onChangePhase: (phase: PomodoroPhase) => void;
  onUpdateSettings: (next: PomodoroSettings) => void;
  onResetCycle: () => void;
}

const PHASE_OPTIONS: { id: PomodoroPhase; label: string }[] = [
  { id: 'focus', label: '專注時間' },
  { id: 'shortBreak', label: '短休息' },
  { id: 'longBreak', label: '長休息' },
];

export const PomodoroPanel: React.FC<PomodoroPanelProps> = ({
  phase,
  cycle,
  settings,
  todayCompletedFocusCount,
  onChangePhase,
  onUpdateSettings,
  onResetCycle,
}) => {
  const adjustField = (
    key: 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'cyclesBeforeLongBreak',
    delta: number,
    min: number,
    max: number
  ) => {
    const nextVal = Math.max(min, Math.min(max, settings[key] + delta));
    onUpdateSettings({ ...settings, [key]: nextVal });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Phase Switcher */}
      <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
          目前階段
        </span>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
          {PHASE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangePhase(opt.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                phase === opt.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cycle Progress & Today Stats */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">番茄循環進度</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 font-mono-tabular">
            第 {cycle} / {settings.cyclesBeforeLongBreak} 輪
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500 dark:text-slate-400">今日完成專注</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 font-mono-tabular">
            {todayCompletedFocusCount} 次 · {todayCompletedFocusCount * settings.focusMinutes} 分鐘
          </div>
        </div>
      </div>

      {/* Cycle Bar Segments */}
      <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-1.5">
          {Array.from({ length: settings.cyclesBeforeLongBreak }, (_, idx) => {
            const stepNum = idx + 1;
            const isCurrent = stepNum === cycle && phase === 'focus';
            const isDone = stepNum < cycle || (stepNum === cycle && phase !== 'focus');
            return (
              <div
                key={stepNum}
                className={`h-2 flex-1 rounded-sm transition-colors ${
                  isDone
                    ? 'bg-orange-600 dark:bg-orange-500'
                    : isCurrent
                      ? 'bg-orange-400/70 dark:bg-orange-500/50'
                      : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            );
          })}
        </div>
        <button
          type="button"
          onClick={onResetCycle}
          className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          重設輪數
        </button>
      </div>

      {/* Duration Steppers */}
      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
        <div className="flex items-center justify-between px-5 py-3.5">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">專注時長</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">建議 25 至 50 分鐘</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustField('focusMinutes', -5, 5, 90)}
              aria-label="減少專注時長"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-16 text-center font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
              {settings.focusMinutes} 分
            </span>
            <button
              type="button"
              onClick={() => adjustField('focusMinutes', 5, 5, 90)}
              aria-label="增加專注時長"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">短休息</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">每輪專注後休息</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustField('shortBreakMinutes', -1, 1, 30)}
              aria-label="減少短休息時長"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-16 text-center font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
              {settings.shortBreakMinutes} 分
            </span>
            <button
              type="button"
              onClick={() => adjustField('shortBreakMinutes', 1, 1, 30)}
              aria-label="增加短休息時長"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">長休息</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              每 {settings.cyclesBeforeLongBreak} 輪觸發一次
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustField('longBreakMinutes', -5, 5, 45)}
              aria-label="減少長休息時長"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-16 text-center font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
              {settings.longBreakMinutes} 分
            </span>
            <button
              type="button"
              onClick={() => adjustField('longBreakMinutes', 5, 5, 45)}
              aria-label="增加長休息時長"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <label className="flex items-center justify-between px-5 py-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">自動切換下一階段</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">結束倒數後自動開始休息或專注</div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoStartNext}
            onChange={(e) =>
              onUpdateSettings({ ...settings, autoStartNext: e.target.checked })
            }
            className="w-4 h-4 accent-orange-600 rounded cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
};
