/** Markdown einer Nachricht, in einem Zug und ohne nachgeladene Pakete: Chat, Agent-Inbox und Handyseite. */
import type { Env, Token } from 'markdown-it'
import { messagesFor, type Language } from '../../../shared/i18n'
import { markdown, type RenderEnv } from './markdown-base'

/** Linkdefinitionen (`[name]: ziel`) einer Nachricht, wie markdown-it sie in `env.references` sammelt. */
export type LinkReferences = Readonly<NonNullable<Env['references']>>

/**
 * Die Agent-Inbox bleibt ohne Callouts, Diagramme und nachladende Syntaxhervorhebung. `references` sind
 * Linkdefinitionen aus anderen Teilen derselben Nachricht (native-agent-sessions/55); eigene gehen vor.
 */
export function renderMessageMarkdown(source: string, language: Language, references?: LinkReferences): string {
  const env: RenderEnv & Env = { texts: messagesFor(language).files.markdown }
  // Eine Kopie: markdown-it trägt die Definitionen des Blocks in `env.references` nach.
  if (references) env.references = { ...references }
  return markdown.render(source, env)
}

/** Die Linkdefinitionen einer Nachricht, ohne sie darzustellen. */
export function messageReferences(source: string): LinkReferences {
  const env: Env = {}
  markdown.parse(source, env)
  return env.references ?? {}
}

// Titel und Zitate bleiben Klartext. Markdown-it erkennt auch in `__init__.py`
// eine Hervorhebung. Die Unterstriche gehören hier zum Namen.
function inlineText(token: Token, imageLabel?: string): string {
  return (
    (token.children ?? [])
      .map((child) => {
        if (child.type === 'softbreak' || child.type === 'hardbreak') return ' '
        if (child.type === 'text' && imageLabel)
          // Ein Versuch je `<img`, ohne Rückverfolgung: Der Text kann von einem Agenten kommen und lang sein.
          return child.content.replace(/<img\s[^>]*(?:>|$)/gi, (tag) =>
            tag.endsWith('>') || /\ssrc=["']/i.test(tag) ? imageLabel : tag
          )
        if (child.type === 'image') return child.content.trim() || imageLabel
        if (child.markup === '__') return child.markup
        return child.content
      })
      .join('') || token.content
  )
}

const graphemes = new Intl.Segmenter()
function prefix(source: string, limit: number) {
  if (source.length <= limit) return source
  // Auch zusammengesetzte Emoji bleiben ganz. Den Rest langer Nachrichten nie segmentieren.
  const next = graphemes.segment(source.slice(0, limit + 32)).containing(limit)
  return source.slice(0, next?.index ?? limit)
}

/** Ein kurzer Auszug für Zitate und die Zusammenfassung einer Übergabe, ohne HTML oder Linkziele. */
export function messageExcerpt(source: string, imageLabel: string): string {
  const start = prefix(source, 256)
  const text = markdown
    .parse(start, {})
    .map((token) => (token.type === 'inline' ? inlineText(token, imageLabel) : token.content))
    .join(' ')
  return prefix((text.trim() || start).replace(/\s+/g, ' ').trim(), 90)
}

// Beim Wechsel der Auswahl bleiben die Zeilen gleich. Den Auszug nur für geänderte Inhalte neu lesen.
export function listExcerpts() {
  const cache = new WeakMap<object, { body: string; label: string; text: string }>()
  return (key: object, body: string, label: string) => {
    const last = cache.get(key)
    if (last?.body === body && last.label === label) return last.text
    const text = messageExcerpt(body, label)
    cache.set(key, { body, label, text })
    return text
  }
}

/** Nur Überschriften auf erster Dokumentebene zählen, nie Zitate oder Codeblöcke. */
export function handoffSections(source: string, imageLabel?: string) {
  const lines = source.split(/\r?\n/)
  const tokens = markdown.parse(source, {})
  const sections: { title: string; body: string }[] = []
  let title = ''
  let start = 0
  function finish(end: number) {
    const body = lines.slice(start, end).join('\n')
    if (title || body.trim()) sections.push({ title, body })
  }
  for (const [index, token] of tokens.entries()) {
    if (token.type !== 'heading_open' || token.tag !== 'h2' || token.level !== 0 || !token.map) continue
    finish(token.map[0])
    const heading = tokens[index + 1]
    title = heading ? inlineText(heading, imageLabel) : ''
    start = token.map[1]
  }
  finish(lines.length)
  return sections
}

/** Ein Block oberster Ebene einer Nachricht: Art ohne `_open`, Zeilen `[start, end)` und Zeichen (Zaun, Überschrift). */
export interface MessageBlock {
  type: string
  start: number
  end: number
  markup: string
}

/** Die Blöcke oberster Ebene, so wie `renderMessageMarkdown` sie sieht (native-agent-sessions/55). */
export function messageBlocks(source: string): MessageBlock[] {
  return markdown.parse(source, {}).flatMap((token) => {
    if (token.level !== 0 || token.nesting === -1 || !token.map) return []
    return [{ type: token.type.replace(/_open$/, ''), start: token.map[0], end: token.map[1], markup: token.markup }]
  })
}
