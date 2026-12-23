// Typen für tests/unit/scripts/check-push.test.ts (tsc liest .mjs ohne allowJs nicht).
import type { Step } from './parallel-steps.mjs'

export declare function batches(files: string[], maxChars?: number): string[][]
export declare function changedFiles(...outputs: string[]): string[]
export declare function checkPushLanes(
  node: string,
  root: string,
  npmCli: string,
  changed: string[],
  exists: (file: string) => boolean
): Step[][][]
