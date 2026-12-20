import { useRef, useState } from 'react';
import { selectionKey } from '../../storage/profileSelection';
import { legacyFocusKeyClear, prepareLegacyCopy } from '../../storage/legacyCopy';
import { createProfileDatabase } from '../../storage/profileDatabase';
import type { ProfileState } from '../../storage/profileModel';
import { sameAuthorityStamp } from '../../storage/studyAuthorityModel';
import { ProfilePreview } from './ProfilePreview';

type Preview = Extract<Awaited<ReturnType<ReturnType<typeof prepareLegacyCopy>['preview']>>, { status: 'preview' }>;
const unfinished = 'Check the original profile for an unfinished timer or reset before switching.';
const unavailable = 'The profile could not be verified. Reload to check the saved records.';

export function ProfileChooser({ selected }: { selected: boolean }) {
  const [preview, setPreview] = useState<Preview>();
  const [target, setTarget] = useState<ProfileState>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const copy = useRef<ReturnType<typeof prepareLegacyCopy> | null>(null);

  async function perform(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try { await task(); }
    catch { setMessage(unavailable); }
    finally { setBusy(false); }
  }

  async function inspect() {
    const stored = await createProfileDatabase(indexedDB).read();
    if (!legacyFocusKeyClear(localStorage)) return setMessage(unfinished);
    if (stored.status === 'committed') {
      setTarget(stored.value);
      return;
    }
    if (stored.status !== 'uninitialized') return setMessage(unavailable);
    if (localStorage.getItem('tally.data') === null) {
      return setMessage('No saved study profile was found to copy. Check for recovery messages or unfinished timers before adding records.');
    }
    copy.current = prepareLegacyCopy(indexedDB, localStorage, () => crypto.randomUUID());
    const result = await copy.current.preview();
    if (result.status === 'preview') setPreview(result);
    else setMessage(result.reason === 'legacy-focus-unverified'
      ? 'A timer may still have unsaved work. Check your original timer before copying.'
      : 'TALLY could not verify all original records. Check for recovery messages before copying.');
  }

  async function confirm() {
    if (!preview || !copy.current) return;
    const result = await copy.current.confirm(preview.id, 'COPY');
    setPreview(undefined);
    if (result.status !== 'copied') {
      setMessage('Copy not confirmed. Your original profile is still selected. Check both profiles before continuing.');
      return;
    }
    const fresh = await createProfileDatabase(indexedDB).read();
    if (fresh.status !== 'committed' || fresh.value.stamp.profile !== result.destinationProfile
      || fresh.value.stamp.epoch !== 0 || fresh.value.stamp.revision !== 0) return setMessage(unavailable);
    if (!legacyFocusKeyClear(localStorage)) return setMessage(unfinished);
    setTarget(fresh.value);
    setMessage('Copy verified. You are still using the original profile.');
  }

  async function select() {
    if (selected) {
      localStorage.removeItem(selectionKey);
      if (localStorage.getItem(selectionKey) !== null) return setMessage(unavailable);
    } else {
      if (!target) return;
      const fresh = await createProfileDatabase(indexedDB).read();
      if (fresh.status !== 'committed' || !sameAuthorityStamp(target.stamp, fresh.value.stamp)) {
        setTarget(undefined);
        return setMessage('The copy changed. Review it again before switching.');
      }
      if (!legacyFocusKeyClear(localStorage)) {
        setTarget(undefined);
        return setMessage(unfinished);
      }
      localStorage.setItem(selectionKey, target.stamp.profile);
      if (localStorage.getItem(selectionKey) !== target.stamp.profile) return setMessage(unavailable);
    }
    location.reload();
  }

  return <section aria-label="Local profiles" aria-busy={busy}>
    <p>{selected ? 'You are using the separate local profile.' : 'You are using your original profile.'}
      {' '}Switching reloads TALLY. Each profile keeps its own changes. Other open tabs may still show the earlier profile.</p>
    {message && <p aria-live="polite">{message}</p>}
    {!selected && !preview && !target &&
      <button type="button" className="text-button" disabled={busy} onClick={() => perform(inspect)}>Review local copy</button>}
    {preview && <>
      <ProfilePreview snapshot={preview.snapshot} destination="New profile in this browser" />
      <button type="button" className="primary-button" disabled={busy} onClick={() => perform(confirm)}>Create separate copy</button>
      <button type="button" className="text-button" disabled={busy} onClick={() => { copy.current?.cancel(); setPreview(undefined); }}>Cancel</button>
    </>}
    {target && <p>The separate profile has {target.data.sessions.length} sessions, {target.data.exams.length} exams,
      {' '}{target.focus.pending.length} pending reviews and {target.focus.run ? 'one timer' : 'no timer'}.</p>}
    {(selected || target) && <button type="button" className="text-button" disabled={busy} onClick={() => perform(select)}>
      {selected ? 'Return to original profile' : 'Use separate profile'}
    </button>}
  </section>;
}
