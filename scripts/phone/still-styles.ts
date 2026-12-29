/**
 * Nimmt beim Bauen der Handyseite jeden Hover- und Druckzustand aus den Stilen (remote-control/259), auch aus denen von
 * Nuxt UI und der App: Am Handy bleibt ein getippter Knopf sonst eingefärbt stehen. Was hervorgehoben sein darf, steht
 * in `DESIGN.md` (The Still Phone Rule).
 */

/** Was dieser Schritt von einer Regel aus PostCSS braucht. */
interface StyleRule {
  selectors: string[]
  remove(): unknown
}

/** Ob der Selektor nur gilt, solange ein Zeiger darüber steht oder drückt. */
export function isPointerState(selector: string): boolean {
  const plain = selector.replace(/\\./g, '').replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '')
  return /:(?:hover|active)(?![\w-])/.test(plain)
}

/** Der Schritt für PostCSS. Aus einer Liste von Selektoren fallen nur die betroffenen. */
export const stillStyles = {
  postcssPlugin: 'minimap-still-styles',
  Rule(rule: StyleRule): void {
    const kept = rule.selectors.filter((selector) => !isPointerState(selector))
    if (kept.length === rule.selectors.length) return
    if (kept.length) rule.selectors = kept
    else rule.remove()
  }
}
