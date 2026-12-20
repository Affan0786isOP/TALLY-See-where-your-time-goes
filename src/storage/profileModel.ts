import { validPomodoroTiming, validTransitions, type PomodoroTiming, type PomodoroTransitions } from '../domain/focusTimer';
import { pruneFocusCredits, validFocusCredits, type FocusCredit } from './focusCredits';
import { changeWorkspace, isWorkspace, type Workspace, type WorkspaceCommand } from './workspace';
import { projectRestore } from './restoreProjection';
import { isBackupActivity, updateBackupActivity, type ActivityCommand, type BackupActivity } from '../domain/backupActivity';
import { addDays, isStudyDate } from '../domain/calendar';
import { changePresets, isFocusPresets, type FocusPresets, type PresetCommand } from '../domain/focusPresets';
import { sampleData } from '../domain/sampleData';
import type { ReviewDraft } from './reviewDraft';
import { generationFor, reviewProposal, validReviewBatch, type ReviewCommand } from './profileReview';
import { changeProfileFocus, isProfileFocus, type ProfileFocus, type ProfileFocusCommand } from './profileFocus';
import {
  applyStudyCommand, createAuthorityState, isAuthorityData, isAuthorityStamp,
  sameAuthorityStamp, nextStamp, isOperationId, isStudyEffect, maxProofs,
  type AuthorityCommand, type AuthorityData, type AuthorityStamp,
} from './studyAuthorityModel';

export type FocusSettings = { timing?: PomodoroTiming; transitions?: PomodoroTransitions; sound: boolean; destination: 'focus' | 'mini' | 'fullscreen' };
function validSettings(value: unknown): value is FocusSettings {
  const hasMode = !!value && typeof value === 'object' && 'transitions' in value;
  const hasTiming = !!value && typeof value === 'object' && 'timing' in value;
  if (hasTiming) {
    if (!exact(value.timing, ['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes', 'rounds'])) return false;
    const { focusMinutes, shortBreakMinutes, longBreakMinutes, rounds } = value.timing;
    if (typeof focusMinutes !== 'number' || typeof shortBreakMinutes !== 'number'
      || typeof longBreakMinutes !== 'number' || typeof rounds !== 'number'
      || !validPomodoroTiming({ focusMinutes, shortBreakMinutes, longBreakMinutes, rounds })) return false;
  }
  return (!hasMode || validTransitions(value.transitions))
    && exact(value, ['sound', 'destination', ...(hasMode ? ['transitions'] : []), ...(hasTiming ? ['timing'] : [])]) && typeof value.sound === 'boolean'
    && (value.destination === 'focus' || value.destination === 'mini' || value.destination === 'fullscreen');
}

export type ProfileCommand = Exclude<AuthorityCommand, { kind: 'reset' }> | ProfileFocusCommand
  | WorkspaceCommand | ReviewCommand | PresetCommand | ActivityCommand
  | { kind: 'restore'; incoming: ProfileState; confirm: true }
  | { kind: 'undo-restore' | 'discard-undo'; id: string; confirm: true }
  | { kind: 'focus-settings'; settings: FocusSettings }
  | { kind: 'keep-review'; id: string; draft: ReviewDraft }
  | { kind: 'reset'; confirmation: 'clear-entire-profile' }
  | { kind: 'load-sample'; today: string; createdAt: number; ids: readonly string[] };
export type ProfileRequest = { nowMs?: number; token: string; expected: AuthorityStamp; command: ProfileCommand };
export type ProfileReceipt = { token: string; effect: ProfileCommand['kind']; before: AuthorityStamp; after: AuthorityStamp };
export type ProfileState = {
  version: 2;
  stamp: AuthorityStamp;
  data: AuthorityData;
  focus: ProfileFocus;
  minWriter?: '1.4';
  undo?: { id: string; epoch: number; createdAt: number; expiresAt: number; previous: ProfileState; previousBackupEnabled?: boolean; applied: string };
  credits?: readonly FocusCredit[];
  workspace?: Workspace;
  activity?: BackupActivity;
  settings?: FocusSettings;
  presets?: FocusPresets;
  receipts: readonly ProfileReceipt[];
};

