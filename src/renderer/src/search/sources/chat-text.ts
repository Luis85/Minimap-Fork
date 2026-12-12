/**
 * Die Chats im Reiter „Text“ (suche/08, Q17, Q22): Nachrichten der Agent Inbox,
 * gefunden nach Inhalt, Absender und Referenz. `.minimap/chats/` ist für ripgrep
 * unsichtbar (gitignored); die Texte liegen aber schon im Speicher der Inbox.
 * Gleiche Regeln wie die Textsuche: ab zwei Zeichen, nach einer kurzen Pause,
 * feste Zeichenkette ohne Rücksicht auf Groß und klein, gekappt je Chat und
 * gesamt. Die Quelle sucht in Scheiben und gibt dazwischen die Oberfläche frei.
 */
import type { AgentProfile } from '../../../../shared/agent-inbox/model'
import type { Messages } from '../../../../shared/i18n'
import { TEXT_SEARCH_LIMITS, type TextRange } from '../../../../shared/text-search'
import { INBOX_OWNER, nameOf, type InboxReference, type InboxThread } from '../../agent-inbox/threads'
import type { HitGroup, SearchHit, SearchProgress, SearchSource } from '../app-search'
import type { TextPart } from '../match'
import { pause, snippetParts, TEXT_DELAY_MS } from './text'

/** So viele Chats durchsucht die Quelle, bevor sie die Oberfläche wieder freigibt. */
export const CHAT_SLICE = 25

type ChatMessage = Pick<InboxThread['messages'][number], 'id' | 'from' | 'body' | 'references'>

export interface ChatTextThread extends Pick<
  InboxThread,
  'id' | 'title' | 'participants' | 'lifecycle' | 'references'
> {
  messages: readonly ChatMessage[]
}

export interface ChatTextData {
  messages: Messages
  /** In der Folge der Inbox, der jüngste zuerst. */
  threads: readonly ChatTextThread[]
  profiles: readonly AgentProfile[]
  /** Was zu einer Referenz gesucht und gezeigt wird (Kürzel, Titel, Pfad). */
  referenceText(reference: InboxReference): string
}

interface ChatTextInput {
  /** Erst beim Suchen gelesen: Eine neue Nachricht beginnt die offene Suche nicht neu. */
  read(): ChatTextData
  /** Wie ein Klick: der Chat in der Inbox, an der Nachricht. */
  open(threadId: string, messageId: string): void
}

interface Line {
  text: string
  ranges: TextRange[]
}

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Die Stellen der Eingabe im Text; ohne Kleinschreibung, damit die Stellen zum Text passen. */
function rangesIn(text: string, pattern: RegExp): TextRange[] {
  return [...text.matchAll(pattern)].map(({ index, 0: found }) => ({ start: index, end: index + found.length }))
}

/** Lange Zeilen enden ein Stück hinter der ersten Fundstelle; vorn kürzt `snippetParts`. */
function clipped(text: string, ranges: readonly TextRange[]): Line {
  const end = Math.min(text.length, (ranges[0]?.start ?? 0) + TEXT_SEARCH_LIMITS.lineLength)
  return { text: text.slice(0, end), ranges: ranges.filter((range) => range.end <= end) }
}

/** Die erste Zeile mit einer Fundstelle. */
function lineWith(lines: readonly string[], pattern: RegExp): Line | undefined {
  for (const text of lines) {
    const ranges = rangesIn(text, pattern)
    if (ranges.length) return clipped(text, ranges)
  }
  return undefined
}

/** Der Absender mit seinen Stellen, dahinter der Ausschnitt (Q22). */
function messageParts(sender: string, pattern: RegExp, line: Line): TextPart[] {
  const parts: TextPart[] = []
  let at = 0
  for (const { start, end } of rangesIn(sender, pattern)) {
    if (start > at) parts.push({ text: sender.slice(at, start), match: false })
    parts.push({ text: sender.slice(start, end), match: true })
    at = end
  }
  if (at < sender.length) parts.push({ text: sender.slice(at), match: false })
  return [...parts, { text: ': ', match: false }, ...snippetParts(line)]
}

