import { compareSubjectKeys, subjectKey, subjectLabels } from './entry';
import type { Session } from './session';
import { weekDates } from './week';

interface SubjectTotals {
  minutes: number;
  daily: number[] | null;
  rating: number;
  date: string;
  ratingSum: number;
  count: number;
}

function compareConfidence(a: SubjectTotals, b: SubjectTotals): number {
  if (a.rating !== b.rating) return a.rating - b.rating;
  const meanDifference = BigInt(a.ratingSum) * BigInt(b.count) - BigInt(b.ratingSum) * BigInt(a.count);
  if (meanDifference !== 0n) return meanDifference < 0n ? -1 : 1;
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

export function analytics(sessions: readonly Session[], today: string) {
  const eligible = sessions.filter((session) => session.studyDate <= today);
  const labels = subjectLabels(eligible);
  const dates = weekDates(today);
  const groups = new Map<string, SubjectTotals>();

  for (const session of eligible) {
    const { subject, studyDate, confidence, minutes } = session;
    const key = subjectKey(subject);
    let totals = groups.get(key);
    if (!totals) {
      totals = { minutes: 0, daily: null, rating: confidence, date: studyDate, ratingSum: 0, count: 0 };
      groups.set(key, totals);
    }

    totals.ratingSum += confidence;
    totals.count++;
    if (confidence < totals.rating || (confidence === totals.rating && studyDate > totals.date)) {
      totals.rating = confidence;
      totals.date = studyDate;
    }

    const day = dates.indexOf(studyDate);
    if (day >= 0) {
      totals.minutes += minutes;
      const daily = totals.daily ??= dates.map(() => 0);
      daily[day] = daily[day]! + minutes;
    }
  }

  const rows = [...groups]
    .flatMap(([key, { minutes, daily }]) => daily ? [{ key, minutes, daily }] : [])
    .sort((a, b) => b.minutes - a.minutes || compareSubjectKeys(a.key, b.key))
    .map(({ key, minutes, daily }) => ({ subject: labels.get(key)!, minutes, daily }));

  const ranked = [...groups].sort(([aKey, a], [bKey, b]) => compareConfidence(a, b) || compareSubjectKeys(aKey, bKey));
  const minimum = ranked[0]?.[1].rating;
  const lowest = ranked
    .filter(([, totals]) => totals.rating === minimum)
    .map(([key, { rating, date }]) => ({ subject: labels.get(key)!, rating, date }));

  return { rows, lowest };
}
