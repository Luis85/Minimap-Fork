// Typen für tests/unit/scripts/typecheck-parts.test.ts (tsc liest .mjs ohne allowJs nicht).
import type ts from 'typescript'
export declare function globalTypesIn(file: ts.SourceFile): { pos: number; end: number } | undefined
export declare function globalTypeErrors(file: ts.SourceFile): ts.Diagnostic[]
export declare function packageTypeErrors(
  files: readonly ts.SourceFile[],
  everywhere: ReadonlySet<string>
): ts.Diagnostic[]
export declare function isFromPackage(fileName: string): boolean
