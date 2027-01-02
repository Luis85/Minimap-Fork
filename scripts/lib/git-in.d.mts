// Typen für tests/unit/scripts/test-reach.test.ts (tsc liest .mjs ohne allowJs nicht).
import type { Git } from './change-scope.mjs'

export declare const gitIn: (root: string) => Git
