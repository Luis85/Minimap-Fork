// Typen für tests/unit/scripts/win-install.test.ts (tsc liest .mjs ohne allowJs nicht).
export type UninstallEntry = { key: string; values: Record<string, string> }
export declare function uninstallEntries(output: string): UninstallEntry[]
export declare function minimapUninstall(entries: UninstallEntry[]): UninstallEntry | undefined
export declare function quietUninstall(
  entry: UninstallEntry | undefined
): { program: string; args: string[]; dir: string } | { problem: string }
export declare function installProblems(found: { startMenu: boolean; desktop: boolean }): string[]
export declare function uninstallProblems(found: {
  dirLeft: boolean
  entryLeft: boolean
  userDataKept: boolean
}): string[]
