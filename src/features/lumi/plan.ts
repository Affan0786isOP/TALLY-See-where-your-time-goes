type Evidence = { subject: string; date: string };
type Facts = {
  due?: Evidence;
  lowest?: Evidence & { rating: number };
  studied: number;
  goal: number;
  available: number;
};

export function localPlan({ due, lowest, studied, goal, available }: Facts) {
  const remaining = Math.max(0, goal - studied);
  const target = due ?? lowest;
  const minutes = Math.min(available, remaining || available, 25);
  return {
    remaining,
    suggestion: target && {
      subject: target.subject,
      date: target.date,
      historicalRating: due ? undefined : lowest?.rating,
      minutes,
    },
  };
}
