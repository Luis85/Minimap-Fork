// Typen für tests/unit/scripts/app-dienst.test.ts (tsc liest .mjs ohne allowJs nicht).
export type Verdict = 'green' | 'red' | 'open'
export interface Check {
  name: string
  app: string
  status: string
  conclusion: string | null
  started: string | null
}
export type Held = 'branch' | 'changes' | 'commits' | 'rewritten' | 'dependencies' | 'paused' | 'backup'
export type Next = { target?: string; held?: Held; reason?: string }
export interface Known {
  failed?: { target: string; running: string } | undefined
  held?: Held | undefined
}
export interface App {
  ended: Promise<number>
  end: () => Promise<void>
  starved: () => boolean
}
export declare const LOOK_MS: number
export declare const LEAVE_MS: number
export declare const TRIAL_MS: number
export declare function verdictOf(checks: readonly Check[]): Verdict
export declare function nextVersion(
  from: {
    git: (args: string[]) => { status: number | null; stdout: string }
    verdict: (commit: string) => Verdict | Promise<Verdict>
    heads: () => Promise<readonly string[]>
  },
  branches: { remote: string; local: string; failed?: string | undefined }
): Promise<Next>
export declare function keepRunning(parts: {
  next: (failed: string | undefined) => Promise<Next>
  apply: (target: string) => string | Promise<string>
  back: (commit: string) => void | Promise<void>
  chats: { save(target: string): string; restore(target: string, saved: string): void }
  start: () => App | Promise<App>
  expected: () => boolean
  probe: () => Promise<'yes' | 'no' | 'offline'>
  request: { put(target: string): void; drop(): void; pending(): boolean }
  state: { read(): Known; write(known: Known): void }
  wait: (ms: number) => Promise<void>
  now: () => number
  say: (text: string) => void
  stop: AbortSignal
}): Promise<void>
export declare function pathWithoutNpm(path: string): string
export declare function unitOf(unit: { worktree: string; command: readonly string[]; path: string }): string
export declare const scopeRule: { folder: string; file: string; text: string }
export declare function sessionEnvironment(text: string): Record<string, string>
export function opensOwnFolder(cmdline: string): boolean
