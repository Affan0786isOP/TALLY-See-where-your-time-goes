export const tips = {
  recall: 'Close your notes and explain one idea aloud. Check what you missed.',
  practice: 'Try a practice question without hints. Compare your steps with the solution.',
  correct: 'Redo a question you found difficult. Write down the step that helped.',
};

export function isTip(value: unknown): value is keyof typeof tips {
  return typeof value === 'string' && Object.hasOwn(tips, value);
}

export type CoachingRequest = {
  intent: 'revision';
  subject: 'A';
  reason: 'gap' | 'historical-low';
  minutes: number;
};

export function validRequest(value: unknown): value is CoachingRequest {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 4) return false;
  const v = value as Partial<CoachingRequest>;
  return v.intent === 'revision' && v.subject === 'A'
    && (v.reason === 'gap' || v.reason === 'historical-low')
    && typeof v.minutes === 'number' && Number.isInteger(v.minutes)
    && v.minutes >= 1 && v.minutes <= 25;
}
