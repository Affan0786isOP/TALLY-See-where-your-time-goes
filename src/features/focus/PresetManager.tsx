import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { normalizeSubject } from '../../domain/entry';
import { BUILTIN_ROUTINES, MAX_PINNED_PRESETS as MAX_PINS, type FocusPreset, type FocusPresets, type PresetCommand } from '../../domain/focusPresets';
import type { FocusConfig, PomodoroTiming } from '../../domain/focusTimer';
import { Field_ } from '../../ui/Field';
import './preset-manager.css';

export interface PresetManagerProps {
  presets: FocusPresets;
  config: FocusConfig | null;
  subject: string;
  busy: boolean;
  onCommand: (command: PresetCommand) => Promise<boolean>;
  onSelect: (preset: FocusPreset) => void;
  onBuiltin?: (timing: PomodoroTiming) => void;
}

function createPresetId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16));
  hex[12] = '4';
  hex[16] = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  const raw = hex.join('');
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
}

function formatConfigSummary(config: FocusConfig): string {
  switch (config.mode) {
    case 'countdown':
      return `${config.minutes} min countdown`;
    case 'pomodoro':
      return `${config.timing.focusMinutes}/${config.timing.shortBreakMinutes}/${config.timing.longBreakMinutes} min · ${config.timing.rounds} rounds`;
    case 'stopwatch':
      return 'Stopwatch';
  }
}

