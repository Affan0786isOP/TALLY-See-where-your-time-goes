import { whole } from './session';

export type GoalField = 'hours' | 'minutes';
type GoalResult = { ok: true; goalMinutes: number } | { ok: false; field: GoalField; message: string };

const rangeMessage = 'Enter a weekly goal from 1 minute to 168 hours.';
const wholeMinutesMessage = 'Choose a goal that equals a whole number of minutes.';

export function parseGoal(hoursInput: string, minutesInput: string): GoalResult {
  const hours = hoursInput.trim();
  const minutes = minutesInput.trim();
  if (!hours && !minutes) return { ok: false, field: 'hours', message: 'Weekly goal is required.' };
  if (hours && !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(hours)) {
    return { ok: false, field: 'hours', message: rangeMessage };
  }

  if (/^\d*\.\d+$/.test(minutes)) return { ok: false, field: 'minutes', message: wholeMinutesMessage };
  const separateMinutes = Number(minutes);
  if (!/^\d*$/.test(minutes) || separateMinutes > 59) {
    return { ok: false, field: 'minutes', message: 'Enter a whole number of minutes from 0 to 59.' };
  }

  const [wholeHours, fraction = ''] = hours.split('.');
  const hundredths = Number(fraction.slice(0, 2).padEnd(2, '0'));
  const hasSmallerDigits = /[1-9]/.test(fraction.slice(2));
  if (separateMinutes > 0 && (hundredths > 0 || hasSmallerDigits)) {
    return { ok: false, field: 'hours', message: 'Enter decimal hours or separate hours and minutes.' };
  }

  // Exact whole-minute decimals are multiples of 0.05 hours.
  const scaledMinutes = hundredths * 60;
  if (hasSmallerDigits || scaledMinutes % 100 !== 0) {
    return { ok: false, field: 'hours', message: wholeMinutesMessage };
  }

  const goalMinutes = Number(wholeHours) * 60 + scaledMinutes / 100 + separateMinutes;
  return whole(goalMinutes, 10080) ? { ok: true, goalMinutes } : { ok: false, field: 'hours', message: rangeMessage };
}
