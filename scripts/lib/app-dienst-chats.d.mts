// Typen für tests/unit/scripts/app-dienst-chats.test.ts (tsc liest .mjs ohne allowJs nicht).
export declare const KEPT: number
export declare function chatCopies(place: { data: string; folder: string; now: () => number }): {
  save(target: string): string
  restore(target: string, saved: string): void
}
