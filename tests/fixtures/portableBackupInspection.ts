// QA-only: these are trusted, fictional observations. No storage adapter can
// synthesize an authoritative tag from matching independent reads. Nothing
// here validates a wire payload, exports bytes, or authorizes a side effect.

type Anchor = Readonly<{ profile: string; revision: string }>;

type VerifiedSlice = Readonly<{
  state: 'verified-present' | 'verified-empty';
  anchor: Anchor;
  witness: string; // opaque fixture identity for already-settled evidence
}>;
type Slice = VerifiedSlice | Readonly<{
  state: 'missing' | 'unknown' | 'partial' | 'unsupported' | 'unconfirmed';
}>;

type Selection = Readonly<{
  state: 'selected';
  request: string;
  snapshot: string;
  seal: string;
}>;

type Source =
  | Readonly<{ kind: 'atomic-authoritative'; anchor: Anchor }>
  | Readonly<{
    kind: 'sealed-immutable';
    anchor: Anchor;
    snapshot: string;
    seal: string;
    selection: Selection | Readonly<{ state: 'unselected' | 'unknown' }>;
  }>
  | Readonly<{ kind: 'independent-reads'; anchor: Anchor }>;

export type FictionalBackupObservation = Readonly<{
  source: Source;
  settlement: 'committed' | 'pending' | 'unconfirmed' | 'unknown';
  compatibility: 'supported' | 'unsupported' | 'unknown';
  study: Slice;
  focus: Slice;
}>;

type Refusal =
  | 'independent-reads'
  | 'unsupported'
  | 'pending'
  | 'unknown'
  | 'missing'
  | 'partial'
  | 'unconfirmed'
  | 'mixed-evidence'
  | 'selection-required'
  | 'selection-changed'
  | 'source-changed'
  | 'evidence-changed';

type Result = { kind: 'blocked'; reason: Refusal } | { kind: 'matches-for-inspection' };

const sameAnchor = (a: Anchor, b: Anchor) => a.profile === b.profile && a.revision === b.revision;
const verified = (slice: Slice): slice is VerifiedSlice =>
  slice.state === 'verified-empty' || slice.state === 'verified-present';
const block = (reason: Refusal): Result => ({ kind: 'blocked', reason });

function ineligible({ source, settlement, compatibility, study, focus }: FictionalBackupObservation): Refusal | null {
  if (source.kind === 'independent-reads') return 'independent-reads';
  if (compatibility !== 'supported') return compatibility;
  if (settlement !== 'committed') return settlement;
  if (source.kind === 'sealed-immutable') {
    const { selection } = source;
    if (selection.state !== 'selected') return 'selection-required';
    if (selection.snapshot !== source.snapshot || selection.seal !== source.seal) return 'selection-changed';
  }
  for (const slice of [study, focus]) {
    if (!verified(slice)) return slice.state;
    if (!sameAnchor(source.anchor, slice.anchor)) return 'mixed-evidence';
  }
  return null;
}

/** Compare the shown observation with another trusted one from the same boundary. */
export function inspectFictionalBackupSource(
  shown: FictionalBackupObservation,
  observed: FictionalBackupObservation,
): Result {
  const refused = ineligible(shown) ?? ineligible(observed);
  if (refused) return block(refused);

  const { source: before } = shown;
  const { source: after } = observed;
  if (before.kind !== after.kind || !sameAnchor(before.anchor, after.anchor)) return block('source-changed');
  if (before.kind === 'sealed-immutable' && after.kind === 'sealed-immutable') {
    if (before.selection.state !== 'selected' || after.selection.state !== 'selected'
      || before.selection.request !== after.selection.request
      || before.snapshot !== after.snapshot || before.seal !== after.seal) return block('selection-changed');
  }
  for (const slice of ['study', 'focus'] as const) {
    const a = shown[slice];
    const b = observed[slice];
    if (!verified(a) || !verified(b) || a.state !== b.state || a.witness !== b.witness) {
      return block('evidence-changed');
    }
  }
  return { kind: 'matches-for-inspection' };
}
