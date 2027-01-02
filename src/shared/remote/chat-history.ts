/** Der Verlauf eines nativen Chats fürs Handy, in der Form eines Transkripts (remote-control/09, 28). */
import type { NativeEvent } from '../sessions/native-session'
import type { Messages } from '../i18n'
import { messages } from '../i18n/current'
import { handoverTask } from '../prompts/handover'
import { ideaTask } from '../prompts/idea'
import type { PromptTextOf } from '../prompts/text-of'
import type { HistoryEntry } from '../session'
import { imageNameOf } from '../sessions/native-context'
import type { MinimapItem } from '../sessions/minimap-item'
import type { MinimapView } from '../sessions/minimap-view'
import { toolTarget } from '../sessions/tool-target'
import type { WokenBy } from '../sessions/woken-by'
import { withoutFullPaths } from './history-page'

/** Ein Anhang, ein Eintrag aus Minimap oder die Ansicht am Handy; andere Arten schickt das Handy nicht. */
type Reference = MinimapItem | MinimapView | { readonly kind: string; readonly name?: string }
const isItem = (ref: Reference): ref is MinimapItem => ref.kind === 'minimap-item'
const isView = (ref: Reference): ref is MinimapView => ref.kind === 'minimap-view'
/** Wie der Verlauf sie zeigt; von der Ansicht nur die Stelle, kein Ordner. */
function mentionOf(ref: Reference) {
  if (isItem(ref)) return { kind: ref.item, id: ref.id, title: ref.title }
  if (!isView(ref)) return undefined
  const { kind: _kind, device: _device, seenAt: _at, project: _project, otherProject: _other, title, ...view } = ref
  return { kind: 'view' as const, title, view }
}

interface Turn {
  prompt: string
  events: readonly NativeEvent[]
  submittedAt?: number | undefined
  /** Wann der Rechner welches Ereignis sah; alte Aufträge haben es nicht mehr. */
  observed?: Readonly<Record<string, number>> | undefined
  woken?: WokenBy[] | undefined
  contextOmitted?: true | undefined
  references?: readonly Reference[] | undefined
}
/** Vom Chat genügen sein Ordner und seine Beiträge. */
interface Item {
  entry: { cwd: string; conversation: { history: readonly Turn[] } }
}
type Tool = Extract<NativeEvent, { kind: 'tool' }>['tool']

/** Bei einem anderen Werkzeug steht im Ziel sein Name, sonst Inhalt wie der Text einer Frage. */
const toolName = /^\w+_[\w-]+$/

/** Name und Ziel eines Aufrufs, maskiert und gekürzt. Seine Ausgabe bleibt am Rechner. */
function toolEntry({ action, exploration, target, refusal }: Tool, cwd: string): HistoryEntry {
  const { nativeChat, nativeExecution } = messages()
  const word = exploration === 'search' ? nativeExecution.search : nativeChat.tool[action]
  const note = refusal && { note: nativeChat.refusedBy(nativeChat.refusal[refusal]) }
  const entry = { kind: 'tool', name: word, subagent: false, ...note } as const
  if (target === undefined) return entry
  if (action === 'other') return toolName.test(target) ? { ...entry, name: target } : entry
  if (action === 'command') {
    const command = toolTarget({ command: target }, cwd)
    return { ...entry, target: command && withoutFullPaths(command) }
  }
  const field = exploration === 'search' ? 'pattern' : 'file_path'
  return { ...entry, target: toolTarget({ [field]: target }, cwd) }
}

/** Die Worte des Nutzers in einer ersten Nachricht, ohne was Minimap dahinter schrieb. */
const taskOf = (prompt: string, text: PromptTextOf): string => ideaTask(handoverTask(prompt, text), text)

/** Ein Aufruf und seine Einträge, je Datei einer. */
interface Call extends Pick<Tool, 'action' | 'status'> {
  entries: HistoryEntry[]
  targets: Set<string | undefined>
}

