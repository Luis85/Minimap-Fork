// Typen für tests/unit/scripts/parallel-steps.test.ts (tsc liest .mjs ohne allowJs nicht).
export type Step = { name: string; file: string; args: string[] }
export declare function typecheckSteps(node: string, root: string): Step[]
export declare function checkFastSteps(node: string, root: string, changed: string[]): Step[]
export declare function runSteps(
  steps: Step[],
  run: (step: Step) => Promise<{ code: number | null; out: string }>,
  io: { log: (text: string) => void; now: () => number }
): Promise<{ ok: boolean; failed: string[] }>
export declare function runStepsInTerminal(steps: Step[], root: string): Promise<number>
