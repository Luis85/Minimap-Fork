// Typen für tests/unit/scripts/typecheck-parts.test.ts (tsc liest .mjs ohne allowJs nicht).
export type Part = { id: string; name: string; folders: string[] }
export type PartedProject = { vue: boolean; limitGb: number; parts: Part[] }
export declare const PROJECTS: Record<'tsconfig.node.json' | 'tsconfig.web.json', PartedProject>
export declare function projectOf(id: string): (PartedProject & { config: string }) | undefined
export declare function heapMb(project: { limitGb: number }): number
export declare function partOf(parts: readonly Part[], path: string): string
export declare function partFiles(
  parts: readonly Part[],
  id: string,
  files: readonly string[],
  root: string
): { roots: string[]; checks: (file: string) => boolean }
export declare function limitNotice(id: string, bytes: number, limitGb: number, actions: boolean): string