/** Ein Auftrag mit allem, was darauf folgte: nachgereichte Nachrichten, Antworten und Werkzeuge. */
function turnRows(
  { prompt, events, submittedAt, observed = {}, woken, contextOmitted, references = [] }: Turn,
  cwd: string,
  promptText: PromptTextOf
): { rows: HistoryEntry[]; calls: ReadonlyMap<string, Call> } {
  /** Ein Aufruf kann mehrere Dateien nennen: Er steht als Gruppe an der Stelle, an der er begann. */
  const rows: (HistoryEntry | HistoryEntry[])[] = []
  /** Eine Antwort trägt die Zeit ihres ersten Stücks. */
  function say(role: 'user' | 'assistant', { text, sequence }: { text: string; sequence: number }): void {
    const last = rows.at(-1)
    const at = observed[sequence]
    if (role === 'assistant' && last && 'role' in last && last.role === role) last.text += text
    else rows.push({ kind: 'message', role, text, ...(at !== undefined && { at }) })
  }
  const images = references.filter((ref) => imageNameOf(ref) !== undefined).length
  const files = references.flatMap((ref) =>
    ref.kind === 'attachment' && 'name' in ref && ref.name !== undefined && imageNameOf(ref) === undefined
      ? [ref.name]
      : []
  )
  const mentions = references.flatMap((ref) => mentionOf(ref) ?? [])
  rows.push({
    kind: 'message',
    role: 'user',
    text: woken ? prompt : taskOf(prompt, promptText),
    ...(submittedAt !== undefined && { at: submittedAt }),
    ...(woken && { woken }),
    ...(contextOmitted && { contextOmitted }),
    ...(images && { images }),
    ...(files.length && { files }),
    ...(mentions.length && { mentions })
  })
  const calls = new Map<string, Call>()
  function use(tool: Tool): void {
    const { actionId, action, status, target } = tool
    let call = calls.get(actionId)
    if (!call) {
      call = { action, status, entries: [], targets: new Set() }
      calls.set(actionId, call)
      rows.push(call.entries)
    }
    // Der neue Stand nennt seine Dateien noch einmal, vielleicht in anderer Schreibweise.
    if (call.status !== status) {
      call.status = status
      call.entries.length = 0
      call.targets.clear()
    }
    if (call.targets.has(target)) return
    call.targets.add(target)
    call.entries.push(toolEntry(tool, tool.cwd ?? cwd))
  }
  for (const event of events) {
    if (event.kind === 'text-delta') say('assistant', event)
    if (event.kind === 'steered') say('user', event)
    if (event.kind === 'tool') use(event.tool)
  }
  return { rows: rows.flat(), calls }
}

/**
 * Was aus einem Auftrag schon wurde: Ein laufender Chat liest das Handy mehrmals je Sekunde, seine früheren Aufträge
 * ändern sich dabei nicht. `texts`: die Texte der Sprache, in der es dasteht.
 */
const known = new WeakMap<Turn, { events: number; texts: Messages; said: ReturnType<typeof turnRows> }>()

function turnSaid(turn: Turn, cwd: string, promptText: PromptTextOf): ReturnType<typeof turnRows> {
  const texts = messages()
  const events = turn.events.length
  const before = known.get(turn)
  if (before?.events === events && before.texts === texts) return before.said
  const said = turnRows(turn, cwd, promptText)
  known.set(turn, { events, texts, said })
  return said
}

/** Aufträge, nachgereichte Nachrichten, Antworten und Werkzeuge. */
export function chatHistory({ entry }: Item, promptText: PromptTextOf): HistoryEntry[] {
  return entry.conversation.history.flatMap((turn) => turnSaid(turn, entry.cwd, promptText).rows)
}

/**
 * Die Einträge des Aufrufs, auf dessen Freigabe der Chat wartet (remote-control/235); dieselben Objekte wie im Verlauf. Fragt
 * Minimap selbst, kennt die Anfrage den Aufruf nicht: Dann ist es der letzte eigene, der noch läuft.
 */
export function waitingCall(
  { entry }: Item,
  { kind, actionId }: { kind: string; actionId: string },
  promptText: PromptTextOf
): readonly HistoryEntry[] {
  const turn = entry.conversation.history.at(-1)
  if (!turn) return []
  const { calls } = turnSaid(turn, entry.cwd, promptText)
  const asked = calls.get(actionId)
  if (asked || ['command', 'file', 'tool', 'question'].includes(kind)) return asked?.entries ?? []
  return [...calls.values()].findLast(({ action, status }) => action === 'other' && status === 'running')?.entries ?? []
}
