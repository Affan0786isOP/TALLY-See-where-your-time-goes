export const prompts = {
  plan: 'Plan my time',
  progress: 'Weekly progress',
  weak: 'What needs work?',
  exam: 'Next exam',
  focus: 'Focus timer',
};
export type Topic = keyof typeof prompts;
export function isTopic(value: unknown): value is Topic {
  return typeof value === 'string' && Object.hasOwn(prompts, value);
}

// Only these English study words may leave the device. Keep numbers local.
const vocabulary = new Set(('what when which how long do i my should can is are am have left to a the today before next this ' +
  'time study studied studying revise review revision plan schedule dinner work need needs most more ' +
  'weekly week goal target progress reach much far hours minutes subject weak weakest lowest confidence rating ' +
  'exam exams upcoming test tests prepare focus break take pomodoro timer session remember practice').split(' '));

export function studyWords(question: string) {
  return (question.toLowerCase().match(/[a-z]+/g) ?? []).filter(word => vocabulary.has(word)).join(' ');
}

export function duration(question: string, fallback: number) {
  const match = question.match(/\b(\d+(?:\.\d+)?)\s*(?:h(?:ours?)?|hrs?)\b(?:\s*(?:and\s+)?(\d+)\s*m(?:in(?:ute)?s?)?\b)?|\b(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?\b/i);
  if (!match) return fallback;
  const minutes = Math.round(Number(match[1] ?? 0) * 60 + Number(match[2] ?? match[3] ?? 0));
  return minutes > 0 && minutes <= 180 ? minutes : null;
}

export function blocks(minutes: number, target = minutes) {
  const parts = [];
  while (minutes > 0 && target > 0) {
    const work = Math.min(25, minutes, target);
    parts.push(work + ' min study');
    minutes -= work;
    target -= work;
    if (minutes > 5 && target > 0) {
      const rest = Math.min(5, minutes);
      parts.push(rest + ' min break');
      minutes -= rest;
    }
  }
  return parts.join(' → ');
}
