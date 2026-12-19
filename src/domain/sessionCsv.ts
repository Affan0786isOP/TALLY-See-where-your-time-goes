import { toDateKey } from './calendar';
import type { Session } from './session';

type CsvSession = Pick<Session, 'studyDate' | 'subject' | 'topic' | 'minutes' | 'confidence'>;
type CsvScope = 'all' | 'filtered';

const HEADER = 'Date,Subject,Topic,Minutes,Confidence';

// These are text cells, not formulas. Quote after adding the safety prefix so
// even commas, quotes and line breaks stay within the original field.
function textCell(value: string): string {
  const first = value.charAt(0);
  const safe = first !== '' && '=+-@\t\r'.includes(first) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function filename(scope: CsvScope, exportedAt: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = [exportedAt.getHours(), exportedAt.getMinutes(), exportedAt.getSeconds()].map(pad).join('');
  return `tally-sessions-${scope}-${toDateKey(exportedAt)}-${time}.csv`;
}

/**
 * Serialize confirmed sessions in the caller's displayed order. A filtered
 * export must pass the same rows as the UI; never substitute the full history.
 */
export function createSessionsCsv(
  sessions: readonly CsvSession[],
  scope: CsvScope,
  exportedAt: Date,
): { filename: string; text: string } | null {
  if (sessions.length === 0) return null;
  if (!Number.isFinite(exportedAt.getTime())) throw new RangeError('Expected a valid export date.');

  const rows = sessions.map(({ studyDate, subject, topic, minutes, confidence }) =>
    [studyDate, textCell(subject), textCell(topic ?? ''), minutes, confidence].join(','));
  return {
    filename: filename(scope, exportedAt),
    text: '\uFEFF' + [HEADER, ...rows, ''].join('\r\n'),
  };
}
