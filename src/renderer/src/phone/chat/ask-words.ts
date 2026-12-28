/**
 * Was eine Freigabe sagt (remote-control/235): ein Satz von Minimap, darunter das Genaue. Was vom Agenten kommt, steht nur
 * im Genauen oder als kurzer Name in Anführungszeichen; den Satz kann es nicht nachahmen.
 */
import type { RemoteText } from '../../../../shared/i18n/remote'
import type { RemoteRequest } from '../../../../shared/remote'

type Words = RemoteText['approval']
type Asked = Pick<RemoteRequest, 'kind' | 'subject' | 'change'>

interface AskWords {
  sentence: string
  /** `code` steht Zeichen für Zeichen da, `quote` ist ein Text des Agenten, `note` einer von Minimap. */
  exact?: { look: 'code' | 'quote' | 'note'; text: string } | undefined
}

const NAME_CHARS = 60
/** Ein fremder Name im Satz: ohne Anführungszeichen, Umbruch und unsichtbare Zeichen, und kurz. */
function plainName(text: string): string {
  const name = text
    .replace(/[„“”‚‘’"'«»]/g, '')
    .replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')
    .trim()
  return name.length > NAME_CHARS ? `${name.slice(0, NAME_CHARS)}…` : name
}

function toolSentence(tool: string, words: Words): string {
  const [, server, ...name] = tool.startsWith('mcp__') ? tool.split('__') : []
  const readable = (text: string): string => plainName(text.replaceAll('_', ' '))
  if (!server || !name.length) return words.tool(readable(tool))
  return words.toolFrom(readable(name.join(' ')), readable(server))
}

/** Die erste Zeile und was danach kommt, ohne die Leerzeilen dazwischen. */
function split(text: string): [first: string, rest: string] {
  const at = text.indexOf('\n')
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 1).replace(/^\n+/, '')]
}

/** Warum der Inhalt fehlt (agenten-zugriff/73). Namen nur, wenn die Anfrage noch andere Dateien nennt. */
export function heldWords({ held, subject }: RemoteRequest, words: RemoteText['held']): string | undefined {
  if (!held) return undefined
  return words[held.reason](held.files.length, subject.includes('\n') ? held.files.join(', ') : '')
}

export function askWords({ kind, subject, change }: Asked, words: Words): AskWords {
  if (kind === 'command') return { sentence: words.command, exact: { look: 'code', text: subject } }
  if (kind === 'branch') return { sentence: words.branch, exact: { look: 'quote', text: subject } }
  if (kind === 'file') {
    // Ohne Vorschlag stehen Pfade und Diff im Betreff.
    if (!change) return { sentence: words.files, exact: { look: 'code', text: subject } }
    const name = plainName(subject.replace(/^.*[\\/]/s, ''))
    return { sentence: change.operation === 'write' ? words.write(name) : words.edit(name) }
  }
  const [first, rest] = split(subject)
  if (kind === 'tool')
    return { sentence: toolSentence(first, words), exact: rest ? { look: 'code', text: rest } : undefined }
  // Was Minimap selbst fragt, ist schon ein Satz.
  return { sentence: first, exact: rest ? { look: 'note', text: rest } : undefined }
}
