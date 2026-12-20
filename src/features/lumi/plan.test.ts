import { describe, expect, it } from 'vitest';
import { localPlan } from './plan';

const facts = { studied: 105, goal: 600, available: 10 };
const lowest = { subject: 'Science', date: '2026-12-10', rating: 2 };
const due = { subject: 'Maths', date: '2026-12-12' };

describe('Lumi local suggestions', () => {
  it('offers no subject without eligible records', () => {
    expect(localPlan({ ...facts, studied: 0 }).suggestion).toBeUndefined();
  });
  it('uses revision priority without attaching an unrelated rating', () => {
    expect(localPlan({ ...facts, due, lowest })).toEqual({
      remaining: 495, suggestion: { ...due, minutes: 10, historicalRating: undefined },
    });
  });
  it('keeps the historical rating dated and limits time to the goal gap', () => {
    expect(localPlan({ ...facts, lowest, studied: 597 }).suggestion).toEqual({
      subject: 'Science', date: lowest.date, historicalRating: 2, minutes: 3,
    });
  });
  it('allows optional practice after reaching the goal', () => {
    const plan = localPlan({ ...facts, due, studied: 620, available: 45 });
    expect(plan.remaining).toBe(0);
    expect(plan.suggestion?.minutes).toBe(25);
  });
});
