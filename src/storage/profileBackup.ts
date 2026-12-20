import { version } from '../../package.json';
import { preflightBackupEnvelope } from '../domain/backupEnvelope';
import { validateBackupSessions } from '../domain/backupSessions';
import { toDateKey } from '../domain/calendar';
import { generationFor } from './profileReview';
import { isPortableProjection, isProfileState, type ProfileState } from './profileModel';

// A file contains no device identity, transaction history or active timer.
// Bind prepared batches to this validation-only epoch before checking them.
const portable = { profile: 'portable', epoch: 0, revision: 0 };

function exact(value: unknown, names: string[]): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
}

type SessionProblems = Extract<ReturnType<typeof validateBackupSessions>, { kind: 'invalid-session-list' }>;

export function inspectProfileBackup(bytes: Uint8Array, report?: (details: SessionProblems) => void) {
  const result = preflightBackupEnvelope(bytes, true);
  if (result.kind !== 'candidate') return result;
  const { appVersion, exportedAt, data, focus } = result.envelope;
  if (!exact(result.envelope, ['format', 'formatVersion', 'appVersion', 'exportedAt', 'data', 'focus', ...('workspace' in result.envelope ? ['workspace'] : [])])
    || typeof appVersion !== 'string' || appVersion.length > 100
    || !/^\d+\.\d+\.\d+(?:[-+][a-z0-9.+-]+)?$/i.test(appVersion)
    || typeof exportedAt !== 'string' || !Number.isFinite(Date.parse(exportedAt))
    || new Date(exportedAt).toISOString() !== exportedAt
    || !exact(focus, ['schemaVersion', 'settings', 'presets', 'pendingReviews', ...(focus && typeof focus === 'object' && 'credits' in focus ? ['credits'] : [])])
    || focus.schemaVersion !== 1 || !Array.isArray(focus.presets) || !Array.isArray(focus.pendingReviews)) {
    return { kind: 'invalid-envelope' } as const;
  }
  const settings = focus.settings;
  if (settings !== null && !exact(settings, ['preferences', 'pins'])) return { kind: 'invalid-settings' } as const;
  const pending = [];
  for (const review of focus.pendingReviews) {
    if (review && typeof review === 'object' && Object.hasOwn(review, 'batch')) {
      if (!exact(review.batch, ['view', 'excluded', 'entries'])) return { kind: 'invalid-review' } as const;
      pending.push({ ...review, batch: { ...review.batch, generation: generationFor(portable) } });
    } else pending.push(review);
  }
  const profile: unknown = {
    version: 2, stamp: portable, receipts: [], data, focus: { run: null, pending },
    ...('credits' in focus ? { credits: focus.credits } : {}),
    ...('workspace' in result.envelope ? { workspace: result.envelope.workspace } : {}),
    presets: { items: focus.presets, pins: settings === null ? [] : settings.pins },
    ...(settings && settings.preferences !== null ? { settings: settings.preferences } : {}),
  };
  if (!isPortableProjection(profile)) {
    if (report && data && typeof data === 'object' && 'sessions' in data) {
      // Only profile UUIDs are case-insensitive. Fold a diagnostic copy, never the file.
      const sessions = Array.isArray(data.sessions) ? data.sessions.map((row: unknown) =>
        row && typeof row === 'object' && 'id' in row && typeof row.id === 'string'
          ? { ...row, id: row.id.toLowerCase() } : row) : data.sessions;
      const details = validateBackupSessions(sessions);
      if (details.kind === 'invalid-session-list') report(details);
    }
    return { kind: 'invalid-profile' } as const;
  }
  return { kind: 'validated', profile, appVersion, exportedAt } as const;
}

export function prepareProfileBackup(profile: ProfileState, when: Date) {
  if (!isProfileState(profile) || !Number.isFinite(when.getTime())) return null;
  const { data, focus, presets, settings } = profile;
  const pendingReviews = focus.pending.map(item => {
    if (!item.batch) return item;
    const { view, excluded, entries } = item.batch;
    return { ...item, batch: { view, excluded, entries } };
  });
  const text = JSON.stringify({
    format: 'tally-backup', formatVersion: 1, appVersion: version, exportedAt: when.toISOString(), data,
    ...(profile.workspace ? { workspace: profile.workspace } : {}),
    focus: {
      schemaVersion: 1, ...(profile.credits ? { credits: profile.credits } : {}), presets: presets?.items ?? [], pendingReviews,
      settings: settings || presets?.pins.length ? { preferences: settings ?? null, pins: presets?.pins ?? [] } : null,
    },
  });
  if (inspectProfileBackup(new TextEncoder().encode(text)).kind !== 'validated') return null;
  const time = [when.getHours(), when.getMinutes(), when.getSeconds()].map(n => String(n).padStart(2, '0')).join('');
  return { filename: 'tally-backup-' + toDateKey(when) + '-' + time + '.json',
    mime: 'application/json;charset=utf-8' as const, text };
}
