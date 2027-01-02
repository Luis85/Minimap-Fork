/**
 * Fragen, die Minimap selbst in einem laufenden Auftrag stellt, unabhängig vom Anbieter: ob sein Agent einen Zweig
 * beginnen (remote-control/211), den Chat von Ereignissen wecken lassen (138) oder Berichte anlegen darf (143). Sie stehen neben denen des
 * Anbieters in `pending` und sehen am Rechner und auf dem Handy gleich aus. Sie leben nur im Speicher und enden mit dem
 * Auftrag.
 */
import { randomUUID } from 'node:crypto'
import { parse } from 'valibot'
import type { NativeAnswer } from '../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import { actionId, nativeRequestId } from '../../shared/sessions/native-values'

/** Worum es geht: `branch` ein Zweig, `events` das Abonnieren von Ereignissen, `pages` das Anlegen von Berichten. */
export type OwnAsk = 'branch' | 'events' | 'pages' | 'links'

type Request = Extract<NativeSnapshot, { phase: 'active' }>['pending'][number]
/** `gone`: Der Auftrag endete ohne Antwort. */
export type AskOutcome = 'approved' | 'declined' | 'gone'

export function nativeAsks(current: () => NativeSnapshot, refresh: (snapshot: NativeSnapshot) => void) {
  const open = new Map<string, (outcome: AskOutcome, by?: string) => void>()

  function finish(id: string, outcome: AskOutcome, by?: string) {
    const settle = open.get(id)
    if (!settle) return
    open.delete(id)
    const state = current()
    if (state.phase === 'active' && state.pending.some(({ requestId }) => requestId === id))
      refresh({ ...state, pending: state.pending.filter(({ requestId }) => requestId !== id) })
    settle(outcome, by)
  }

  return {
    owns: (id: string): boolean => open.has(id),
    /** `heard` erfährt vor dem Ergebnis, welches gekoppelte Gerät antwortete; am Rechner keines. */
    ask(kind: OwnAsk, subject: string, heard?: (by: string | undefined) => void): Promise<AskOutcome> {
      const state = current()
      if (state.phase !== 'active' || state.control) return Promise.resolve('gone')
      const requestId = parse(nativeRequestId, randomUUID())
      const request: Request = { requestId, actionId: parse(actionId, requestId), kind, subject }
      return new Promise((settle) => {
        open.set(requestId, (outcome, by) => {
          heard?.(by)
          settle(outcome)
        })
        refresh({ ...state, pending: [...state.pending, request] })
      })
    },
    answer: ({ requestId, decision }: Pick<NativeAnswer, 'requestId' | 'decision'>, by?: string) =>
      finish(requestId, decision === 'approve' ? 'approved' : 'declined', by),
    /** Nimmt jede offene Frage zurück. Ein Auftrag endet nicht, solange eine dasteht. */
    withdraw: () => [...open.keys()].forEach((id) => finish(id, 'gone'))
  }
}
