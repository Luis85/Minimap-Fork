/**
 * Die Gründe, aus denen das Studio-Werkzeug abweist (design-studio/24, Spike 06 §3.8),
 * ohne die Gründe der Prüftab-Freigabe (Ticket 20). Eine geschlossene Menge; die
 * Oberfläche zeigt jeden als Wort.
 */
export const STUDIO_REFUSALS = [
  'unknown-token',
  'no-token',
  'replay',
  'already-bound',
  'not-bound',
  'expired',
  'revoked',
  'superseded',
  'wrong-environment',
  'foreign-session',
  'outside-environment',
  'invalid',
  'unknown-tool',
  'gateway-unreachable',
  'gateway-gone'
] as const
export type StudioRefusal = (typeof STUDIO_REFUSALS)[number]
