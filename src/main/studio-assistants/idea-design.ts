/**
 * Was die Ideation mit dem gewählten Designsystem tut (design-systems/11, D19):
 * Die Ausgabeprüfung lässt genau einen Block `<style data-design-system>` zu;
 * danach setzt Minimap seinen Inhalt deterministisch auf die Tokens, damit
 * jede Fassung die richtigen trägt. Ohne Designsystem („Keins“) kein Block.
 * Gelesen wird das Designsystem im Studio (`ideaDesignSystem`).
 */
import type { IdeaDesignSystem } from '../../shared/studio/idea-design'
import { placeTokenBlock, tokenBlock } from '../../shared/studio/token-block'

/** Die Zeilen des Prompts zum Designsystem, vor der letzten JSON-Zeile; ohne Designsystem die Absage an jeden Block. */
export function designSystemLines(system: IdeaDesignSystem | undefined): string[] {
  if (!system) return ['Do not include a style element with a data-design-system attribute.']
  return [
    'Follow the design system in the JSON line below: its DESIGN.md is binding for colours, type, spacing, radii, components and guidance. Use only its --ds-* CSS custom properties for these values, no other colour or size literals for them.',
    'Include its tokenBlock exactly once in the head, unchanged; Minimap replaces its content. Add no other style element with a data-design-system attribute. The 40000-byte limit does not count this block.',
    JSON.stringify({ designSystem: system.design, tokenBlock: tokenBlock(system.id, system.css) })
  ]
}

/** So groß darf die Antwort werden: der Entwurf und der Block des Designsystems. */
export function ideaBudget(base: number, system: IdeaDesignSystem | undefined): number {
  return system ? base + Buffer.byteLength(tokenBlock(system.id, system.css), 'utf8') : base
}

const STYLE_TAG = /<style\b[^>]*>/giu
const MARK = /\sdata-design-system(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/iu

/** Trägt die Antwort genau den einen Block des Designsystems (ohne Designsystem: keinen)? (D19) */
export function carriesDesignBlock(html: string, system: IdeaDesignSystem | undefined): boolean {
  const marks = [...html.matchAll(STYLE_TAG)].flatMap(([tag]) => {
    const found = MARK.exec(tag)
    return found ? [found[1] ?? found[2] ?? found[3] ?? ''] : []
  })
  return system ? marks.length === 1 && marks[0] === system.id : marks.length === 0
}

/** Setzt den Inhalt des Blocks auf die Tokens; ohne Designsystem bleibt die Seite. */
export function placeIdeaTokens(html: string, system: IdeaDesignSystem | undefined): string | undefined {
  if (!system) return html
  const placed = placeTokenBlock(html, system.id, system.css)
  return 'reason' in placed ? undefined : placed.text
}
