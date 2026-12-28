// Typen für tests/unit/scripts/harness-ports.test.ts (tsc liest .mjs ohne allowJs nicht).
import type ts from 'typescript'

export declare function harnessErrors(checker: ts.TypeChecker, file: ts.SourceFile): ts.Diagnostic[]
