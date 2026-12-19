import { analytics } from '../../domain/analytics';
import { addDays } from '../../domain/calendar';
import { dueSubjects } from '../../domain/reminders';
import { goalProgress, weekMinutes } from '../../domain/week';

export const portfolio = 'https://affan.co.in/';
export const github = 'https://github.com/Affan0786isOP';

// Fixed Sunday for the illustrated week. Never seed the editable Dashboard with these rows.
const today = '2026-12-20';
export const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];
export const goal = 600;

function session(subject: string, minutes: number, daysAgo: number, confidence: number) {
  const studyDate = addDays(today, -daysAgo);
  return { id: subject + studyDate, createdAt: Date.parse(studyDate), studyDate, subject, minutes, daysAgo, confidence };
}

export const science = session('Science', 30, 3, 1);
export const subjects = [session('Maths', 90, 0, 4), session('English', 60, 1, 3), science];
export const added = { ...session('Science', 30, 0, 4), topic: 'Motion' };
const updated = [...subjects, added];
export const total = weekMinutes(subjects, today);
export const updatedTotal = weekMinutes(updated, today);
export const progress = goalProgress(total, goal);
export const updatedProgress = goalProgress(updatedTotal, goal);
export const due = dueSubjects(subjects, today);
export const revised = !dueSubjects(updated, today).some(row => row.subject === science.subject);
export const lowest = analytics(updated, today).lowest[0]!;