function exact(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && Reflect.ownKeys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

const profileKinds = new Set<string>(['study-plan', 'progress-options', 'preferences', 'start-focus', 'advance-focus', 'cancel-focus', 'discard-review', 'load-sample',
  'restore', 'undo-restore', 'discard-undo', 'backup-start', 'backup-reminders', 'backup-snooze',
  'focus-settings', 'keep-review', 'prepare-review', 'confirm-review', 'reopen-review', 'save-preset', 'delete-preset', 'pin-preset', 'unpin-preset']);

const undoWindow = 7 * 24 * 60 * 60 * 1000;

function appliedValues({ data, focus, settings, presets, workspace, credits }: Pick<ProfileState, 'credits' | 'data' | 'focus' | 'settings' | 'presets' | 'workspace'>) {
  return JSON.stringify([data, focus, settings, presets, ...(workspace ? [workspace] : []), ...(credits ? [credits] : [])]);
}

function snapshotOf(current: ProfileState): ProfileState {
  const stamp = { profile: 'portable', epoch: 0, revision: 0 };
  const generation = generationFor(stamp);
  const pending = current.focus.pending.map(item => item.batch
    ? { ...item, batch: { ...item.batch, generation } } : item);
  return structuredClone({
    version: 2, stamp, data: current.data, receipts: [], focus: { run: null, pending },
    ...(current.credits ? { credits: current.credits } : {}),
    ...(current.workspace ? { workspace: current.workspace } : {}),
    ...(current.presets ? { presets: current.presets } : {}),
    ...(current.settings ? { settings: current.settings } : {}),
  });
}

function validContents(value: unknown): value is ProfileState {
  const fields = ['version', 'stamp', 'data', 'focus', 'receipts'];
  if (value && typeof value === 'object' && 'undo' in value) {
    const undo = value.undo;
    const hasToggle = undo && typeof undo === 'object' && 'previousBackupEnabled' in undo;
    if ((hasToggle && typeof undo.previousBackupEnabled !== 'boolean')
      || !exact(undo, ['id', 'epoch', 'createdAt', 'expiresAt', 'previous', 'applied', ...(hasToggle ? ['previousBackupEnabled'] : [])])
      || !isOperationId(undo.id) || typeof undo.createdAt !== 'number' || undo.createdAt < 0
      || !Number.isSafeInteger(undo.createdAt) || !Number.isSafeInteger(undo.expiresAt)
      || undo.expiresAt !== undo.createdAt + undoWindow
      || !isPortableProjection(undo.previous)) return false;
    // Older candidates reject unknown fields on the whole row. Keep old
    // snapshots readable and install the floor on every protected write.
    if ('minWriter' in value) {
      if (value.minWriter !== '1.4') return false;
      fields.push('minWriter');
    }
    fields.push('undo');
  }
  if (value && typeof value === 'object' && 'credits' in value) fields.push('credits');
  if (value && typeof value === 'object' && 'workspace' in value) {
    if (!isWorkspace(value.workspace)) return false;
    fields.push('workspace');
  }
  if (value && typeof value === 'object' && 'activity' in value) {
    if (!isBackupActivity(value.activity)) return false;
    fields.push('activity');
  }
  if (value && typeof value === 'object' && 'settings' in value) {
    if (!validSettings(value.settings)) return false;
    fields.push('settings');
  }
  if (value && typeof value === 'object' && 'presets' in value) {
    if (!isFocusPresets(value.presets)) return false;
    fields.push('presets');
  }
  if (!exact(value, fields) || value.version !== 2
    || !isAuthorityStamp(value.stamp) || !isAuthorityData(value.data) || !isProfileFocus(value.focus)
    || !Array.isArray(value.receipts) || value.receipts.length > maxProofs
    || Reflect.ownKeys(value.receipts).length !== value.receipts.length + 1) return false;
  if ('credits' in value && !validFocusCredits(value.credits, value.data.sessions, value.focus)) return false;
  if (value.workspace && isWorkspace(value.workspace) && value.workspace.preferences
    && value.workspace.preferences.theme !== value.data.theme) return false;
  // A frozen ID belongs solely to one pending review until the atomic save.
  const reserved = new Set(value.data.sessions.map(row => row.id.toLowerCase()));
  for (const { batch } of value.focus.pending) {
    if (!batch) continue;
    if (batch.generation !== generationFor(value.stamp)) return false;
    for (const row of batch.entries) {
      const id = row.id.toLowerCase();
      if (reserved.has(id)) return false;
      reserved.add(id);
    }
  }
  return true;
}

// A portable projection is input for restore planning only. Without receipts
// it cannot authorize a write or stand in for a verified database row.
export function isPortableProjection(value: unknown): value is ProfileState {
  if (value && typeof value === 'object' && 'undo' in value) return false;
  if (!validContents(value) || value.activity || value.focus.run || value.receipts.length || value.stamp.profile !== 'portable'
    || value.stamp.epoch !== 0 || value.stamp.revision !== 0) return false;
  for (const rows of [value.data.sessions, value.data.exams]) {
    if (new Set(rows.map(item => item.id.toLowerCase())).size !== rows.length) return false;
  }
  return true;
}

export function isProfileState(value: unknown): value is ProfileState {
  if (!validContents(value)) return false;
  if (value.workspace?.preferences
    && value.workspace.preferences.reminders.backupEnabled !== (value.activity?.enabled ?? true)) return false;
  if (value.undo && (value.undo.epoch !== value.stamp.epoch || value.stamp.epoch === 0
    || value.focus.run || value.undo.applied !== appliedValues(value))) return false;
  const tokens = new Set<string>();
  let cursor = value.stamp;
  if (value.receipts.length === 0 && (value.focus.run !== null || value.focus.pending.length !== 0)) return false;
  for (let i = value.receipts.length - 1; i >= 0; i--) {
    const receipt: unknown = value.receipts[i];
    if (!exact(receipt, ['token', 'effect', 'before', 'after']) || !isOperationId(receipt.token)
      || tokens.has(receipt.token) || !isAuthorityStamp(receipt.before) || !isAuthorityStamp(receipt.after)
      || !sameAuthorityStamp(receipt.after, cursor) || typeof receipt.effect !== 'string'
      || (!isStudyEffect(receipt.effect) && !profileKinds.has(receipt.effect))) return false;
    const next = nextStamp(receipt.before, receipt.effect);
    if (!next || !sameAuthorityStamp(next, cursor)) return false;
    if (value.undo && receipt.after.epoch === value.stamp.epoch) {
      if (receipt.effect === 'restore') {
        if (receipt.token !== value.undo.id) return false;
      } else if (receipt.effect !== 'backup-start' && receipt.effect !== 'backup-snooze') return false;
    }
    // Reset removes all pre-reset operation identifiers, including session IDs.
    if (receipt.effect === 'reset') {
      if (i !== 0) return false;
      if (value.receipts.length > 1) return true;
      return !value.credits && !value.workspace && !value.activity && !value.settings && !value.presets && value.data.sessions.length === 0 && value.data.exams.length === 0
        && value.data.theme === 'system' && value.data.goalMinutes === 600
        && value.focus.run === null && value.focus.pending.length === 0;
    }
    tokens.add(receipt.token);
    cursor = receipt.before;
  }
  return value.receipts.length === maxProofs || (cursor.epoch === 0 && cursor.revision === 0);
}

export function initialProfile(profile: string, data?: AuthorityData): ProfileState | null {
  const study = createAuthorityState(profile, data);
  return study && { ...study, version: 2, focus: { run: null, pending: [] } };
}

type Decision = { kind: 'put'; next: ProfileState; receipt: ProfileReceipt }
  | { kind: 'blocked'; reason: 'invalid-command' | 'stale' | 'duplicate-token' | 'stamp-exhausted' };

export function planProfileMutation(current: ProfileState, request: ProfileRequest): Decision {
  const invalid = { kind: 'blocked', reason: 'invalid-command' } as const;
  if (!isAuthorityStamp(request.expected) || !isOperationId(request.token) || !request.command) return invalid;
  if (!sameAuthorityStamp(current.stamp, request.expected)) return { kind: 'blocked', reason: 'stale' };
  if (current.receipts.some(item => item.token === request.token)) return { kind: 'blocked', reason: 'duplicate-token' };
  const { command } = request;
  const stamp = nextStamp(current.stamp, command.kind);
  if (!stamp) return { kind: 'blocked', reason: 'stamp-exhausted' };
  let { data, focus, presets, settings, activity, workspace, credits } = current;
  // The snapshot survives bookkeeping only. A committed edit removes the
  // previous snapshot in the very same row, even if values later revert.
  const preserveUndo = command.kind === 'backup-start' || command.kind === 'backup-snooze';
  const time = request.nowMs;
  let undo = preserveUndo && current.undo && time !== undefined
    && time >= current.undo.createdAt && time < current.undo.expiresAt ? current.undo : undefined;
  switch (command.kind) {
    case 'restore': case 'undo-restore': {
      const now = request.nowMs;
      if (command.confirm !== true || now === undefined || !Number.isSafeInteger(now) || now < 0
        || !Number.isSafeInteger(now + undoWindow) || current.focus.run) return invalid;
      const slot = current.undo;
      const incoming = command.kind === 'restore' ? command.incoming
        : slot && slot.id === command.id && now >= slot.createdAt && now < slot.expiresAt ? slot.previous : null;
      if (!incoming) return invalid;
      const projected = projectRestore(current, incoming, stamp, command.kind === 'undo-restore');
      if (!projected) return invalid;
      ({ data, focus, settings, presets, workspace, credits } = projected);
      if (command.kind === 'restore') {
        undo = { id: request.token, epoch: stamp.epoch, createdAt: now, expiresAt: now + undoWindow,
          previous: snapshotOf(current), applied: appliedValues(projected),
          ...(!current.workspace?.preferences ? { previousBackupEnabled: current.activity?.enabled ?? true } : {}) };
      }
      break;
    }
    case 'discard-undo':
      if (command.confirm !== true || !current.undo || current.undo.id !== command.id) return invalid;
      break;
    case 'backup-start': case 'backup-reminders': case 'backup-snooze': {
      if (request.nowMs === undefined) return invalid;
      const updated = updateBackupActivity(activity, request.nowMs, command);
      if (!updated) return invalid;
      activity = updated;
      break;
    }
    case 'study-plan': case 'progress-options': case 'preferences': {
      const updated = changeWorkspace(workspace, command);
      if (!updated) return invalid;
      workspace = updated;
      if (command.kind === 'preferences') data = { ...data, theme: command.value.theme };
      break;
    }
    case 'focus-settings':
      if (!validSettings(command.settings)) return invalid;
      if (focus.run?.config.mode === 'pomodoro' && command.settings.transitions !== settings?.transitions) return invalid;
      settings = { ...command.settings };
      break;
    case 'reset': {
      workspace = undefined;
      activity = undefined;
      settings = undefined;
      if (command.confirmation !== 'clear-entire-profile') return invalid;
      const empty = initialProfile(stamp.profile);
      if (!empty) return invalid;
      data = empty.data;
      focus = empty.focus;
      credits = undefined;
      presets = undefined;
      break;
    }
    case 'load-sample': {
      if (data.sessions.length !== 0 || data.goalMinutes !== 600 || data.exams.length !== 0
        || focus.run !== null || focus.pending.length !== 0) return invalid;
      if (!isStudyDate(command.today) || typeof command.createdAt !== 'number'
        || !Number.isSafeInteger(command.createdAt) || command.createdAt < 0
        || !Array.isArray(command.ids) || command.ids.length !== sampleData.length) return invalid;
      const seenIds = new Set<string>();
      for (const id of command.ids) {
        if (typeof id !== 'string') return invalid;
        const normalized = id.toLowerCase();
        if (seenIds.has(normalized)) return invalid;
        seenIds.add(normalized);
      }
      const sessions = sampleData.map(({ daysAgo, ...entry }, index) => ({
        ...entry,
        id: command.ids[index]!,
        createdAt: command.createdAt,
        studyDate: addDays(command.today, -daysAgo),
      }));
      data = { ...data, sessions };
      break;
    }
    case 'save-preset': case 'delete-preset': case 'pin-preset': case 'unpin-preset': {
      if (focus.run) return invalid;
      const changed = changePresets(presets ?? { items: [], pins: [] }, command);
      if (!changed) return invalid;
      presets = changed;
      break;
    }
    case 'keep-review': {
      const draft = focus.pending.find(item => item.review.runId === command.id);
      if (!draft || draft.batch) return invalid;
      focus = { ...focus, pending: focus.pending.map(item => item === draft
        ? { ...item, draft: command.draft } : item) };
      break;
    }
    case 'prepare-review': case 'confirm-review': case 'reopen-review': {
      const draft = focus.pending.find(item => item.review.runId === command.id);
      if (!draft) return invalid;
      if (command.kind === 'prepare-review') {
        const batch = { view: command.view, excluded: command.excluded, entries: command.entries,
          generation: generationFor(current.stamp) };
        if (draft.batch || !validReviewBatch(batch, draft.review)
          || !reviewProposal(data.sessions, current.stamp, batch)) return invalid;
        focus = { ...focus, pending: focus.pending.map(item => item === draft ? { mode: draft.mode, review: draft.review, batch } : item) };
      } else if (command.kind === 'reopen-review') {
        if (!draft.batch) return invalid;
        focus = { ...focus, pending: focus.pending.map(item => item === draft
          ? { mode: draft.mode, review: draft.review } : item) };
      } else {
        if (command.confirm !== true || !draft.batch) return invalid;
        const sessions = reviewProposal(data.sessions, current.stamp, draft.batch);
        if (!sessions) return invalid;
        data = { ...data, sessions };
        credits = [...(credits ?? []), { runId: draft.review.runId, sessionIds: draft.batch.entries.map(row => row.id) }];
        focus = { ...focus, pending: focus.pending.filter(item => item !== draft) };
      }
      break;
    }
    case 'start-focus': case 'advance-focus': case 'cancel-focus': case 'discard-review': {
      try {
        const changed = changeProfileFocus(focus, command);
        if (!changed) return invalid;
        focus = changed;
        if (command.kind === 'advance-focus' && command.action.type === 'set-transitions'
          && changed.run?.config.mode === 'pomodoro' && changed.run.config.transitions === command.action.transitions) {
          settings = { sound: false, destination: 'focus', ...settings, transitions: changed.run.config.transitions };
        }
      } catch { return invalid; }
      break;
    }
    default: {
      const changed = applyStudyCommand(data, command);
      if (!changed) return invalid;
      data = changed;
      if (credits && command.kind === 'delete-session') credits = pruneFocusCredits(credits, data.sessions);
    }
  }
  // Activity counters and snoozes belong to this device. Restore only the
  // pre-replacement toggle when the old profile had no preference record.
  if (command.kind === 'undo-restore' && !workspace?.preferences) {
    const enabled = current.undo?.previousBackupEnabled;
    if (enabled !== undefined && enabled !== (activity?.enabled ?? true)) {
      if (time === undefined) return invalid;
      const changed = updateBackupActivity(activity, time, { kind: 'backup-reminders', enabled });
      if (!changed) return invalid;
      activity = changed;
    }
  }
  if (workspace?.preferences) {
    const prefs = workspace.preferences;
    if (command.kind === 'preferences' || command.kind === 'restore' || command.kind === 'undo-restore') {
      if ((activity?.enabled ?? true) !== prefs.reminders.backupEnabled) {
        if (time === undefined) return invalid;
        const changed = updateBackupActivity(activity, time, { kind: 'backup-reminders', enabled: prefs.reminders.backupEnabled });
        if (!changed) return invalid;
        activity = changed;
      }
    } else if (command.kind === 'set-theme' || command.kind === 'backup-reminders') {
      workspace = { ...workspace, preferences: { ...prefs, theme: data.theme,
        reminders: { ...prefs.reminders, backupEnabled: activity?.enabled ?? true } } };
    }
  }
  if (command.kind === 'add-session' || command.kind === 'confirm-review') {
    const added = data.sessions.length - current.data.sessions.length;
    if (added > 0) {
      const now = request.nowMs ?? (command.kind === 'add-session' ? command.session.createdAt : undefined);
      if (now !== undefined) {
        const updated = updateBackupActivity(activity, now, added);
        if (!updated) return invalid;
        activity = updated;
      } else if (activity) return invalid;
    }
  }
  const receipt = { token: request.token, effect: command.kind, before: current.stamp, after: stamp };
  const receipts = command.kind === 'reset' ? [receipt] : [...current.receipts, receipt].slice(-maxProofs);
  const next: ProfileState = { version: 2, stamp, data, focus, receipts, ...(credits?.length ? { credits } : {}), ...(workspace ? { workspace } : {}), ...(undo ? { undo, minWriter: '1.4' as const } : {}), ...(activity ? { activity } : {}), ...(presets ? { presets } : {}), ...(settings ? { settings } : {}) };
  return isProfileState(next) ? { kind: 'put', next, receipt } : invalid;
}
