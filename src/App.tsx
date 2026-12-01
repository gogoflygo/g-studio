import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Flag,
  Plus,
  SkipForward,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  BellRing,
} from 'lucide-react';
import {
  TimerMode,
  PomodoroPhase,
  PomodoroSettings,
  SoundProfile,
  TimerPreset,
  ParallelTimer,
  LapRecord,
  SessionLogItem,
} from './types/timer';
import { ChronometerDial } from './components/ChronometerDial';
import { CountdownPanel } from './components/CountdownPanel';
import { PomodoroPanel } from './components/PomodoroPanel';
import { StopwatchPanel } from './components/StopwatchPanel';
import { SessionHistorySection } from './components/SessionHistorySection';
import {
  formatCompactTime,
  formatDurationText,
} from './utils/formatTime';
import {
  playCompletionAlert,
  playTickSound,
  unlockAudio,
} from './utils/sound';

const DEFAULT_PRESETS: TimerPreset[] = [
  { id: 'p-tea', label: '手沖咖啡 · 悶蒸與萃取', seconds: 180, category: '生活日常' },
  { id: 'p-egg', label: '溏心水煮蛋', seconds: 420, category: '料理計時' },
  { id: 'p-meditate', label: '呼吸正念冥想', seconds: 600, category: '身心放鬆' },
  { id: 'p-hiit', label: '高強度間歇組', seconds: 45, category: '運動訓練' },
  { id: 'p-rehearsal', label: '簡報演說彩排', seconds: 900, category: '工作效率' },
  { id: 'p-nap', label: '午間能量小睡', seconds: 1200, category: '身心放鬆' },
];

const DEFAULT_POMODORO: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  autoStartNext: false,
};

const STORAGE_KEYS = {
  presets: 'chronolab_presets_v1',
  logs: 'chronolab_logs_v1',
  pomodoro: 'chronolab_pomodoro_v1',
  theme: 'chronolab_theme_v1',
  sound: 'chronolab_sound_v1',
};

const SOUND_OPTIONS: { id: SoundProfile; label: string }[] = [
  { id: 'chime', label: '清脆和弦' },
  { id: 'bell', label: '柔和銅鐘' },
  { id: 'digital', label: '電子蜂鳴' },
  { id: 'mute', label: '靜音' },
];

function safeLoadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Theme state
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  }, [isDark]);

  // Global mode & UI controls
  const [mode, setMode] = useState<TimerMode>('countdown');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundProfile, setSoundProfile] = useState<SoundProfile>(() =>
    safeLoadJson<SoundProfile>(STORAGE_KEYS.sound, 'chime')
  );
  const [tickEnabled, setTickEnabled] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sound, JSON.stringify(soundProfile));
  }, [soundProfile]);

  // Countdown state
  const [countdownTotalSec, setCountdownTotalSec] = useState(300);
  const [countdownRemainingMs, setCountdownRemainingMs] = useState(300 * 1000);
  const [countdownRunning, setCountdownRunning] = useState(false);
  const [countdownCompleted, setCountdownCompleted] = useState(false);
  const [countdownLabel, setCountdownLabel] = useState('專注計時');
  const countdownLastTickRef = useRef<number | null>(null);
  const countdownLastSecondRef = useRef<number>(300);

  // Presets & Parallel timers
  const [presets, setPresets] = useState<TimerPreset[]>(() =>
    safeLoadJson<TimerPreset[]>(STORAGE_KEYS.presets, DEFAULT_PRESETS)
  );
  const [parallelTimers, setParallelTimers] = useState<ParallelTimer[]>([]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(presets));
  }, [presets]);

  // Pomodoro state
  const [pomodoroSettings, setPomodoroSettings] = useState<PomodoroSettings>(() =>
    safeLoadJson<PomodoroSettings>(STORAGE_KEYS.pomodoro, DEFAULT_POMODORO)
  );
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('focus');
  const [pomodoroCycle, setPomodoroCycle] = useState(1);
  const [pomodoroRemainingMs, setPomodoroRemainingMs] = useState(
    () => safeLoadJson<PomodoroSettings>(STORAGE_KEYS.pomodoro, DEFAULT_POMODORO).focusMinutes * 60 * 1000
  );
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [pomodoroCompleted, setPomodoroCompleted] = useState(false);
  const [pomodoroLabel, setPomodoroLabel] = useState('深度工作時段');
  const pomodoroLastTickRef = useRef<number | null>(null);
  const pomodoroLastSecondRef = useRef<number>(25 * 60);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.pomodoro, JSON.stringify(pomodoroSettings));
  }, [pomodoroSettings]);

  // Stopwatch state
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [laps, setLaps] = useState<LapRecord[]>([]);
  const stopwatchStartRef = useRef<number | null>(null);
  const stopwatchAccumulatedRef = useRef<number>(0);

  // Session logs
  const [logs, setLogs] = useState<SessionLogItem[]>(() =>
    safeLoadJson<SessionLogItem[]>(STORAGE_KEYS.logs, [])
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(logs));
  }, [logs]);

  // Alert banner when a timer completes
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const appendLog = useCallback(
    (entry: Omit<SessionLogItem, 'id' | 'completedAt'>) => {
      const newItem: SessionLogItem = {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        completedAt: new Date().toISOString(),
      };
      setLogs((prev) => [newItem, ...prev].slice(0, 100));
    },
    []
  );

  const triggerAlert = useCallback(
    (message: string) => {
      playCompletionAlert(soundProfile);
      setAlertMessage(message);
    },
    [soundProfile]
  );

  // Helper to get current Pomodoro phase total seconds
  const getPhaseSeconds = useCallback(
    (phase: PomodoroPhase, cfg = pomodoroSettings) => {
      if (phase === 'focus') return cfg.focusMinutes * 60;
      if (phase === 'shortBreak') return cfg.shortBreakMinutes * 60;
      return cfg.longBreakMinutes * 60;
    },
    [pomodoroSettings]
  );

  // Advance Pomodoro phase cleanly
  const advancePomodoroPhase = useCallback(
    (completedNaturally: boolean) => {
      if (completedNaturally) {
        appendLog({
          mode: 'pomodoro',
          phase: pomodoroPhase,
          label:
            pomodoroPhase === 'focus'
              ? pomodoroLabel.trim() || '番茄鐘專注'
              : pomodoroPhase === 'shortBreak'
                ? '短休息'
                : '長休息',
          durationSeconds: getPhaseSeconds(pomodoroPhase),
        });
      }

      let nextPhase: PomodoroPhase = 'focus';
      let nextCycle = pomodoroCycle;

      if (pomodoroPhase === 'focus') {
        if (pomodoroCycle >= pomodoroSettings.cyclesBeforeLongBreak) {
          nextPhase = 'longBreak';
        } else {
          nextPhase = 'shortBreak';
        }
      } else {
        nextPhase = 'focus';
        nextCycle =
          pomodoroPhase === 'longBreak'
            ? 1
            : pomodoroCycle + 1;
      }

      const nextSeconds = getPhaseSeconds(nextPhase);
      setPomodoroPhase(nextPhase);
      setPomodoroCycle(nextCycle);
      setPomodoroRemainingMs(nextSeconds * 1000);
      pomodoroLastSecondRef.current = nextSeconds;
      setPomodoroCompleted(false);

      if (completedNaturally && pomodoroSettings.autoStartNext) {
        pomodoroLastTickRef.current = Date.now();
        setPomodoroRunning(true);
      } else {
        pomodoroLastTickRef.current = null;
        setPomodoroRunning(false);
      }
    },
    [
      appendLog,
      getPhaseSeconds,
      pomodoroCycle,
      pomodoroLabel,
      pomodoroPhase,
      pomodoroSettings.autoStartNext,
      pomodoroSettings.cyclesBeforeLongBreak,
    ]
  );

  // Drift-free Countdown loop
  useEffect(() => {
    if (!countdownRunning) return;
    countdownLastTickRef.current = Date.now();

    const interval = window.setInterval(() => {
      const now = Date.now();
      const delta = now - (countdownLastTickRef.current ?? now);
      countdownLastTickRef.current = now;

      setCountdownRemainingMs((prev) => {
        const next = Math.max(0, prev - delta);
        const secNow = Math.ceil(next / 1000);
        if (tickEnabled && secNow !== countdownLastSecondRef.current && next > 0) {
          playTickSound();
        }
        countdownLastSecondRef.current = secNow;

        if (next === 0) {
          setCountdownRunning(false);
          setCountdownCompleted(true);
          triggerAlert(`倒數完成：${countdownLabel.trim() || formatDurationText(countdownTotalSec)}`);
          appendLog({
            mode: 'countdown',
            label: countdownLabel.trim() || formatDurationText(countdownTotalSec),
            durationSeconds: countdownTotalSec,
          });
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [countdownRunning, tickEnabled, triggerAlert, appendLog, countdownLabel, countdownTotalSec]);

  // Drift-free Pomodoro loop
  useEffect(() => {
    if (!pomodoroRunning) return;
    pomodoroLastTickRef.current = Date.now();

    const interval = window.setInterval(() => {
      const now = Date.now();
      const delta = now - (pomodoroLastTickRef.current ?? now);
      pomodoroLastTickRef.current = now;

      setPomodoroRemainingMs((prev) => {
        const next = Math.max(0, prev - delta);
        const secNow = Math.ceil(next / 1000);
        if (tickEnabled && secNow !== pomodoroLastSecondRef.current && next > 0) {
          playTickSound();
        }
        pomodoroLastSecondRef.current = secNow;

        if (next === 0) {
          setPomodoroRunning(false);
          setPomodoroCompleted(true);
          const phaseName =
            pomodoroPhase === 'focus'
              ? '專注階段結束，建議起身休息'
              : '休息結束，準備進入下一輪專注';
          triggerAlert(phaseName);
          advancePomodoroPhase(true);
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [pomodoroRunning, tickEnabled, pomodoroPhase, triggerAlert, advancePomodoroPhase]);

  // Drift-free Parallel Multi-Timers loop
  useEffect(() => {
    const anyRunning = parallelTimers.some((t) => t.isRunning && !t.isCompleted);
    if (!anyRunning) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      setParallelTimers((prev) =>
        prev.map((timer) => {
          if (!timer.isRunning || timer.isCompleted) return timer;
          const delta = now - (timer.lastTickAt ?? now);
          const nextMs = Math.max(0, timer.remainingMs - delta);
          if (nextMs === 0) {
            triggerAlert(`平行計時完成：${timer.label}`);
            appendLog({
              mode: 'countdown',
              label: timer.label,
              durationSeconds: timer.totalSeconds,
            });
            return {
              ...timer,
              remainingMs: 0,
              isRunning: false,
              isCompleted: true,
              lastTickAt: null,
            };
          }
          return {
            ...timer,
            remainingMs: nextMs,
            lastTickAt: now,
          };
        })
      );
    }, 150);

    return () => window.clearInterval(interval);
  }, [parallelTimers, triggerAlert, appendLog]);

  // High-precision Stopwatch RAF loop
  useEffect(() => {
    if (!stopwatchRunning) return;
    stopwatchStartRef.current = performance.now();
    let rafId = 0;

    const frame = () => {
      const now = performance.now();
      const elapsed = now - (stopwatchStartRef.current ?? now);
      setStopwatchMs(stopwatchAccumulatedRef.current + elapsed);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      if (stopwatchStartRef.current !== null) {
        stopwatchAccumulatedRef.current += performance.now() - stopwatchStartRef.current;
        stopwatchStartRef.current = null;
      }
    };
  }, [stopwatchRunning]);

  // Sync active countdown to browser tab title
  useEffect(() => {
    if (mode === 'countdown' && countdownRunning) {
      document.title = `${formatCompactTime(Math.ceil(countdownRemainingMs / 1000) * 1000)} · 時光刻度`;
    } else if (mode === 'pomodoro' && pomodoroRunning) {
      document.title = `${formatCompactTime(Math.ceil(pomodoroRemainingMs / 1000) * 1000)} · 番茄鐘 · 時光刻度`;
    } else if (mode === 'stopwatch' && stopwatchRunning) {
      document.title = `${formatCompactTime(stopwatchMs)} · 碼錶 · 時光刻度`;
    } else {
      document.title = '時光刻度計時器';
    }
  }, [
    mode,
    countdownRunning,
    countdownRemainingMs,
    pomodoroRunning,
    pomodoroRemainingMs,
    stopwatchRunning,
    stopwatchMs,
  ]);

  // Primary transport handlers
  const activeIsRunning =
    mode === 'countdown'
      ? countdownRunning
      : mode === 'pomodoro'
        ? pomodoroRunning
        : stopwatchRunning;

  const handleToggleRun = useCallback(() => {
    unlockAudio();
    setAlertMessage(null);

    if (mode === 'countdown') {
      if (countdownCompleted || countdownRemainingMs <= 0) {
        setCountdownRemainingMs(countdownTotalSec * 1000);
        setCountdownCompleted(false);
      }
      setCountdownRunning((prev) => !prev);
      return;
    }

    if (mode === 'pomodoro') {
      if (pomodoroCompleted || pomodoroRemainingMs <= 0) {
        const sec = getPhaseSeconds(pomodoroPhase);
        setPomodoroRemainingMs(sec * 1000);
        setPomodoroCompleted(false);
      }
      setPomodoroRunning((prev) => !prev);
      return;
    }

    // Stopwatch
    setStopwatchRunning((prev) => !prev);
  }, [
    mode,
    countdownCompleted,
    countdownRemainingMs,
    countdownTotalSec,
    pomodoroCompleted,
    pomodoroRemainingMs,
    pomodoroPhase,
    getPhaseSeconds,
  ]);

  const handleReset = useCallback(() => {
    setAlertMessage(null);

    if (mode === 'countdown') {
      setCountdownRunning(false);
      setCountdownCompleted(false);
      setCountdownRemainingMs(countdownTotalSec * 1000);
      countdownLastSecondRef.current = countdownTotalSec;
      return;
    }

    if (mode === 'pomodoro') {
      const sec = getPhaseSeconds(pomodoroPhase);
      setPomodoroRunning(false);
      setPomodoroCompleted(false);
      setPomodoroRemainingMs(sec * 1000);
      pomodoroLastSecondRef.current = sec;
      return;
    }

    // Stopwatch
    setStopwatchRunning(false);
    stopwatchStartRef.current = null;
    stopwatchAccumulatedRef.current = 0;
    setStopwatchMs(0);
    setLaps([]);
  }, [mode, countdownTotalSec, pomodoroPhase, getPhaseSeconds]);

  const handleAddCountdownMinutes = useCallback(
    (deltaSeconds: number) => {
      setAlertMessage(null);
      setCountdownCompleted(false);
      if (!countdownRunning && countdownRemainingMs === countdownTotalSec * 1000) {
        const nextSec = Math.max(1, Math.min(99 * 3600 + 59 * 60 + 59, countdownTotalSec + deltaSeconds));
        setCountdownTotalSec(nextSec);
        setCountdownRemainingMs(nextSec * 1000);
      } else {
        setCountdownRemainingMs((prev) => {
          const next = Math.max(1000, prev + deltaSeconds * 1000);
          setCountdownTotalSec((tot) => Math.max(tot, Math.ceil(next / 1000)));
          return next;
        });
      }
    },
    [countdownRunning, countdownRemainingMs, countdownTotalSec]
  );

  const handleRecordLap = useCallback(() => {
    if (mode !== 'stopwatch' || (!stopwatchRunning && stopwatchMs === 0)) return;
    setLaps((prev) => {
      const previousTotal = prev.length > 0 ? prev[0].totalMs : 0;
      const splitMs = Math.max(0, stopwatchMs - previousTotal);
      const nextLap: LapRecord = {
        id: Date.now() + Math.random(),
        lapNumber: prev.length + 1,
        splitMs,
        totalMs: stopwatchMs,
      };
      return [nextLap, ...prev];
    });
  }, [mode, stopwatchRunning, stopwatchMs]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        if (mode === 'stopwatch') {
          handleRecordLap();
        } else if (mode === 'countdown') {
          handleAddCountdownMinutes(60);
        }
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleRun, handleReset, handleRecordLap, handleAddCountdownMinutes, mode, isFullscreen]);

  // Preset & Parallel handlers
  const handleSetCountdownSeconds = (sec: number) => {
    setCountdownRunning(false);
    setCountdownCompleted(false);
    setAlertMessage(null);
    setCountdownTotalSec(sec);
    setCountdownRemainingMs(sec * 1000);
    countdownLastSecondRef.current = sec;
  };

  const handleSelectPreset = (preset: TimerPreset) => {
    handleSetCountdownSeconds(preset.seconds);
    setCountdownLabel(preset.label);
  };

  const handleAddPreset = (label: string, seconds: number) => {
    const item: TimerPreset = {
      id: `custom-${Date.now()}`,
      label,
      seconds,
      category: '自訂預設',
      isCustom: true,
    };
    setPresets((prev) => [item, ...prev]);
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddParallelTimer = (label: string, seconds: number) => {
    unlockAudio();
    const item: ParallelTimer = {
      id: `par-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      totalSeconds: seconds,
      remainingMs: seconds * 1000,
      isRunning: true,
      isCompleted: false,
      lastTickAt: Date.now(),
    };
    setParallelTimers((prev) => [item, ...prev]);
  };

  const handleToggleParallelTimer = (id: string) => {
    unlockAudio();
    const now = Date.now();
    setParallelTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              isRunning: !t.isRunning,
              lastTickAt: !t.isRunning ? now : null,
            }
          : t
      )
    );
  };

  const handleResetParallelTimer = (id: string) => {
    setParallelTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              remainingMs: t.totalSeconds * 1000,
              isRunning: false,
              isCompleted: false,
              lastTickAt: null,
            }
          : t
      )
    );
  };

  const handleRemoveParallelTimer = (id: string) => {
    setParallelTimers((prev) => prev.filter((t) => t.id !== id));
  };

  // Pomodoro handlers
  const handleChangePomodoroPhase = (nextPhase: PomodoroPhase) => {
    setPomodoroRunning(false);
    setPomodoroCompleted(false);
    setAlertMessage(null);
    setPomodoroPhase(nextPhase);
    const sec = getPhaseSeconds(nextPhase);
    setPomodoroRemainingMs(sec * 1000);
    pomodoroLastSecondRef.current = sec;
  };

  const handleUpdatePomodoroSettings = (next: PomodoroSettings) => {
    setPomodoroSettings(next);
    if (!pomodoroRunning) {
      const nextSec =
        pomodoroPhase === 'focus'
          ? next.focusMinutes * 60
          : pomodoroPhase === 'shortBreak'
            ? next.shortBreakMinutes * 60
            : next.longBreakMinutes * 60;
      setPomodoroRemainingMs(nextSec * 1000);
      pomodoroLastSecondRef.current = nextSec;
    }
  };

  // Count today's completed focus sessions
  const todayIsoDate = new Date().toISOString().slice(0, 10);
  const todayCompletedFocusCount = logs.filter(
    (item) =>
      item.mode === 'pomodoro' &&
      item.phase === 'focus' &&
      item.completedAt.slice(0, 10) === todayIsoDate
  ).length;

  const activeTotalSeconds =
    mode === 'pomodoro'
      ? getPhaseSeconds(pomodoroPhase)
      : countdownTotalSec;

  const activeRemainingMs =
    mode === 'pomodoro' ? pomodoroRemainingMs : countdownRemainingMs;

  const activeCompleted =
    mode === 'pomodoro'
      ? pomodoroCompleted
      : mode === 'countdown'
        ? countdownCompleted
        : false;

  const scrollToHistory = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById('session-history')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Strict 3-Zone Top Bar Contract */}
      {!isFullscreen && (
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#12161D]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
            >
              時光刻度
            </a>

            {/* Zone 2: Clean single-line navigation links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
              <button
                type="button"
                onClick={() => setMode('countdown')}
                className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'countdown' ? 'text-slate-900 dark:text-slate-100 underline underline-offset-4 decoration-orange-600' : ''
                }`}
              >
                倒數計時
              </button>
              <button
                type="button"
                onClick={() => setMode('pomodoro')}
                className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'pomodoro' ? 'text-slate-900 dark:text-slate-100 underline underline-offset-4 decoration-orange-600' : ''
                }`}
              >
                番茄鐘
              </button>
              <button
                type="button"
                onClick={() => setMode('stopwatch')}
                className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'stopwatch' ? 'text-slate-900 dark:text-slate-100 underline underline-offset-4 decoration-orange-600' : ''
                }`}
              >
                精密碼錶
              </button>
              <a
                href="#session-history"
                onClick={scrollToHistory}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                完成紀錄
              </a>
            </nav>

            {/* Zone 3: Single primary action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                專注全螢幕
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Workspace */}
      <main
        className={`flex-1 w-full mx-auto ${
          isFullscreen
            ? 'max-w-3xl px-6 py-10 flex flex-col items-center justify-center min-h-screen'
            : 'max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6'
        }`}
      >
        {/* Fullscreen top exit bar */}
        {isFullscreen && (
          <div className="w-full flex items-center justify-between mb-6">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              專注全螢幕模式 · 按 Esc 退出
            </span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              退出全螢幕
            </button>
          </div>
        )}

        {/* Workspace Toolbar (Mode Switcher + Audio/Theme Controls) */}
        {!isFullscreen && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl">
              <button
                type="button"
                onClick={() => setMode('countdown')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'countdown'
                    ? 'bg-white dark:bg-[#151921] text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                倒數計時
              </button>
              <button
                type="button"
                onClick={() => setMode('pomodoro')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'pomodoro'
                    ? 'bg-white dark:bg-[#151921] text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                專注番茄鐘
              </button>
              <button
                type="button"
                onClick={() => setMode('stopwatch')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'stopwatch'
                    ? 'bg-white dark:bg-[#151921] text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                精密碼錶
              </button>
            </div>

            {/* Audio, Tick & Theme Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 gap-2">
                {soundProfile === 'mute' ? (
                  <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                )}
                <select
                  value={soundProfile}
                  onChange={(e) => {
                    const next = e.target.value as SoundProfile;
                    setSoundProfile(next);
                    unlockAudio();
                    if (next !== 'mute') {
                      playCompletionAlert(next);
                    }
                  }}
                  aria-label="選擇提醒音效"
                  className="text-xs font-medium bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                >
                  {SOUND_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-white dark:bg-slate-900">
                      {opt.label}
                    </option>
                  ))}
                </select>
                {soundProfile !== 'mute' && (
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      playCompletionAlert(soundProfile);
                    }}
                    className="text-[11px] font-medium text-orange-600 dark:text-orange-400 hover:underline pl-1 border-l border-slate-200 dark:border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    試聽
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  setTickEnabled((prev) => !prev);
                }}
                aria-pressed={tickEnabled}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tickEnabled
                    ? 'bg-orange-50 dark:bg-orange-950/30 border-orange-300 dark:border-orange-800 text-orange-700 dark:text-orange-300'
                    : 'bg-white dark:bg-[#151921] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                秒針滴答：{tickEnabled ? '開' : '關'}
              </button>

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? '切換為淺色模式' : '切換為深色模式'}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* Completion Alert Banner (explicit text + dismiss) */}
        {alertMessage && (
          <div
            role="status"
            className="w-full flex items-center justify-between gap-4 px-5 py-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-900 dark:text-emerald-200"
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <BellRing className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>{alertMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setAlertMessage(null)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white/80 dark:bg-emerald-900/50 hover:bg-white dark:hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              知道了
            </button>
          </div>
        )}

        {/* Primary Two-Column Studio Workspace */}
        <div
          className={
            isFullscreen
              ? 'w-full flex flex-col items-center'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'
          }
        >
          {/* Left / Center Focal Anchor: Chronometer Dial & Transport Controls */}
          <section
            className={`${
              isFullscreen ? 'w-full' : 'lg:col-span-7'
            } bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-between`}
          >
            <ChronometerDial
              mode={mode}
              isRunning={activeIsRunning}
              isCompleted={activeCompleted}
              remainingMs={activeRemainingMs}
              totalSeconds={activeTotalSeconds}
              stopwatchMs={stopwatchMs}
              pomodoroPhase={pomodoroPhase}
              pomodoroCycle={pomodoroCycle}
              totalCycles={pomodoroSettings.cyclesBeforeLongBreak}
              label={mode === 'pomodoro' ? pomodoroLabel : countdownLabel}
              onLabelChange={(val) =>
                mode === 'pomodoro' ? setPomodoroLabel(val) : setCountdownLabel(val)
              }
              onSetCountdownSeconds={handleSetCountdownSeconds}
              isFullscreen={isFullscreen}
            />

            {/* Quick Time Add Buttons (Countdown only) */}
            {mode === 'countdown' && (
              <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
                {[
                  { label: '+30 秒', sec: 30 },
                  { label: '+1 分鐘', sec: 60 },
                  { label: '+5 分鐘', sec: 300 },
                  { label: '+10 分鐘', sec: 600 },
                ].map((q) => (
                  <button
                    key={q.sec}
                    type="button"
                    onClick={() => handleAddCountdownMinutes(q.sec)}
                    className="px-3 py-1.5 text-xs font-medium font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            )}

            {/* Primary Transport Controls (Minimum 44px touch targets) */}
            <div className="flex flex-wrap items-center justify-center gap-3 mt-6 w-full">
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[46px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                重設
              </button>

              <button
                type="button"
                onClick={handleToggleRun}
                className={`min-h-[46px] min-w-[144px] px-7 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-xl transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                  activeIsRunning
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                }`}
              >
                {activeIsRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    暫停計時
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    {mode === 'stopwatch' && stopwatchMs > 0
                      ? '繼續碼錶'
                      : activeCompleted
                        ? '重新開始'
                        : '開始計時'}
                  </>
                )}
              </button>

              {mode === 'stopwatch' && (
                <button
                  type="button"
                  onClick={handleRecordLap}
                  disabled={!stopwatchRunning && stopwatchMs === 0}
                  className="min-h-[46px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  分圈
                </button>
              )}

              {mode === 'countdown' && (
                <button
                  type="button"
                  onClick={() => handleAddCountdownMinutes(60)}
                  className="min-h-[46px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  1 分鐘
                </button>
              )}

              {mode === 'pomodoro' && (
                <button
                  type="button"
                  onClick={() => advancePomodoroPhase(false)}
                  className="min-h-[46px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                  跳過階段
                </button>
              )}
            </div>

            {/* Keyboard Shortcuts Hint */}
            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/70 w-full flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-400 dark:text-slate-500">
              <span>空白鍵：開始 / 暫停</span>
              <span aria-hidden="true">·</span>
              <span>R：重設時間</span>
              {mode === 'stopwatch' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>L：記錄分圈</span>
                </>
              )}
              {mode === 'countdown' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>L：加 1 分鐘</span>
                </>
              )}
            </div>
          </section>

          {/* Right Contextual Studio Panel */}
          {!isFullscreen && (
            <aside className="lg:col-span-5 bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
              {mode === 'countdown' && (
                <CountdownPanel
                  presets={presets}
                  activeTotalSeconds={countdownTotalSec}
                  onSelectPreset={handleSelectPreset}
                  onAddPreset={handleAddPreset}
                  onDeletePreset={handleDeletePreset}
                  parallelTimers={parallelTimers}
                  onAddParallelTimer={handleAddParallelTimer}
                  onToggleParallelTimer={handleToggleParallelTimer}
                  onResetParallelTimer={handleResetParallelTimer}
                  onRemoveParallelTimer={handleRemoveParallelTimer}
                />
              )}

              {mode === 'pomodoro' && (
                <PomodoroPanel
                  phase={pomodoroPhase}
                  cycle={pomodoroCycle}
                  settings={pomodoroSettings}
                  todayCompletedFocusCount={todayCompletedFocusCount}
                  onChangePhase={handleChangePomodoroPhase}
                  onUpdateSettings={handleUpdatePomodoroSettings}
                  onResetCycle={() => {
                    setPomodoroCycle(1);
                    handleChangePomodoroPhase('focus');
                  }}
                />
              )}

              {mode === 'stopwatch' && (
                <StopwatchPanel
                  laps={laps}
                  onClearLaps={() => setLaps([])}
                />
              )}
            </aside>
          )}
        </div>

        {/* Bottom Session History Section */}
        {!isFullscreen && (
          <SessionHistorySection
            logs={logs}
            onClearLogs={() => setLogs([])}
          />
        )}
      </main>
    </div>
  );
}