function chatHead(thread: ChatTextThread, data: ChatTextData): HitGroup {
  const agents = thread.participants
    .filter((one) => one !== INBOX_OWNER)
    .map((one) => nameOf(one, data.profiles, data.messages.inbox.owner))
  const archived = thread.lifecycle === 'archived' ? [data.messages.inbox.states.archived] : []
  const context = [agents.join(', '), ...archived].filter(Boolean).join(' · ')
  return {
    key: `chat:${thread.id}`,
    parts: [{ text: thread.title, match: false }],
    icon: 'chat',
    ...(context && { context })
  }
}

/**
 * Die Zeile einer Nachricht zur Eingabe: zuerst eine Zeile ihres Texts, dann
 * eine Referenz; passt nur der Absender, die erste Zeile mit Text.
 */
function messageLine(sender: string, body: string, references: readonly string[], pattern: RegExp): Line | undefined {
  const lines = body.split(/\r?\n/)
  const found = lineWith(lines, pattern) ?? lineWith(references, pattern)
  if (found || !rangesIn(sender, pattern).length) return found
  return clipped(lines.find((text) => text.trim()) ?? '', [])
}

/** Die Fundstellen eines Chats, höchstens so viele wie in einer Datei. */
function threadHits(thread: ChatTextThread, data: ChatTextData, pattern: RegExp, room: number): SearchHit[] {
  const hits: SearchHit[] = []
  const head = chatHead(thread, data)
  const limit = Math.min(room, TEXT_SEARCH_LIMITS.perFile)
  for (const [index, message] of thread.messages.entries()) {
    if (hits.length >= limit) break
    const sender = nameOf(message.from, data.profiles, data.messages.inbox.owner)
    // Die Referenzen des Chats zählen zu seiner ersten Nachricht.
    const references = [...(index === 0 ? thread.references : []), ...message.references].map(data.referenceText)
    const line = messageLine(sender, message.body, references, pattern)
    if (!line) continue
    hits.push({
      id: JSON.stringify([thread.id, message.id]),
      source: 'chat-text',
      parts: messageParts(sender, pattern, line),
      icon: 'chat',
      line: index + 1,
      group: head,
      ...(thread.lifecycle === 'archived' && { faded: true })
    })
  }
  return hits
}

const placeOf = (hit: SearchHit): { threadId: string; messageId: string } | undefined => {
  try {
    const [threadId, messageId] = JSON.parse(hit.id) as unknown[]
    return typeof threadId === 'string' && typeof messageId === 'string' ? { threadId, messageId } : undefined
  } catch {
    return undefined
  }
}

export function chatTextSource(input: ChatTextInput): SearchSource {
  async function search(query: string, signal: AbortSignal, progress?: SearchProgress): Promise<SearchHit[]> {
    if (query.length < TEXT_SEARCH_LIMITS.queryMinimum) return []
    if (!(await pause(TEXT_DELAY_MS, signal))) return []
    const data = input.read()
    const pattern = new RegExp(escaped(query.slice(0, TEXT_SEARCH_LIMITS.queryLength)), 'giu')
    // Offene Chats vorn, archivierte dahinter, je in der Folge der Inbox.
    const threads = [...data.threads].sort(
      (a, b) => Number(a.lifecycle === 'archived') - Number(b.lifecycle === 'archived')
    )
    const hits: SearchHit[] = []
    for (let from = 0; from < threads.length && hits.length < TEXT_SEARCH_LIMITS.total; from += CHAT_SLICE) {
      // Ab der zweiten Scheibe: erst die Oberfläche, dann weiter, wenn die Eingabe noch gilt.
      if (from > 0 && !(await pause(0, signal))) return []
      for (const thread of threads.slice(from, from + CHAT_SLICE)) {
        hits.push(...threadHits(thread, data, pattern, TEXT_SEARCH_LIMITS.total - hits.length))
      }
      if (hits.length) progress?.partial([...hits])
    }
    return hits
  }

  return {
    id: 'chat-text',
    search,
    open(hit) {
      const place = placeOf(hit)
      if (place) input.open(place.threadId, place.messageId)
    }
  }
}
