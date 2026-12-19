import { expect, it } from 'vitest';
import { MAX_TALLY_BACKUP_BYTES, preflightBackupEnvelope } from './backupEnvelope';

const encoder = new TextEncoder();
const input = (text: string) => preflightBackupEnvelope(encoder.encode(text));
const frame = {
  format: 'tally-backup',
  formatVersion: 1,
  appVersion: 'test-only',
  exportedAt: 'not interpreted by preflight',
  data: { sample: 'विज्ञान' },
  focus: { sample: 'مرحبا' },
};
const json = JSON.stringify(frame);

it('returns an unvalidated v1 candidate and exposes only the named outer fields', () => {
  const withExtra = JSON.stringify({ ...frame, pendingUndo: { doNotAccept: true }, activeUndo: true });
  expect(input(withExtra)).toEqual({ kind: 'candidate', envelope: frame });
});

it('does not guess supported metadata or nested schemas from v1 framing', () => {
  const opaque = { ...frame, appVersion: null, exportedAt: { unknown: true }, data: [], focus: null };
  expect(input(JSON.stringify(opaque))).toEqual({ kind: 'candidate', envelope: opaque });
});

it('accepts optional UTF-8 BOM and refuses empty and whitespace-only input', () => {
  expect(input('\uFEFF' + json)).toEqual({ kind: 'candidate', envelope: frame });
  for (const text of ['', '\uFEFF', '\r\n\t  ']) expect(input(text)).toEqual({ kind: 'empty' });
});

it('distinguishes invalid UTF-8, malformed JSON, and a non-Tally document', () => {
  expect(preflightBackupEnvelope(new Uint8Array([0xc3, 0x28]))).toEqual({ kind: 'invalid-encoding' });
  expect(input('{"format":"tally-backup"')).toEqual({ kind: 'invalid-json' });
  for (const text of ['null', '[]', '12', '{"format":"generic"}']) expect(input(text)).toEqual({ kind: 'not-tally' });
});

it('reports future format first, rejects unsupported and malformed versions without coercion', () => {
  expect(input('{"format":"tally-backup","formatVersion":2}')).toEqual({ kind: 'newer-version' });
  expect(input(JSON.stringify({ ...frame, formatVersion: 0 }))).toEqual({ kind: 'unsupported-version' });
  for (const formatVersion of [undefined, null, '1', 1.1, -1, Number.MAX_SAFE_INTEGER + 1]) {
    expect(input(JSON.stringify({ ...frame, formatVersion }))).toEqual({ kind: 'invalid-envelope' });
  }
});

it('requires the four outer payload/metadata fields without inspecting their shape', () => {
  for (const key of ['appVersion', 'exportedAt', 'data', 'focus'] as const) {
    expect(input(JSON.stringify({ ...frame, [key]: undefined }))).toEqual({ kind: 'invalid-envelope' });
  }
});

it('counts bytes, allows exactly 5 MB, and refuses one byte over before decoding', () => {
  expect(MAX_TALLY_BACKUP_BYTES).toBe(5_000_000);
  const exactly = new Uint8Array(MAX_TALLY_BACKUP_BYTES).fill(0x20);
  exactly.set(encoder.encode(json));
  expect(preflightBackupEnvelope(exactly)).toEqual({ kind: 'candidate', envelope: frame });
  const over = new Uint8Array(MAX_TALLY_BACKUP_BYTES + 1).fill(0xff);
  expect(preflightBackupEnvelope(over)).toEqual({ kind: 'too-large' });
});
