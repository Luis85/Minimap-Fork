/**
 * Das Designsystem einer Ideation (design-systems/11, D12, D16, D19, D20):
 * seine `DESIGN.md` aus dem Ordner des Fensters (S8), eigen oder verknüpft,
 * gedeckelt auf 24 KB, dazu der Token-Block aus seinen gültigen Tokens. Die
 * Ausgabeprüfung lässt genau diesen einen Block `<style data-design-system>`
 * zu; danach setzt Minimap seinen Inhalt deterministisch auf die Tokens, damit
 * jede Fassung die richtigen trägt. Ohne Designsystem („Keins“) kein Block.
 */
import { childEntry, type AbsolutePath } from '../../shared/brands'
import type { IdeaFailure } from '../../shared/contract/ideation'
import { IDEA_DESIGN_LIMIT_BYTES } from '../../shared/studio/design-system'
import { tokensCss } from '../../shared/studio/design-tokens'
import { placeTokenBlock, tokenBlock } from '../../shared/studio/token-block'
import type { EnvironmentFiles } from '../ports/environment-files'
import { DESIGN_SYSTEMS_FOLDER, MAX_DESIGN_BYTES, designSource } from './design-systems-read'
import { readDesignText } from './design-system-text'

/** Was die Ideation vom gewählten Designsystem braucht. */
export interface IdeaDesignSystem {
  id: string
  /** Der Text der `DESIGN.md`, höchstens 24 KB. */
  design: string
  /** Der Text seiner `tokens.css` aus den gültigen Tokens (D10). */
  css: string
  /**
   * Der Hash der Leitlinien in `design`, wie ihn die Liste rechnet (D17): Die
   * Fassung entsteht nach genau ihnen und steht darum auf aktuell (D38).
   */
  guidanceHash: string
}

const invalid = { reason: 'design-system-invalid' } as const

/**
 * Liest das Designsystem `id`: `missing`, wenn es seinen Ordner nicht gibt;
 * `design-system-too-large` über 24 KB; `design-system-invalid`, wenn seine
 * `DESIGN.md` fehlt, sich nicht liest oder ihre Tokens nicht gelten (D20:
 * ohne gültige Tokens kein gültiger Block).
 */
export async function ideaDesignSystem(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  id: string
): Promise<IdeaDesignSystem | IdeaFailure> {
  const folder = childEntry(DESIGN_SYSTEMS_FOLDER, id)
  if (!folder || (await files.kind(environment, folder)) !== 'folder') return { reason: 'missing' }
  const source = await designSource(files, environment, folder)
  if ('invalid' in source) return invalid
  const read = await files.readText(environment, source.entry, { maxBytes: MAX_DESIGN_BYTES })
  if ('reason' in read) return read.reason === 'too-large' ? { reason: 'design-system-too-large' } : invalid
  if (Buffer.byteLength(read.text, 'utf8') > IDEA_DESIGN_LIMIT_BYTES) return { reason: 'design-system-too-large' }
  const design = readDesignText(read.text)
  if ('reason' in design) return invalid
  return {
    id,
    design: read.text,
    css: tokensCss(design.tokens),
    guidanceHash: files.hash.sha256OfText(design.guidance)
  }
}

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
