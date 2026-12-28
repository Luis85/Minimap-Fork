/** Schwärzt nur die Kopie für die Ablage. Das sichtbare Gespräch und die Freigabe bleiben unverändert. */
import type { NativeBlock } from '../../shared/sessions/native-blocks'
import type { MailVoice } from '../../shared/sessions/native-mail'
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { NativeReply } from '../ports/native-agent-provider'
import type { AbsolutePath } from '../../shared/brands'
import type { NativeHistory } from '../ports/native-history'
import { retainTimings, type NativeEntry } from './native-store'
import { readablePatterns, redact, visibleTarget } from './harness-redaction'
import type { RulesFor } from './harness-native'
import { rulesFor } from './harness-scope'
import { afterTurn } from './harness-interceptors'

type Mask = (text: string) => string

/** Nach mehreren Änderungen kann die Session mehr Muster kennen als eine einzelne Einstellung.
 * Treffer aller Gruppen am Original bestimmen, damit auch überlappende Treffer erhalten bleiben. */
export function journalMask(patterns: string[]): Mask {
  if (patterns.length <= 64) return (text) => afterTurn(text, patterns).journal
  const groups: string[][] = []
  for (let i = 0; i < patterns.length; i += 64) groups.push(patterns.slice(i, i + 64))
  const used = new Set(patterns.join('').split(''))
  let code = 0x2588
  while (code < 0xd800 && used.has(String.fromCharCode(code))) code++
  if (code === 0xd800) throw Error('Kein freies Schwärzungszeichen')
  return (text) => {
    const result = text.split('')
    for (const group of groups) {
      const masked = redact(text, group)
      for (let i = 0; i < text.length; i++) if (masked[i] !== text[i]) result[i] = String.fromCharCode(code)
    }
    return result.join('')
  }
}

function maskChunks(chunks: { text: string }[], mask: Mask) {
  if (!chunks.length) return
  const text = mask(chunks.map((chunk) => chunk.text).join(''))
  let offset = 0
  for (const chunk of chunks) {
    const end = offset + chunk.text.length
    chunk.text = text.slice(offset, end)
    offset = end
  }
}

function maskData(block: Extract<NativeBlock, { type: 'data' }>, mask: Mask) {
  block.title = mask(block.title)
  for (const column of block.columns) {
    column.label = mask(column.label)
    if (column.unit) column.unit = mask(column.unit)
  }
  for (const row of block.rows) {
    row.cells = row.cells.map((cell) => (typeof cell === 'string' ? mask(cell) : cell))
    if (row.evidence?.excerpt) row.evidence.excerpt = mask(row.evidence.excerpt)
    if (row.evidence?.location) row.evidence.location = mask(row.evidence.location)
  }
  for (const source of block.sources) source.label = mask(source.label)
}

function maskMedia(block: Extract<NativeBlock, { type: 'media' }>, mask: Mask) {
  block.title = mask(block.title)
  block.source.label = mask(block.source.label)
  // Keinen Verweis durch Schwärzung auf ein anderes Ziel umlenken.
  for (const key of ['address', 'path'] as const) {
    const target = block.source[key]
    if (target && mask(target) !== target) delete block.source[key]
  }
  if (block.preview && mask(block.preview) !== block.preview) delete block.preview
  for (const cue of block.cues ?? []) {
    cue.text = mask(cue.text)
    if (cue.speaker) cue.speaker = mask(cue.speaker)
  }
}

function maskBlock(block: NativeBlock, mask: Mask) {
  block.alt = mask(block.alt)
  if (block.type === 'markdown') block.text = mask(block.text)
  if (block.type === 'math') block.tex = mask(block.tex)
  if (block.type === 'diagram') block.source = mask(block.source)
  if (block.type === 'data') maskData(block, mask)
  if (block.type === 'media') maskMedia(block, mask)
  if (block.type === 'code') {
    block.code = mask(block.code)
    if (block.language) block.language = mask(block.language)
    if (block.path && mask(block.path) !== block.path) delete block.path
  }
}

function maskRequest(request: Extract<NativeEvent, { kind: 'requested' }>['request'], mask: Mask) {
  request.subject = mask(request.subject)
  if (request.choices) request.choices = request.choices.map(mask)
  if (request.change) request.change.preview = mask(request.change.preview)
}

function maskEvent(event: NativeEvent, mask: Mask) {
  if (event.kind === 'steered') event.text = mask(event.text)
  if (event.kind === 'requested') maskRequest(event.request, mask)
  if (event.kind === 'block') maskBlock(event.block, mask)
  if (event.kind !== 'tool') return
  const { tool } = event
  if (tool.target) tool.target = mask(tool.target)
  if (tool.previous) tool.previous = mask(tool.previous)
  if (tool.previewPath && mask(tool.previewPath) !== tool.previewPath) delete tool.previewPath
  if (tool.output) tool.output.text = mask(tool.output.text)
  if (tool.diff) {
    tool.diff.text = mask(tool.diff.text)
    if (tool.diff.base) tool.diff.base = mask(tool.diff.base)
  }
}

