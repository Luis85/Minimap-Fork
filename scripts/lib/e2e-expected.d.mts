export type Case = { id: string; file: string; title: string; path: string }
export type Verdict = {
  listed: number
  passed: number
  missing: Case[]
  notRun: Case[]
  skipped: Case[]
  failed: Case[]
  quarantined: Case[]
}
export declare function compareCases(list: unknown, result: unknown): Verdict
export declare function verdictPasses(verdict: Verdict): boolean
export declare function verdictLines(verdict: Verdict): string[]
export declare function repeatableFailures(verdict: Verdict | undefined): Case[] | undefined
