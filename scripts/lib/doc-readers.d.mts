// Typen für tests/unit/scripts/doc-readers.test.ts (tsc liest .mjs ohne allowJs nicht).
import type { Git } from './change-scope.mjs'

export declare function docReaders(files: string[], sources: { path: string; text: string }[]): string[]
export declare function namedReaders(files: string[], sources: { path: string; text: string }[]): string[]
export declare function testSources(git: Git, root: string): { path: string; text: string }[] | null
export declare function touchesDocs(files: string[]): boolean
