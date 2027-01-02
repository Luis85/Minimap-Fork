// Typen für tests/unit/scripts/test-reach.test.ts (tsc liest .mjs ohne allowJs nicht).
import type { Git } from './change-scope.mjs'

type Source = { path: string; text: string }
export declare function reachedTests(files: string[], sources: Source[]): string[]
export declare function codeSources(git: Git, root: string): Source[] | null
