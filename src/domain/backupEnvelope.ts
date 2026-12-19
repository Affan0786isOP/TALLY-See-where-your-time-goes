// §1.5 says 5 MB. The sprint uses decimal MB (5,000,000 bytes).
// A future file picker must check File.size against this before reading bytes.
export const MAX_TALLY_BACKUP_BYTES = 5_000_000;

const FORMAT = 'tally-backup';
const VERSION = 1;
const REQUIRED_FIELDS = ['appVersion', 'exportedAt', 'data', 'focus'] as const;

type BackupCandidate = {
  format: typeof FORMAT;
  formatVersion: typeof VERSION;
  appVersion: unknown;
  exportedAt: unknown;
  data: unknown;
  focus: unknown;
  workspace?: unknown;
};

type Refusal =
  | 'too-large'
  | 'empty'
  | 'invalid-encoding'
  | 'invalid-json'
  | 'not-tally'
  | 'invalid-envelope'
  | 'newer-version'
  | 'unsupported-version';

type PreflightResult = { kind: 'candidate'; envelope: BackupCandidate } | { kind: Refusal };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Inspect only the UTF-8 framing. A candidate has not passed schema validation
 * and is not eligible for restore. Nested values and metadata remain untrusted.
 */
export function preflightBackupEnvelope(bytes: Uint8Array, strict = false): PreflightResult {
  if (bytes.byteLength > MAX_TALLY_BACKUP_BYTES) return { kind: 'too-large' };

  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { kind: 'invalid-encoding' };
  }
  if (!text.trim()) return { kind: 'empty' };

  let envelope: unknown;
  try {
    envelope = JSON.parse(text);
  } catch {
    return { kind: 'invalid-json' };
  }

  if (!isRecord(envelope) || !Object.hasOwn(envelope, 'format') || envelope.format !== FORMAT) {
    return { kind: 'not-tally' };
  }
  const version = envelope.formatVersion;
  if (!Object.hasOwn(envelope, 'formatVersion') || typeof version !== 'number'
    || !Number.isSafeInteger(version) || version < 0) return { kind: 'invalid-envelope' };
  // A future format may have different fields; report its version first.
  if (version > VERSION) return { kind: 'newer-version' };
  if (version < VERSION) return { kind: 'unsupported-version' };

  if (!REQUIRED_FIELDS.every((name) => Object.hasOwn(envelope, name))) return { kind: 'invalid-envelope' };

  const workspace = Object.hasOwn(envelope, 'workspace');
  if (workspace && !strict) return { kind: 'invalid-envelope' };
  if (strict && Object.keys(envelope).length !== REQUIRED_FIELDS.length + (workspace ? 3 : 2)) return { kind: 'invalid-envelope' };
  return {
    kind: 'candidate',
    envelope: {
      format: FORMAT,
      formatVersion: VERSION,
      appVersion: envelope.appVersion,
      exportedAt: envelope.exportedAt,
      data: envelope.data,
      focus: envelope.focus,
      ...(workspace ? { workspace: envelope.workspace } : {}),
    },
  };
}
