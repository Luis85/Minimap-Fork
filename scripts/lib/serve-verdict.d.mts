// Typen für tests/unit/scripts/serve-verdict.test.ts (tsc liest .mjs ohne allowJs nicht).
export declare function startProblem(cli: { running: boolean; stdout: string }): string | undefined
export declare function statusProblem(answer: { code: number | string; stdout: string }): string | undefined
export declare function endProblem(end: {
  exitCode: number | null
  signalCode: string | null
  core: number
  coreLeft: boolean
}): string | undefined
