// Typen für tests/unit/scripts/ci-package.test.ts (tsc liest .mjs ohne allowJs nicht).
export type Problem = { problem: string }
export declare function ciVersion(
  packageVersion: string,
  runNumber: string | number | undefined
): { version: string } | Problem
export declare function parseCiArgs(
  argv: string[],
  packageVersion: string
): { version: string; sha: string; out: string } | Problem
export declare function builderArgs(platform: string, version: string): string[] | undefined
export declare function packageFileName(platform: 'win32' | 'darwin' | 'linux', version: string, sha: string): string
export declare function builtPackage(
  names: string[],
  platform: 'win32' | 'darwin' | 'linux',
  version: string
): { name: string } | Problem
