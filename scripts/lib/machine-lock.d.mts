// Typen für tests/unit/scripts/machine-lock.test.ts (tsc liest .mjs ohne allowJs nicht).
export declare function lockFile(env: Record<string, string | undefined>): string
export declare function lockOwners(text: string, inode: number): number[]
export declare function takeLock(
  file: string,
  label: string,
  tell: (owners: string) => void,
  pollMs?: number
): Promise<() => void>
