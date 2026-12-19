import { expect, it } from 'vitest';
import { parseGoal } from './goal';

it.each([
  ['V-01 / F5-31', '', '1', 1],
  ['V-04', '0.05', '', 3],
  ['F5-14 / F5-29', '168', '', 10080],
  ['F5-26', '7.5', '', 450],
  ['F5-27', '7.25', '', 435],
  ['integer hours with separate minutes', '7.000', '30', 450],
  ['surrounding whitespace and leading zeros', ' 007.25 ', ' 00 ', 435],
  ['fraction with no leading zero', '.05', '', 3],
  ['decimal with trailing zeros', '7.25' + '0'.repeat(1000), '', 435],
])('%s parses to whole goal minutes', (_id, hours, minutes, goalMinutes) => {
  expect(parseGoal(hours, minutes)).toEqual({ ok: true, goalMinutes });
});

it('V-02 parses decimal hours and equivalent split fields to the same total', () => {
  expect(parseGoal('7.5', '0')).toEqual({ ok: true, goalMinutes: 450 });
  expect(parseGoal('7', '30')).toEqual({ ok: true, goalMinutes: 450 });
});

it.each([
  ['F5-10 / F5-24', ' ', '', 'Weekly goal is required.', 'hours'],
  ['F5-12', '0', '', 'Enter a weekly goal from 1 minute to 168 hours.', 'hours'],
  ['F5-13', '168', '1', 'Enter a weekly goal from 1 minute to 168 hours.', 'hours'],
  ['F5-28', '7.51', '', 'Choose a goal that equals a whole number of minutes.', 'hours'],
  ['V-03', '7.5', '30', 'Enter decimal hours or separate hours and minutes.', 'hours'],
  ['fraction below floating-point resolution', '7.50000000000000001', '', 'Choose a goal that equals a whole number of minutes.', 'hours'],
  ['fraction close to the maximum', '168.000000000000001', '', 'Choose a goal that equals a whole number of minutes.', 'hours'],
  ['negative hours', '-7', '30', 'Enter a weekly goal from 1 minute to 168 hours.', 'hours'],
  ['scientific notation', '1e2', '', 'Enter a weekly goal from 1 minute to 168 hours.', 'hours'],
  ['minutes over 59', '7', '60', 'Enter a whole number of minutes from 0 to 59.', 'minutes'],
  ['fractional minutes', '7', '0.5', 'Choose a goal that equals a whole number of minutes.', 'minutes'],
])('%s returns the field and unchanged validation message', (_id, hours, minutes, message, field) => {
  expect(parseGoal(hours, minutes)).toEqual({ ok: false, field, message });
});
