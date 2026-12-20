export type WalkthroughStep = {
  id: string;
  title: string;
  summary: string;
  actions: readonly string[];
  routeLabel: string;
  routeHref: string;
};

export type FaqCategory = 'All' | 'Progress' | 'Workflow' | 'Data';

export type FaqItem = {
  id: string;
  category: Exclude<FaqCategory, 'All'>;
  question: string;
  answer: string;
};

export const FAQ_CATEGORIES: readonly FaqCategory[] = ['All', 'Progress', 'Workflow', 'Data'];

export function getWalkthroughSteps(separateProfile: boolean): readonly WalkthroughStep[] {
  const steps: WalkthroughStep[] = [
    {
      id: 'start-dashboard',
      title: 'Check your weekly goal on Dashboard',
      summary:
        'Dashboard tracks study time across today and the previous six local calendar days against your weekly goal (10 hours by default).',
      actions: [
        'Use Load sample data on an empty profile to explore a fictional week, or choose + Add session to log your own study.',
        'Adjust your weekly goal hours and minutes at any time from the goal card.',
        'Review Study time comparison and daily totals to see how this 7-day period compares with the previous 7 days.',
      ],
      routeLabel: 'Go to Dashboard',
      routeHref: '#/dashboard',
    },
    {
      id: 'log-and-revise',
      title: 'Log a session with confidence',
      summary:
        'Every session records a subject, optional topic, local date, whole minutes, and a confidence rating from 1 (low) to 5 (high).',
      actions: [
        'By default, subjects with no session in 3 calendar days appear as due for revision on Dashboard.',
        'Choose Log study next to a due subject to prefill the form; nothing is saved until you submit.',
        'Check the confidence summary to spot subjects with the lowest historical rating.',
      ],
      routeLabel: 'Go to Dashboard',
      routeHref: '#/dashboard',
    },
    {
      id: 'filter-history',
      title: 'Search, filter, and edit in History',
      summary:
        'History groups your saved sessions by local date so you can review, edit, or remove individual entries.',
      actions: [
        'Search by subject or topic, or filter by subject and date range (under Filters on narrow screens).',
        'Use Edit or More on any row to update minutes, confidence, or delete a single session.',
        'Export the currently displayed sessions as a CSV spreadsheet copy.',
      ],
      routeLabel: 'Go to History',
      routeHref: '#/history',
    },
    {
      id: 'track-exams',
      title: 'Add upcoming exams in Study tools',
      summary:
        'Keep exam dates alongside your study log so Dashboard counts down to your earliest upcoming exam, including today.',
      actions: [
        'Open Study tools to add an exam name, subject, and local date.',
        'Edit or delete exams at any time; exams never add study minutes to your weekly total.',
      ],
      routeLabel: 'Go to Study tools',
      routeHref: '#/study-tools',
    },
    separateProfile
      ? {
          id: 'focus-and-backup',
          title: 'Use Focus timers and JSON backups',
          summary:
            'In your separate local profile, Focus lets you time study blocks and review them before saving to History, and Your data includes JSON backup.',
          actions: [
            'Open Focus to run a Countdown, Pomodoro, or Stopwatch timer and save reusable Presets.',
            'Finished timers stay pending until you Review and choose Save to History (or Keep draft).',
            'Open Dashboard → Your data → Back up to download a private JSON copy of this profile.',
          ],
          routeLabel: 'Go to Focus',
          routeHref: '#/focus',
        }
      : {
          id: 'data-and-profiles',
          title: 'Manage your data and local profiles',
          summary:
            'Tally keeps your records in this browser with no account or cloud sync. Dashboard → Your data lets you export CSV or open a separate local profile.',
          actions: [
            'Download a CSV copy of your sessions from Dashboard or History for spreadsheet viewing.',
            'Open Your data → Local profiles to create a separate IndexedDB profile with Focus timers and JSON backups.',
            'Clear all data resets only the currently open profile.',
          ],
          routeLabel: 'Go to Dashboard',
          routeHref: '#/dashboard',
        },
  ];

  return steps;
}

export function getFaqItems(separateProfile: boolean): readonly FaqItem[] {
  return [
    {
      id: 'weekly-goal',
      category: 'Progress',
      question: 'How is my weekly goal percentage calculated?',
      answer:
        'Tally sums all sessions dated within today and the previous six local calendar days and divides by your weekly goal. Percentages round down to a whole number, and the progress bar fills to 100% even if you study past your goal.',
    },
    {
      id: 'revision-reminders',
      category: 'Progress',
      question: 'When does a subject become due for revision?',
      answer:
        'A subject is marked due after 3 calendar days without a logged session. Confidence ratings do not change that 3-day timer, and meeting your weekly goal leaves reminders active. Logging a new session for that subject clears the reminder while keeping earlier ratings in your history.',
    },
    {
      id: 'lowest-confidence',
      category: 'Progress',
      question: 'How does Tally choose the lowest-confidence subject?',
      answer:
        'Tally looks at the lowest individual confidence rating (1 to 5) across your eligible history. Ties are broken by lower average confidence for that subject, then the more recent minimum rating, and finally subject name.',
    },
    {
      id: 'streak-and-exams',
      category: 'Workflow',
      question: 'How do study streaks and exam countdowns work?',
      answer:
        'Your study streak counts consecutive local calendar dates with at least one session, ending today or yesterday. Upcoming exams added in Study tools show the earliest upcoming countdown on Dashboard (including exams today) and never add minutes to your study totals.',
    },
    {
      id: 'focus-timers',
      category: 'Workflow',
      question: 'How do Focus timers record study time?',
      answer: separateProfile
        ? 'You are in the separate local profile, where Focus supports Countdown, Pomodoro, and Stopwatch modes plus saved Presets. Completed timers stay pending and do not change your totals until you open Review and choose Save to History.'
        : 'Focus timers (Countdown, Pomodoro, and Stopwatch) are available inside the separate local profile. Open Dashboard → Your data → Local profiles to review and switch to a separate profile without affecting your original records.',
    },
    {
      id: 'storage-and-backups',
      category: 'Data',
      question: 'Where are my study records stored, and is a CSV a backup?',
      answer: separateProfile
        ? 'Records stay in this browser on this device with no account or cloud sync. Clearing site data can erase them. A CSV export is a readable spreadsheet copy, not a restorable backup—use Dashboard → Your data → Back up to download a private JSON backup of your separate profile.'
        : 'Records stay in this browser on this device with no account or cloud sync. Clearing site data can erase them. A CSV export is a readable spreadsheet copy, not a restorable backup. For JSON backups, switch to a separate local profile via Dashboard → Your data → Local profiles.',
    },
    {
      id: 'multi-tab-and-recovery',
      category: 'Data',
      question: 'What if another tab changes my sessions or data looks unreadable?',
      answer:
        'If Tally detects changes from another tab, reload the page before editing or exporting so you do not overwrite newer records. If stored data cannot be read cleanly, Tally refuses to treat it as empty and offers read-only rescue text inspection under Local profiles.',
    },
  ];
}
