import { useRef, useState, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { version } from '../../package.json';
import { MAX_TALLY_BACKUP_BYTES } from '../../src/domain/backupEnvelope';
import { projectCurrentBackupPrimary } from '../../src/domain/backupPrimary';
import type { Session } from '../../src/domain/session';
import { BackupSummary } from '../../src/features/dataProtection/BackupSummary';

type Props = ComponentProps<typeof BackupSummary>;
type FocusObservation = 'verified-fictional-empty' | 'absent' | 'unverified';
type Case = 'ready' | 'unsupported' | 'unversioned' | 'focus-absent' | 'focus-unverified'
  | 'pending' | 'unconfirmed' | 'newer-writer' | 'oversized';
type Source = {
  primary: unknown;
  confirmed: boolean;
  operation: 'none' | 'pending';
  writer: 'eligible-for-fixture' | 'newer';
  focus: FocusObservation;
};
const filename = 'tally-backup-2026-12-19-103045.json';
const exportedAt = '2026-12-19T05:00:45.000Z';
const id = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
const session: Session = {
  id: id(1), studyDate: '2026-12-18', createdAt: 42,
  subject: 'Fictional विज्ञान 🧪', topic: 'Imaginary, "quoted" café e\u0301 🐾', minutes: 30, confidence: 4,
};
const exam = { id: id(9), name: 'Fictional past اختبار', subject: '', examDate: '2000-02-29' };

function fixture(which: Case): Source {
  const data = {
    schemaVersion: 1, goalMinutes: 675, theme: 'dark',
    sessions: [{ ...session, ignored: 'private fixture metadata' }, { ...session, id: id(2) },
      { id: id(3), studyDate: '2026-12-17', createdAt: 17, subject: 'Fictional history', minutes: 25, confidence: 2 }],
    exams: [{ ...exam, ignored: 'not portable' }],
    timer: { state: 'paused', text: 'excluded timer' },
    undo: { text: 'excluded undo' }, recovery: { text: 'excluded recovery' }, lastBackupStartedAt: 111,
  };
  const source: Source = { primary: data, confirmed: true, operation: 'none', writer: 'eligible-for-fixture', focus: 'verified-fictional-empty' };
  switch (which) {
    case 'ready': break;
    case 'unsupported': source.primary = { ...data, schemaVersion: 2 }; break;
    case 'unversioned': source.primary = { sessions: data.sessions, goalMinutes: data.goalMinutes, theme: data.theme, exams: data.exams }; break;
    case 'focus-absent': source.focus = 'absent'; break;
    case 'focus-unverified': source.focus = 'unverified'; break;
    case 'pending': source.operation = 'pending'; source.primary = { ...data, pendingImport: { id: 'synthetic' } }; break;
    case 'unconfirmed': source.confirmed = false; break;
    case 'newer-writer': source.writer = 'newer'; source.primary = { ...data, minWriter: '9.9' }; break;
    case 'oversized': source.primary = {
      ...data,
      sessions: Array.from({ length: 9_000 }, (_, i) => ({
        ...session, id: id(i + 20), minutes: 1, topic: '🧪'.repeat(120),
        studyDate: `2026-12-${String(Math.floor(i / 1_000) + 1).padStart(2, '0')}`,
      })),
    }; break;
    default: source.confirmed = false;
  }
  return source;
}

function prepare(source: Source) {
  if (!source.confirmed) return { kind: 'blocked', reason: 'unconfirmed' } as const;
  if (source.operation !== 'none') return { kind: 'blocked', reason: 'pending' } as const;
  // This deliberately narrower witness admits only an ordinary fixture with no
  // min-writer floor. It does not try to reinterpret or remove a present floor.
  if (source.writer !== 'eligible-for-fixture' || (source.primary !== null
    && typeof source.primary === 'object' && Object.hasOwn(source.primary, 'minWriter'))) {
    return { kind: 'blocked', reason: 'writer' } as const;
  }
  if (source.focus !== 'verified-fictional-empty') return { kind: 'blocked', reason: source.focus } as const;
  const primary = projectCurrentBackupPrimary(source.primary);
  if (primary.kind !== 'current-primary-candidate') return { kind: 'blocked', reason: primary.reason } as const;
  const { data, schemaVersion } = primary;
  const envelope = {
    format: 'tally-backup', formatVersion: 1, appVersion: version, exportedAt,
    data: { schemaVersion, ...data },
    // Synthetic proof marker only, NOT a Focus payload definition or an absence fallback.
    focus: { qaFixture: 'known-empty' },
  };
  const json = JSON.stringify(envelope);
  const utf8 = new TextEncoder().encode(json);
  return utf8.byteLength <= MAX_TALLY_BACKUP_BYTES
    ? { kind: 'ready', data, utf8 } as const
    : { kind: 'blocked', reason: 'too-large', bytes: utf8.byteLength, codeUnits: json.length } as const;
}

const chosen = new URLSearchParams(location.search).get('case');
const result = prepare(fixture((chosen ?? 'ready') as Case));
const snapshot = result.kind === 'ready' ? result : null;
const unavailable = { kind: 'unavailable' } as const;

function Fixture() {
  const [attempt, setAttempt] = useState<Props['attempt']>({ kind: 'idle' });
  const [cancelled, setCancelled] = useState(false);
  const clicked = useRef(false);
  const inventory: Props['inventory'] = snapshot ? {
    kind: 'ready', sessionCount: snapshot.data.sessions.length, examCount: snapshot.data.exams.length,
    goalMinutes: snapshot.data.goalMinutes, theme: snapshot.data.theme, pendingReviewCount: 0,
    focusSettings: [], presetCount: 0, excludedTimer: 'paused', filename,
  } : unavailable;
  const download = () => {
    if (!snapshot || clicked.current) return;
    clicked.current = true;
    setAttempt({ kind: 'starting' });
    let url: string | undefined;
    const link = document.createElement('a');
    try {
      url = URL.createObjectURL(new Blob([snapshot.utf8], { type: 'application/json;charset=utf-8' }));
      link.href = url;
      link.download = filename;
      link.hidden = true;
      document.body.append(link);
      link.click();
      setAttempt({ kind: 'started', filename });
    } catch {
      setAttempt({ kind: 'failed' });
    } finally {
      link.remove();
      if (url) {
        const allocated = url;
        window.setTimeout(() => URL.revokeObjectURL(allocated), 30_000);
      }
    }
  };
  return (
    <main data-qa-refusal={result.kind === 'blocked' ? result.reason : undefined}
      data-qa-utf8={'bytes' in result ? result.bytes : undefined}
      data-qa-units={'codeUnits' in result ? result.codeUnits : undefined}>
      <h1>Fictional fixture only</h1>
      {cancelled ? <p>Fixture cancelled</p> : <BackupSummary
        inventory={inventory} lastStart={{ kind: 'none' }} attempt={attempt}
        onDownload={download} onCancel={() => setCancelled(true)}
      />}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Fixture />);