function maskVoice(voice: MailVoice, mask: Mask) {
  voice.name = mask(voice.name)
  if (voice.answer) voice.answer = mask(voice.answer)
  if (voice.target.kind !== 'new') return
  voice.target.name = mask(voice.target.name)
  if (voice.target.instructions) voice.target.instructions = mask(voice.target.instructions)
  if (voice.target.role) voice.target.role = mask(voice.target.role)
}

function maskMail(entry: NativeEntry, mask: Mask) {
  for (const job of entry.mail ?? []) {
    job.name = mask(job.name)
    job.text = mask(job.text)
    for (const voice of job.voices) maskVoice(voice, mask)
    for (const summary of job.summaries) if (summary.answer) summary.answer = mask(summary.answer)
  }
}

function maskTurn(turn: NativeEntry['conversation']['history'][number], mask: Mask) {
  turn.prompt = mask(turn.prompt)
  if (turn.promptPrefix) turn.promptPrefix = mask(turn.promptPrefix)
  if (turn.references) {
    turn.references = turn.references.filter((ref) => visibleTarget(ref, mask))
    for (const ref of turn.references) if ('text' in ref) ref.text = mask(ref.text)
  }
  maskChunks(
    turn.events.filter((e) => e.kind === 'text-delta'),
    mask
  )
  maskChunks(
    turn.events.filter((e) => e.kind === 'reasoning'),
    mask
  )
  for (const event of turn.events) maskEvent(event, mask)
}

function tracking(mask: Mask, hidden: WeakSet<object>, turn: object): Mask {
  return (text) => {
    const result = mask(text)
    if (text !== result) hidden.add(turn)
    return result
  }
}

function journalCopy(entry: NativeEntry, patterns: string[], hidden: WeakSet<object>) {
  if (!patterns.length) return entry
  const mask = journalMask(patterns)
  const copy = structuredClone(entry)
  maskMail(copy, mask)
  if (copy.title) copy.title = mask(copy.title)
  const { snapshot, history } = copy.conversation
  const last = entry.conversation.history.at(-1)
  if (snapshot.phase === 'active') {
    for (const request of snapshot.pending) maskRequest(request, last ? tracking(mask, hidden, last) : mask)
  }
  for (const diff of copy.verifiedDiffs ?? []) {
    for (const file of diff.files) {
      file.patch = mask(file.patch)
      file.path = mask(file.path)
    }
  }
  history.forEach((turn, index) => maskTurn(turn, tracking(mask, hidden, entry.conversation.history[index]!)))
  return copy
}

function empty(entry: NativeEntry) {
  const { history, snapshot } = entry.conversation
  return (
    !history.length &&
    snapshot.phase === 'free' &&
    !entry.title &&
    !entry.verifiedDiffs?.length &&
    !entry.draft &&
    !entry.mail?.length &&
    !entry.transfers
  )
}

/** Das Register schreibt bei jeder Sicherung auch alle anderen Gespräche neu. Einmal angewandte Muster
 * bleiben an den ungeschwärzten Eintrag im Arbeitsspeicher gebunden, auch nach einer Einstellungsänderung. */
export function createJournalWriter(store: NativeHistory, rules?: RulesFor, hidden = new WeakSet<object>()) {
  const seen = new WeakMap<NativeEntry, string[]>()
  function remember(entry: NativeEntry) {
    const patterns = rulesFor(rules, entry.environment, entry.cwd).patterns
    if (!readablePatterns(patterns)) return empty(entry)
    const previous = seen.get(entry) ?? []
    if (patterns.some((pattern) => !previous.includes(pattern)))
      seen.set(entry, [...new Set([...previous, ...patterns])])
    return true
  }
  function save(entries: NativeEntry[], keep: boolean): ReturnType<NativeHistory['replace']> {
    try {
      if (entries.map(remember).includes(false)) return { reason: 'storage' }
      return store.replace(
        entries.map((entry) => journalCopy(retainTimings(entry, keep), seen.get(entry) ?? [], hidden))
      )
    } catch {
      return { reason: 'storage' }
    }
  }

  function read(entries: NativeEntry[]): LogView {
    try {
      if (!entries.every(remember)) return { reason: 'storage' }
      const previous = entries.map((entry) => seen.get(entry))
      const value = entries.map((entry, index) => journalCopy(entry, previous[index] ?? [], hidden))
      const masks = new Map<string, Mask>()
      entries.forEach((entry, index) => {
        const words = previous[index]
        if (words) masks.set(entry.conversation.snapshot.sessionId, journalMask(words))
      })
      return {
        value,
        mask: (id) => masks.get(id),
        current: () => entries.every((entry, index) => remember(entry) && previous[index] === seen.get(entry))
      }
    } catch {
      return { reason: 'storage' }
    }
  }
  return Object.assign(save, { read })
}

type LogView = NativeReply<NativeEntry[]> & { mask?: (session: string) => Mask | undefined; current?: () => boolean }

/** Nur lesende Protokollwege sehen Kopien. Aufbewahrung und Löschen brauchen die Originale. */
export function withLogView(
  relations: (root: AbsolutePath) => NativeReply<NativeEntry[]>,
  writer: ReturnType<typeof createJournalWriter>
) {
  return (root: AbsolutePath, view?: 'log'): LogView => {
    const rows = relations(root)
    return view === 'log' && 'value' in rows ? writer.read(rows.value) : rows
  }
}