export function PresetManager({
  presets,
  config,
  subject,
  busy,
  onCommand,
  onSelect,
  onBuiltin,
}: PresetManagerProps) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const nameId = `${baseId}-name`;
  const subjectId = `${baseId}-subject`;
  const updateTimingId = `${baseId}-update-timing`;
  const nameRef = useRef<HTMLInputElement | null>(null);
  const replacementRef = useRef<HTMLFieldSetElement>(null);
  const pinOpener = useRef<HTMLButtonElement | null>(null);

  const [prevSubject, setPrevSubject] = useState(subject);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftSubject, setDraftSubject] = useState(() => normalizeSubject(subject));
  const [subjectDirty, setSubjectDirty] = useState(false);
  const [updateTiming, setUpdateTiming] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);

  const editingPreset = editingId
    ? presets.items.find((item) => item.id === editingId) ?? null
    : null;

  if (prevSubject !== subject) {
    setPrevSubject(subject);
    if (!editingPreset && !subjectDirty) {
      setDraftSubject(normalizeSubject(subject));
    }
  }

  // Older custom presets can have any ID. Keep them authoritative in both lists.
  const builtins = BUILTIN_ROUTINES.filter(routine => !presets.items.some(item => item.id === routine.id));
  const available = onBuiltin ? [...presets.items, ...builtins] : presets.items;
  const pendingPinPreset = pendingPinId && presets.pins.length >= MAX_PINS
    ? available.find((item) => item.id === pendingPinId && !presets.pins.includes(item.id)) ?? null
    : null;

  const pinnedPresets = presets.pins
    .map((pinId) => presets.items.find(item => item.id === pinId) ?? builtins.find(item => item.id === pinId))
    .filter(item => item !== undefined);

  const nameError = submitted && !draftName.trim() ? 'Preset name is required.' : undefined;
  const canSaveNew = config !== null;
  const canSubmit = editingPreset ? true : canSaveNew;

  const resetForm = (nextSubject = normalizeSubject(subject)) => {
    setEditingId(null);
    setDraftName('');
    setDraftSubject(nextSubject);
    setSubjectDirty(false);
    setUpdateTiming(false);
    setSubmitted(false);
  };

  const startEdit = (preset: FocusPreset) => {
    if (busy) return;
    setEditingId(preset.id);
    setDraftName(preset.name);
    setDraftSubject(preset.subject);
    setSubjectDirty(false);
    setUpdateTiming(false);
    setSubmitted(false);
    setPendingPinId(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !canSubmit) return;

    const trimmedName = draftName.trim();
    if (!trimmedName) {
      flushSync(() => setSubmitted(true));
      nameRef.current?.focus();
      return;
    }

    const nextSubject = normalizeSubject(draftSubject);
    if (editingPreset) {
      const nextConfig = updateTiming && config ? config : editingPreset.config;
      const ok = await onCommand({
        kind: 'save-preset',
        preset: {
          id: editingPreset.id,
          name: trimmedName,
          config: nextConfig,
          subject: nextSubject,
        },
        replace: true,
      });
      if (ok) resetForm();
      return;
    }

    if (!config) return;
    const ok = await onCommand({
      kind: 'save-preset',
      preset: {
        id: createPresetId(),
        name: trimmedName,
        config,
        subject: nextSubject,
      },
      replace: false,
    });
    if (ok) resetForm();
  };

  const handleDelete = async (id: string) => {
    if (busy) return;
    const ok = await onCommand({ kind: 'delete-preset', id });
    if (ok && editingId === id) {
      resetForm();
    }
    if (ok && pendingPinId === id) {
      setPendingPinId(null);
    }
  };

  const handlePinClick = async (preset: Pick<FocusPreset, 'id'>, opener: HTMLButtonElement) => {
    if (busy) return;
    setPendingPinId(null);
    if (presets.pins.includes(preset.id)) {
      await onCommand({ kind: 'unpin-preset', id: preset.id });
      return;
    }
    if (presets.pins.length >= MAX_PINS && pinnedPresets.length > 0) {
      pinOpener.current = opener;
      flushSync(() => setPendingPinId(preset.id));
      replacementRef.current?.focus();
      return;
    }
    await onCommand({ kind: 'pin-preset', id: preset.id });
  };

  const closeReplacement = () => {
    setPendingPinId(null);
    pinOpener.current?.focus();
  };

  const handleReplacePin = async (replaceId: string) => {
    if (busy || !pendingPinPreset) return;
    const ok = await onCommand({
      kind: 'pin-preset',
      id: pendingPinPreset.id,
      replaceId,
    });
    if (ok) closeReplacement();
  };

  return (
    <section className="focus-workspace__feedback" aria-labelledby={headingId}>
      <h3 id={headingId}>{editingPreset ? `Edit ${editingPreset.name}` : 'Presets'}</h3>

      <form className="focus-timing-form" noValidate onSubmit={handleSubmit}>
        <Field_ id={nameId} label="Preset name" error={nameError}>
          <input
            ref={nameRef}
            id={nameId}
            type="text"
            value={draftName}
            disabled={busy}
            aria-invalid={nameError ? 'true' : undefined}
            aria-describedby={nameError ? `${nameId}-error` : undefined}
            onChange={(event) => setDraftName(event.target.value)}
          />
        </Field_>

        <Field_ id={subjectId} label="Subject (optional)">
          <input
            id={subjectId}
            type="text"
            value={draftSubject}
            disabled={busy}
            onChange={(event) => {
              setSubjectDirty(true);
              setDraftSubject(event.target.value);
            }}
          />
        </Field_>

        {editingPreset && (
          <div className="focus-workspace__transitions">
            <label htmlFor={updateTimingId}>
              <input
                id={updateTimingId}
                type="checkbox"
                checked={updateTiming}
                disabled={busy || !config}
                onChange={(event) => setUpdateTiming(event.target.checked)}
              />
              <span>Update timing with current setup</span>
            </label>
          </div>
        )}

        <div className="focus-workspace__actions">
          <button
            type="submit"
            className="primary-button"
            disabled={busy || !canSubmit}
          >
            {editingPreset ? 'Save changes' : 'Save current setup'}
          </button>
          {editingPreset && (
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => resetForm()}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {pendingPinPreset && (
        <fieldset ref={replacementRef} tabIndex={-1} className="focus-workspace__transitions">
          <legend>
            3 presets pinned. Choose one to replace with {pendingPinPreset.name}:
          </legend>
          <div className="focus-workspace__actions">
            {pinnedPresets.map((pinned) => (
              <button
                key={pinned.id}
                type="button"
                className="text-button"
                disabled={busy}
                onClick={() => handleReplacePin(pinned.id)}
              >
                Replace {pinned.name}
              </button>
            ))}
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={closeReplacement}
            >
              Cancel
            </button>
          </div>
        </fieldset>
      )}

      {presets.items.length === 0 && <p>No custom presets saved yet.</p>}
      {available.length > 0 && (
        <ul className="preset-manager__list">
          {available.map((preset) => {
            const isPinned = presets.pins.includes(preset.id);
            const custom = 'config' in preset;
            return (
              <li key={preset.id} className="preset-manager__row">
                <div className="preset-manager__group">
                  <button
                    type="button"
                    className="text-button"
                    disabled={busy}
                    onClick={() => custom ? onSelect(preset) : onBuiltin?.(preset.timing)}
                  >
                    {custom ? preset.name : `${preset.name} · ${preset.timing.focusMinutes} min focus`}
                  </button>
                  {custom && <span>{formatConfigSummary(preset.config)}</span>}
                  {custom && preset.subject && <span>{preset.subject}</span>}
                  {isPinned && <span>Pinned</span>}
                </div>
                <div className="preset-manager__group">
                  <button
                    type="button"
                    className="text-button"
                    disabled={busy}
                    aria-label={`${isPinned ? 'Unpin' : 'Pin'} ${preset.name}`}
                    onClick={event => handlePinClick(preset, event.currentTarget)}
                  >
                    {isPinned ? 'Unpin' : 'Pin'}
                  </button>
                  {custom && <button
                    type="button"
                    className="text-button"
                    disabled={busy}
                    aria-label={`Edit ${preset.name}`}
                    onClick={() => startEdit(preset)}
                  >
                    Edit
                  </button>}
                  {custom && <button
                    type="button"
                    className="text-button"
                    disabled={busy}
                    aria-label={`Delete ${preset.name}`}
                    onClick={() => handleDelete(preset.id)}
                  >
                    Delete
                  </button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
