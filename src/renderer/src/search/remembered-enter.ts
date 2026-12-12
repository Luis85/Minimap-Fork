/**
 * Enter, bevor die Treffer zur Eingabe da sind (suche/04, wie in der Dateisuche):
 * Die Suche merkt es sich und öffnet den markierten Treffer, sobald es einen gibt.
 * Fanden alle Quellen nichts, verfällt es; eine neue Eingabe verwirft es ohnehin.
 */
export function rememberedEnter(
  remembered: boolean,
  hitCount: number,
  pending: number
): 'none' | 'open' | 'drop' | 'wait' {
  if (!remembered) return 'none'
  if (hitCount) return 'open'
  return pending ? 'wait' : 'drop'
}
