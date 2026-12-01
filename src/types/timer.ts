export type TimerMode = 'countdown' | 'pomodoro' | 'stopwatch';

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';

export type SoundProfile = 'chime' | 'bell' | 'digital' | 'mute';

export interface TimerPreset {
  id: string;
  label: string;
  seconds: number;
  category: string;
  isCustom?: boolean;
}

export interface ParallelTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingMs: number;
  isRunning: boolean;
  isCompleted: boolean;
  lastTickAt: number | null;
}

export interface LapRecord {
  id: number;
  lapNumber: number;
  splitMs: number;
  totalMs: number;
}

export interface SessionLogItem {
  id: string;
  mode: 'countdown' | 'pomodoro';
  label: string;
  durationSeconds: number;
  completedAt: string;
  phase?: PomodoroPhase;
}

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  autoStartNext: boolean;
}
