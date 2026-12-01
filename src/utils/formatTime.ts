import { LapRecord } from '../types/timer';

export function formatCountdown(ms: number): {
  hours: string;
  minutes: string;
  seconds: string;
  centiseconds: string;
  hasHours: boolean;
} {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.ceil(clamped / 1000);
  const hoursNum = Math.floor(totalSeconds / 3600);
  const minutesNum = Math.floor((totalSeconds % 3600) / 60);
  const secondsNum = totalSeconds % 60;
  const centiNum = Math.floor((clamped % 1000) / 10);

  return {
    hours: String(hoursNum).padStart(2, '0'),
    minutes: String(minutesNum).padStart(2, '0'),
    seconds: String(secondsNum).padStart(2, '0'),
    centiseconds: String(centiNum).padStart(2, '0'),
    hasHours: hoursNum > 0,
  };
}

export function formatStopwatch(ms: number): {
  hours: string;
  minutes: string;
  seconds: string;
  centiseconds: string;
  hasHours: boolean;
} {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const hoursNum = Math.floor(totalSeconds / 3600);
  const minutesNum = Math.floor((totalSeconds % 3600) / 60);
  const secondsNum = totalSeconds % 60;
  const centiNum = Math.floor((clamped % 1000) / 10);

  return {
    hours: String(hoursNum).padStart(2, '0'),
    minutes: String(minutesNum).padStart(2, '0'),
    seconds: String(secondsNum).padStart(2, '0'),
    centiseconds: String(centiNum).padStart(2, '0'),
    hasHours: hoursNum > 0,
  };
}

export function formatCompactTime(ms: number, showCentiseconds = false): string {
  const t = formatStopwatch(ms);
  const base = t.hasHours
    ? `${t.hours}:${t.minutes}:${t.seconds}`
    : `${t.minutes}:${t.seconds}`;
  return showCentiseconds ? `${base}.${t.centiseconds}` : base;
}

export function formatDurationText(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs} 小時`);
  if (mins > 0) parts.push(`${mins} 分`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs} 秒`);
  return parts.join(' ');
}

export function formatClockTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString('zh-Hant', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '--:--';
  }
}

export function exportLapsToCsv(laps: LapRecord[]): void {
  const header = '單圈,單圈時間,累計時間\n';
  const rows = [...laps]
    .reverse()
    .map(
      (lap) =>
        `${lap.lapNumber},${formatCompactTime(lap.splitMs, true)},${formatCompactTime(lap.totalMs, true)}`
    )
    .join('\n');

  const blob = new Blob(['\uFEFF' + header + rows], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `stopwatch-laps-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
