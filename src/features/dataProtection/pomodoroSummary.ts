import type { PomodoroTiming } from '../../domain/focusTimer';

export function pomodoroSummary(timing?: PomodoroTiming) {
  if (!timing) return 'Not set';
  return timing.rounds + (timing.rounds === 1 ? ' round' : ' rounds') + ', ' + timing.focusMinutes
    + ' min focus, ' + timing.shortBreakMinutes + ' min short break, ' + timing.longBreakMinutes + ' min long break';
}
