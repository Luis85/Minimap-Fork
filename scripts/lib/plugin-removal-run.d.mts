// Typen für tests/unit/scripts/plugin-removal.test.ts.
export type Tolerated = { file: string; followUp: string }
export type ForeignFile = { file: string; lines: string[] }
export type CheckErrors = { check: string; name: string; files: ForeignFile[] }
export type ProbeResult = { removed?: string[]; tolerated?: Tolerated[] } & (
  | { ok: true }
  | { reason: 'foreign-errors'; byCheck: CheckErrors[] }
  | { reason: 'check-aborted'; check: string; out: string }
  | { reason: 'worktree-failed'; out: string }
  | { reason: 'invalid-list' | 'unknown-id' | 'list-entry-missing' | 'uses-unreadable' }
)
export declare function probeRemoval(options: {
  root: string
  tools: string
  id: string
  log: (text: string) => void
}): Promise<ProbeResult>
export declare function reportLines(id: string, result: ProbeResult, perFile?: number): string[]
