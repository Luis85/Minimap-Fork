/**
 * Der Verlauf eines nativen Chats fürs Handy: die letzten Beiträge eines bedienbaren Chats und, wo das Handy nur liest
 * (remote-control/09), das Ganze in der Form eines Transkripts.
 */
import type { NativeEvent } from '../../../shared/sessions/native-session'
import { messages } from '../../../shared/i18n/current'
import { handoverTask } from '../../../shared/prompts/handover'
import type { PromptTextOf } from '../../../shared/prompts/text-of'
import type { RemoteView } from '../../../shared/remote'
import type { HistoryEntry } from '../../../shared/session'
import { toolTarget } from '../../../shared/sessions/tool-target'
import type { NativeSessions } from '../../sessions'
import { withoutFullPaths } from './remote-history'

type Item = Extract<ReturnType<NativeSessions['find']>, { value: unknown }>['value']
type Tool = Extract<NativeEvent, { kind: 'tool' }>['tool']

/** Bei einem anderen Werkzeug steht im Ziel sein Name, sonst Inhalt wie der Text einer Frage. */
const toolName = /^\w+_[\w-]+$/

/** Name und Ziel eines Aufrufs, maskiert und gekürzt. Seine Ausgabe bleibt am Rechner. */
function toolEntry({ action, exploration, target }: Tool, cwd: string): HistoryEntry {
  const { nativeChat, nativeExecution } = messages()
  const word = exploration === 'search' ? nativeExecution.search : nativeChat.tool[action]
  const entry = { kind: 'tool', name: word, subagent: false } as const
  if (target === undefined) return entry
  if (action === 'other') return toolName.test(target) ? { ...entry, name: target } : entry
  if (action === 'command') {
    const command = toolTarget({ command: target }, cwd)
    return { ...entry, target: command && withoutFullPaths(command) }
  }
  const field = exploration === 'search' ? 'pattern' : 'file_path'
  return { ...entry, target: toolTarget({ [field]: target }, cwd) }
}

/** Aufträge, nachgereichte Nachrichten, Antworten und Werkzeuge. */
export function chatHistory({ entry }: Item, promptText: PromptTextOf): HistoryEntry[] {
  /** Ein Aufruf kann mehrere Dateien nennen: Er steht als Gruppe an der Stelle, an der er begann. */
  const rows: (HistoryEntry | HistoryEntry[])[] = []
  function say(role: 'user' | 'assistant', text: string): void {
    const last = rows.at(-1)
    if (role === 'assistant' && last && 'role' in last && last.role === role) last.text += text
    else rows.push({ kind: 'message', role, text })
  }
  for (const { prompt, events } of entry.conversation.history) {
    say('user', handoverTask(prompt, promptText))
    const calls = new Map<
      string,
      { status: Tool['status']; entries: HistoryEntry[]; targets: Set<string | undefined> }
    >()
    function use(tool: Tool): void {
      const { actionId, status, target } = tool
      let call = calls.get(actionId)
      if (!call) {
        call = { status, entries: [], targets: new Set() }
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
      call.entries.push(toolEntry(tool, tool.cwd ?? entry.cwd))
    }
    for (const event of events) {
      if (event.kind === 'text-delta') say('assistant', event.text)
      if (event.kind === 'steered') say('user', event.text)
      if (event.kind === 'tool') use(event.tool)
    }
  }
  return rows.flat()
}

/** Die letzten Beiträge. Was ein Chat aus einer anderen Session übernahm, bleibt am Rechner; hier steht der Auftrag. */
export function recentTurns(item: Item, promptText: PromptTextOf) {
  const turns: RemoteView['turns'] = []
  for (const turn of item.entry.conversation.history.slice(-12)) {
    let row = { prompt: handoverTask(turn.prompt, promptText).slice(-4000), answer: '' }
    turns.push(row)
    for (const event of turn.events) {
      if (event.kind === 'text-delta') row.answer = (row.answer + event.text).slice(-16000)
      if (event.kind === 'steered') {
        row = { prompt: event.text.slice(-4000), answer: '' }
        turns.push(row)
      }
    }
  }
  return turns.slice(-12)
}
