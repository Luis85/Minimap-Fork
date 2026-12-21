export type Stage = 'ideation' | 'design' | 'refinement' | 'in-development' | 'in-review'

export interface PrMeta {
  schema_version: 2
  id: string
  title: string
  stage: Stage | null
  owner: string | null
  collaborators: string[]
  claim: { status: 'claimed' | 'open' | 'released'; since: string | null }
  /** Was den PR aufhält; leer heißt nicht blockiert. */
  blocked_by: Blocker[]
  /** Verweis auf den Arbeitsstand (M15), sobald Minimap ihn führt. */
  arbeitsstand: string | null
  branch: string | null
  base: string | null
  worktree: string | null
  created_at: string
  updated_at: string
  github: ({ number: number; url: string; node_id: string; labels: string[] } & Record<string, unknown>) | null
}

export type BlockerKind = 'pr' | 'ticket' | 'issue' | 'other'

export interface Blocker {
  ref: string
  kind: BlockerKind
  reason: string | null
  since: string
}

export interface ParsedRecord {
  meta: PrMeta
  description: string
  sections: string
}

export interface UpdateOptions {
  now: string
  owner?: string
  event?: string
  contributor?: string
  worktree?: string
  stage?: string
  block?: string
  reason?: string
  unblock?: string
}

export declare const FIELDS: string
export declare const STAGES: Stage[]
export declare const BLOCKER_KINDS: BlockerKind[]
export declare function blockerKind(ref: string): BlockerKind
export declare function blockersOf(
  previous: Blocker[] | null | undefined,
  input: { block?: string; reason?: string; unblock?: string; now: string }
): Blocker[]
export declare function idFor(branch: string, seed: unknown): string
export declare function idMarker(id: string): string
export declare function idFromBody(body: string | null | undefined): string | null
export declare function stageOf(labels: string[]): Stage | null
export declare function newMeta(input: {
  title: string
  branch: string
  base?: string
  owner?: string | null
  worktree?: string | null
  stage?: string
  now: string
  seed?: string
}): PrMeta
export declare function migrate(meta: Record<string, unknown>, body?: string): PrMeta
export declare function claimOf(
  previous: PrMeta | null,
  input: { event?: string; owner?: string; labels?: string[]; now: string }
): Pick<PrMeta, 'owner' | 'claim'>
export declare function updateMeta(
  previous: PrMeta | null,
  pr: Record<string, unknown> | null,
  options: UpdateOptions
): PrMeta
export declare function parseRecord(text: string): ParsedRecord | null
export declare function addLine(sections: string, section: string, line: string): string
export declare function mirrorOf(
  comments: { author?: { login?: string }; body?: string; createdAt?: string; url?: string }[] | undefined
): string
export declare function renderRecord(meta: PrMeta, description: string, sections: string, mirror?: string): string
export declare function findRecord<R extends { meta: PrMeta }>(
  records: R[],
  key: { id?: string; number?: number; branch?: string; marker?: string | null }
): R | null
