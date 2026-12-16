// Typen für tests/unit/scripts/release-notes.test.ts (tsc liest .mjs ohne allowJs nicht).
export declare function releaseNotes(input: {
  version: string | undefined
  commit: string | undefined
  repo: string | undefined
}): { text: string } | { problem: string }
