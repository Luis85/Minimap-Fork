// Typen für tests/unit/scripts/app-dienst.test.ts (tsc liest .mjs ohne allowJs nicht).
export type Verdict = 'green' | 'red' | 'open'
export interface Check {
  name: string
  app: string
  status: string
  conclusion: string | null
  started: string | null
}
export type Next = { target?: string; reason?: string }
export declare const LOOK_MS: number
export declare const LEAVE_MS: number
export declare function verdictOf(checks: readonly Check[]): Verdict
export declare function nextVersion(
  from: {
    git: (args: string[]) => { status: number | null; stdout: string }
    verdict: (commit: string) => Verdict | Promise<Verdict>
  },
  branches: { remote: string; local: string }
): Promise<Next>
export declare function keepRunning(parts: {
  next: () => Promise<Next>
  apply: (target: string) => void | Promise<void>
  start: () => { ended: Promise<number> } | Promise<{ ended: Promise<number> }>
  request: { put(target: string): void; drop(): void; pending(): boolean }
  wait: (ms: number) => Promise<void>
  now: () => number
  say: (text: string) => void
  stop: AbortSignal
}): Promise<void>
export declare function unitOf(unit: { worktree: string; command: readonly string[]; path: string }): string
export declare function sessionEnvironment(text: string): Record<string, string>
