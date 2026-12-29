/** Verläufe für die Tests ihrer Sicherung (remote-control/313). */
import { decodeNative } from '@src/main/adapters/app-data/native-history'
import type { NativeEntry } from '@src/main/ports/native-history'

const IDS = [
  'b26ed63f-8ae6-4daa-9320-9e234eacb754',
  '0b2bcfa8-161a-4896-ae95-df56a14b722f',
  'c3d1f0a2-5b7e-4c1d-9a86-2f4e6b8d0c13'
] as const

/** Ein Chat mit so vielen Runden, je Runde ein Textstück. */
export function chat(index: 0 | 1 | 2, turns: number, text = 'Antwort'): NativeEntry {
  const sessionId = IDS[index]
  const history = Array.from({ length: turns }, (_, turn) => ({
    commandId: `auftrag-${turn}`,
    prompt: `Frage ${turn}`,
    events: [{ sessionId, runId: `lauf-${turn}`, kind: 'text-delta', text, sequence: turn + 1 }]
  }))
  const snapshot = {
    sessionId,
    phase: 'free',
    accountId: 'one',
    providerId: 'codex',
    threadId: sessionId,
    sequence: turns,
    lastRun: null
  }
  const read = decodeNative({
    format: 1,
    entries: [{ environment: '/repo', cwd: '/repo', kind: 'native', conversation: { snapshot, history } }]
  })
  if ('reason' in read) throw Error(read.reason)
  return read.value[0]!
}

/** Hängt ein Textstück an die letzte Runde, wie eine laufende Antwort. */
export function answer(entry: NativeEntry, text: string): void {
  const { conversation } = entry
  const last = conversation.history.at(-1)!
  const sequence = conversation.snapshot.sequence + 1
  conversation.snapshot = { ...conversation.snapshot, sequence }
  last.events.push({ ...last.events.at(-1)!, sequence, text } as (typeof last.events)[number])
}

/** Der Text der letzten Runde in der Reihenfolge, in der er ankam. */
export const lastTexts = (entry: NativeEntry | undefined): string[] =>
  (entry?.conversation.history.at(-1)?.events ?? []).map((event) => (event.kind === 'text-delta' ? event.text : ''))
