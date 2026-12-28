// Typen für tests/unit/scripts/memory-limit.test.ts (tsc liest .mjs ohne allowJs nicht).
export interface Limit {
  unit: string
  mb: number
}
type Env = Record<string, string | undefined>
export declare function limitMb(totalBytes: number, freeBytes: number): number
export declare function limited(file: string, args: readonly string[], limit: Limit): { file: string; args: string[] }
export declare function memoryLimit(env?: Env): Limit | undefined
export declare function goFirst(): void
export declare function stuckAt(mb: number): (anonBytes: number) => boolean
export declare function watch(limit: Limit): () => boolean
export declare function hitLimit(unit: string): boolean
