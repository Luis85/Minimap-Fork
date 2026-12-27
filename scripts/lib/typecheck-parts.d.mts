// Typen für tests/unit/scripts/typecheck-parts.test.ts (tsc liest .mjs ohne allowJs nicht).
export declare const PARTS: { id: string; name: string; folders: string[] }[]
export declare const LIMIT_GB: number
export declare const HEAP_MB: number
export declare function partOf(path: string): string
export declare function partFiles(
  id: string,
  files: readonly string[],
  root: string
): { roots: string[]; checks: (file: string) => boolean }
export declare function limitNotice(id: string, bytes: number, actions: boolean): string
