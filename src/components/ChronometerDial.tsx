import React, { useState, useEffect } from 'react';
import { ChevronUp, ChevronDown, Check, Edit3 } from 'lucide-react';
import { TimerMode, PomodoroPhase } from '../types/timer';
import { formatCountdown, formatStopwatch } from '../utils/formatTime';

interface ChronometerDialProps {
  mode: TimerMode;
  isRunning: boolean;
  isCompleted: boolean;
  remainingMs: number;
  totalSeconds: number;
  stopwatchMs: number;
  pomodoroPhase: PomodoroPhase;
  pomodoroCycle: number;
  totalCycles: number;
  label: string;
  onLabelChange: (val: string) => void;
  onSetCountdownSeconds: (seconds: number) => void;
  isFullscreen?: boolean;
}

const PHASE_LABELS: Record<PomodoroPhase, string> = {
  focus: '專注時間',
  shortBreak: '短休息',
  longBreak: '長休息',
};

export const ChronometerDial: React.FC<ChronometerDialProps> = ({
  mode,
  isRunning,
  isCompleted,
  remainingMs,
  totalSeconds,
  stopwatchMs,
  pomodoroPhase,
  pomodoroCycle,
  totalCycles,
  label,
  onLabelChange,
  onSetCountdownSeconds,
  isFullscreen = false,
}) => {
  const [isEditingTime, setIsEditingTime] = useState(false);
  const [editHours, setEditHours] = useState('00');
  const [editMinutes, setEditMinutes] = useState('05');
  const [editSeconds, setEditSeconds] = useState('00');

  const canEditCountdown = mode === 'countdown' && !isRunning;

  useEffect(() => {
    if (isRunning) {
      setIsEditingTime(false);
    }
  }, [isRunning]);

  const openEditor = () => {
    if (!canEditCountdown) return;
    const totalSec = Math.ceil(remainingMs / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    setEditHours(String(h).padStart(2, '0'));
    setEditMinutes(String(m).padStart(2, '0'));
    setEditSeconds(String(s).padStart(2, '0'));
    setIsEditingTime(true);
  };

  const commitEditor = () => {
    const h = Math.max(0, Math.min(99, parseInt(editHours || '0', 10) || 0));
    const m = Math.max(0, Math.min(59, parseInt(editMinutes || '0', 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(editSeconds || '0', 10) || 0));
    const nextTotal = Math.max(1, h * 3600 + m * 60 + s);
    onSetCountdownSeconds(nextTotal);
    setIsEditingTime(false);
  };

  const stepUnit = (unit: 'h' | 'm' | 's', delta: number) => {
    if (!canEditCountdown) return;
    const current = Math.ceil(remainingMs / 1000);
    const step = unit === 'h' ? 3600 : unit === 'm' ? 60 : 1;
    const next = Math.max(1, Math.min(99 * 3600 + 59 * 60 + 59, current + delta * step));
    onSetCountdownSeconds(next);
  };

  // Compute progress fraction [0, 1]
  let progress = 1;
  if (mode === 'countdown' || mode === 'pomodoro') {
    const totalMs = Math.max(1000, totalSeconds * 1000);
    progress = Math.max(0, Math.min(1, remainingMs / totalMs));
  } else {
    // Stopwatch sweeps once every 60 seconds
    progress = (stopwatchMs % 60000) / 60000;
  }

  const size = 360;
  const center = size / 2;
  const radius = 152;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    mode === 'stopwatch'
      ? circumference * (1 - progress)
      : circumference * (1 - progress);

  const formatted =
    mode === 'stopwatch'
      ? formatStopwatch(stopwatchMs)
      : formatCountdown(remainingMs);

  // Determine accent color based on semantic state (paired with explicit text labels)
  const strokeAccentClass = isCompleted
    ? 'stroke-emerald-600 dark:stroke-emerald-400'
    : mode === 'pomodoro' && pomodoroPhase !== 'focus'
      ? 'stroke-teal-600 dark:stroke-teal-400'
      : 'stroke-orange-600 dark:stroke-orange-500';

  const statusText = (() => {
    if (isCompleted) return '計時完成 · 已觸發提醒';
    if (mode === 'countdown') {
      return isRunning ? '倒數計時 · 進行中' : '倒數計時 · 待命';
    }
    if (mode === 'pomodoro') {
      const stateWord = isRunning ? '進行中' : '已暫停';
      return `${PHASE_LABELS[pomodoroPhase]} · 第 ${pomodoroCycle} / ${totalCycles} 輪 · ${stateWord}`;
    }
    return isRunning ? '精密碼錶 · 計時中' : stopwatchMs > 0 ? '精密碼錶 · 已暫停' : '精密碼錶 · 待命';
  })();

  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angleDeg = i * 6 - 90;
    const angleRad = (angleDeg * Math.PI) / 180;
    const isMajor = i % 5 === 0;
    const innerR = isMajor ? 131 : 136;
    const outerR = 141;
    const x1 = center + innerR * Math.cos(angleRad);
    const y1 = center + innerR * Math.sin(angleRad);
    const x2 = center + outerR * Math.cos(angleRad);
    const y2 = center + outerR * Math.sin(angleRad);
    return { i, isMajor, x1, y1, x2, y2 };
  });

  // Tip position of active arc
  const activeAngleRad = ((progress * 360 - 90) * Math.PI) / 180;
  const tipX = center + radius * Math.cos(activeAngleRad);
  const tipY = center + radius * Math.sin(activeAngleRad);

  return (
    <div className="flex flex-col items-center w-full">
      {/* Editable session label above dial */}
      <div className="mb-4 w-full max-w-xs flex items-center justify-center">
        {mode !== 'stopwatch' ? (
          <div className="relative flex items-center w-full justify-center group">
            <input
              type="text"
              value={label}
              onChange={(e) => onLabelChange(e.target.value)}
              maxLength={28}
              aria-label="計時任務名稱"
              placeholder={mode === 'pomodoro' ? '輸入本次專注目標…' : '輸入計時名稱（例如：手沖咖啡）'}
              className="w-full text-center text-sm font-medium bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-orange-600 dark:focus:border-orange-500 focus:outline-none py-1.5 px-6 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 transition-colors"
            />
            <Edit3
              aria-hidden="true"
              className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none absolute right-1"
            />
          </div>
        ) : (
          <div className="py-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
            分段計時與極速分析
          </div>
        )}
      </div>

      {/* Precision SVG Dial */}
      <div
        className={`relative flex items-center justify-center select-none ${
          isFullscreen ? 'w-[min(78vw,440px)] aspect-square' : 'w-[300px] sm:w-[356px] aspect-square'
        }`}
      >
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={statusText}
        >
          {/* Outer subtle track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-800"
            strokeWidth={6}
          />

          {/* 60 Radial Chronometer Ticks */}
          <g>
            {ticks.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                strokeWidth={t.isMajor ? 2 : 1}
                strokeLinecap="round"
                className={
                  t.isMajor
                    ? 'stroke-slate-400 dark:stroke-slate-600'
                    : 'stroke-slate-300/80 dark:stroke-slate-700/80'
                }
              />
            ))}
          </g>

          {/* Active Progress Arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            className={`${strokeAccentClass} transition-[stroke] duration-200`}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${center} ${center})`}
          />

          {/* Precision Arc Tip Marker */}
          {(progress > 0.003 || mode === 'stopwatch') && (
            <circle
              cx={tipX}
              cy={tipY}
              r={5}
              className={
                isCompleted
                  ? 'fill-emerald-600 dark:fill-emerald-400'
                  : mode === 'pomodoro' && pomodoroPhase !== 'focus'
                    ? 'fill-teal-600 dark:fill-teal-400'
                    : 'fill-orange-600 dark:fill-orange-500'
              }
            />
          )}
        </svg>

        {/* Center Readout Overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
          {/* Unboxed Status Text (Zero-Pill Discipline) */}
          <span
            className={`text-xs font-medium tracking-wide mb-2 text-center ${
              isCompleted
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {statusText}
          </span>

          {/* Direct Time Editor Mode (Countdown Idle) */}
          {isEditingTime && canEditCountdown ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitEditor();
              }}
              className="flex flex-col items-center gap-2.5"
            >
              <div className="flex items-center gap-1 font-mono-tabular text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-100">
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={editHours}
                  onChange={(e) => setEditHours(e.target.value.slice(0, 2))}
                  aria-label="小時"
                  className="w-14 text-center bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-1 focus:outline-none focus:border-orange-600"
                />
                <span className="text-slate-400">:</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(e.target.value.slice(0, 2))}
                  aria-label="分鐘"
                  className="w-14 text-center bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-1 focus:outline-none focus:border-orange-600"
                />
                <span className="text-slate-400">:</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={editSeconds}
                  onChange={(e) => setEditSeconds(e.target.value.slice(0, 2))}
                  aria-label="秒"
                  className="w-14 text-center bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-1 focus:outline-none focus:border-orange-600"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-orange-600 text-white hover:bg-orange-700 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  套用時間
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingTime(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  取消
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col items-center">
              {/* Stepper controls when Countdown is idle */}
              {canEditCountdown && (
                <div className="flex items-center justify-center gap-5 sm:gap-6 mb-0.5 text-slate-400 dark:text-slate-500">
                  {formatted.hasHours && (
                    <button
                      type="button"
                      onClick={() => stepUnit('h', 1)}
                      aria-label="增加 1 小時"
                      className="p-1.5 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => stepUnit('m', 1)}
                    aria-label="增加 1 分鐘"
                    className="p-1.5 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepUnit('s', 1)}
                    aria-label="增加 1 秒"
                    className="p-1.5 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Main Tabular Digital Readout */}
              <button
                type="button"
                onClick={canEditCountdown ? openEditor : undefined}
                disabled={!canEditCountdown}
                title={canEditCountdown ? '點擊輸入自訂時間' : undefined}
                className={`font-mono-tabular font-semibold tracking-tight leading-none text-slate-900 dark:text-slate-50 transition-colors ${
                  formatted.hasHours
                    ? 'text-4xl sm:text-[44px]'
                    : 'text-5xl sm:text-[56px]'
                } ${
                  canEditCountdown
                    ? 'cursor-pointer hover:text-orange-600 dark:hover:text-orange-400 rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600'
                    : 'cursor-default'
                }`}
              >
                {formatted.hasHours ? `${formatted.hours}:` : ''}
                {formatted.minutes}:{formatted.seconds}
                {mode === 'stopwatch' && (
                  <span className="text-2xl sm:text-3xl font-medium text-slate-400 dark:text-slate-500 ml-0.5">
                    .{formatted.centiseconds}
                  </span>
                )}
              </button>

              {canEditCountdown && (
                <div className="flex items-center justify-center gap-5 sm:gap-6 mt-0.5 text-slate-400 dark:text-slate-500">
                  {formatted.hasHours && (
                    <button
                      type="button"
                      onClick={() => stepUnit('h', -1)}
                      aria-label="減少 1 小時"
                      className="p-1.5 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => stepUnit('m', -1)}
                    aria-label="減少 1 分鐘"
                    className="p-1.5 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepUnit('s', -1)}
                    aria-label="減少 1 秒"
                    className="p-1.5 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              )}

              {canEditCountdown && (
                <span className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                  點擊數字可直接編輯時間
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
