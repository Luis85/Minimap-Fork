/**
 * Der Prompt eines Gedankens des mitgelieferten Agenten (agents-actors-and-personas/71): Rahmen und Abschnittsnamen aus
 * dem Katalog (`agent.*`), dahinter die Ansicht des Menschen, der bisherige Chat und die neue Nachricht. Alles hinter
 * den Namen sind Daten: Es wird nie nach Platzhaltern gelesen und je Abschnitt gekürzt (`clip`).
 *
 * Alle Abschnitte teilen sich, was der Turn nach Entscheidung und Rahmen noch fasst (`TURN_LIMIT_BYTES`): erst die
 * Nachricht, dann die Ansicht, der Verlauf nimmt den Rest. Ein Abschnitt ohne Platz fällt mit seinem Namen weg.
 */
import { clip, measure } from './clip'
import { TURN_LIMIT_BYTES } from './compose'
import type { PromptTextOf } from './text-of'

/** Eine frühere Nachricht des Menschen und was der Agent darauf schrieb. */
export interface ThoughtTurn {
  readonly message: string
  readonly reply?: string | undefined
}

interface ThoughtParts {
  readonly message: string
  readonly view?: string | undefined
  readonly history: readonly ThoughtTurn[]
}

const VIEW_BYTES = 8 * 1024
const HISTORY_BYTES = 16 * 1024
const MESSAGE_BYTES = 48 * 1024
const size = (text: string) => measure(text, 'bytes')

export function thoughtPrompt({ message, view, history }: ThoughtParts, text: PromptTextOf): string {
  const frame = text('agent.frame')
  // Den Text der Entscheidung setzt der Turn davor (`composeTurnPrompt`).
  let left = TURN_LIMIT_BYTES - size(`${text('turn.decision')}\n\n${frame}`)
  function section(id: Parameters<PromptTextOf>[0], body: string, limit: number): string {
    const name = `${text(id)}\n`
    const room = left - size(`\n\n${name}`)
    const kept = clip(body, Math.max(0, Math.min(limit, room)), 'bytes')
    if (!kept) return ''
    left = room - size(kept)
    return name + kept
  }
  const earlier = history.map((turn) => [turn.message, turn.reply].filter(Boolean).join('\n\n')).join('\n\n')
  // Die Reihenfolge der Aufrufe verteilt den Platz, nicht die im Prompt.
  const asked = section('agent.section.message', message, MESSAGE_BYTES)
  const seen = section('agent.section.view', view ?? '', VIEW_BYTES)
  const before = section('agent.section.history', earlier, HISTORY_BYTES)
  return [frame, seen, before, asked].filter(Boolean).join('\n\n')
}
