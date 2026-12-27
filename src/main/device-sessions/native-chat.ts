/**
 * Ein nativer Chat eines offenen Projekts vom Handy: was es davon sieht, und was der Rechner von ihm annimmt. Jede
 * Eingabe ist an den Stand gebunden, den das Handy zeigte.
 */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { RemoteAction, RemoteReceipt, RemoteRequest, RemoteView } from '../../shared/remote'
import { recentTurns } from '../../shared/remote/chat-history'
import { messageVersion, runningState } from '../../shared/remote/native-state'
import type { NativeReason } from '../../shared/sessions/native-reason'
import { nativeStatus } from '../../shared/sessions/native-session'
import { isUnattended } from '../../shared/sessions/native-values'
import { startNative, type NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { requestFiles } from './request-files'
import type { NativeItem } from './sources'

type Pending = Extract<NativeItem['snapshot'], { phase: 'active' }>['pending'][number]

async function optionsFor(item: NativeItem, sessions: NativeSessions) {
  const state = item.snapshot
  const config = state.phase === 'active' ? state.config : state.lastRun?.config
  if (config) {
    if (isUnattended(config.profile)) {
      if (state.phase === 'active') return
      return { model: config.model, effort: config.effort, profile: 'read-only' as const }
    }
    const { model, effort, profile } = config
    return { model, effort, profile }
  }
  return initialOptions(item, sessions)
}
async function initialOptions(item: NativeItem, sessions: NativeSessions) {
  const state = item.snapshot
  const root = item.entry.environment
  const provider = sessions.providerFor(state.providerId)
  if (!provider || !sessions.canProbe(root, state.providerId)) return
  const reply = await provider.capabilities()
  if ('reason' in reply) return
  const permitted = sessions.permittedOptions(root, state.providerId, reply.value)
  const model = permitted.models[0]
  if (!model || !permitted.profiles.includes('read-only')) return
  return { model: model.id, effort: null, profile: 'read-only' as const }
}

/** Warum der Chat etwas nicht annahm, in den Gründen des Handys. */
function receipt(result: { value: unknown } | { reason: NativeReason }): RemoteReceipt {
  if ('value' in result) return { value: true }
  const { reason } = result
  if (reason === 'busy' || reason === 'folder-busy') return { reason: 'busy' }
  return { reason: reason === 'wrong-run' || reason === 'wrong-request' ? 'changed' : 'failed' }
}

export function nativeAccess(
  sessions: NativeSessions,
  item: NativeItem,
  current: () => boolean,
  promptText: PromptTextOf,
  /** Enthält die Datei einer Anfrage Zugangsdaten (agenten-zugriff/73)? Ihre Änderung nennte dem Gerät den Inhalt. */
  isCredential: (path: string) => Promise<boolean>,
  gate?: ContextGate
) {
  const status = () => nativeStatus(item.snapshot)
  const writable = () =>
    status() === 'free' ||
    (status() === 'running' &&
      item.snapshot.phase === 'active' &&
      !item.snapshot.control &&
      !!sessions.providerFor(item.snapshot.providerId)?.steer)
  /**
   * Die Namen der Dateien, wenn eine davon Zugangsdaten enthält oder sich nicht sagen lässt, welche es sind; sonst
   * `undefined`. Dann bekommt das Gerät keinen Inhalt und gibt die Änderung nicht frei: Das wäre blind.
   */
  async function withheld(request: Pending): Promise<string | undefined> {
    const files = requestFiles(request, item.entry.conversation.history.at(-1)?.events ?? [])
    if (!files) return undefined
    if (!files.paths) return files.names
    return (await Promise.all(files.paths.map(isCredential))).includes(true) ? files.names : undefined
  }
  async function requestsSeen(pending: Pending[], requests: RemoteRequest[]): Promise<RemoteRequest[]> {
    const names = await Promise.all(pending.map(withheld))
    return requests.map((request, index) => {
      const subject = names[index]
      if (subject === undefined) return request
      const { change: _change, ...rest } = request
      return { ...rest, subject, canApprove: false }
    })
  }
  return {
    async read(): Promise<RemoteView | undefined> {
      const before = messageVersion(item)
      const options = await optionsFor(item, sessions)
      const state = item.snapshot
      const running = runningState(state)
      const requests =
        running.requests && state.phase === 'active' && (await requestsSeen(state.pending, running.requests))
      if (!current()) return
      return {
        sequence: before,
        ...running,
        ...(requests && { requests }),
        status: status(),
        turns: recentTurns(item, promptText),
        writable: !!options && writable() && before === messageVersion(item)
      }
    },
    async act(input: RemoteAction): Promise<RemoteReceipt> {
      const state = item.snapshot
      if (input.decision === 'key' || input.decision === 'type') return { reason: 'unsuited' }
      if (!current()) return { reason: 'gone' }
      if (state.phase !== 'active' || state.runId !== input.runId) return { reason: 'changed' }
      // Der Lauf genügt als Bindung: Was er inzwischen schrieb, ändert nichts daran, dass er anhalten soll.
      if (input.decision === 'interrupt')
        return receipt(await item.interrupt({ sessionId: state.sessionId, runId: state.runId }, 'interactive'))
      if (messageVersion(item) !== input.sequence) return { reason: 'changed' }
      const request = state.pending.find(
        (value) => value.requestId === input.requestId && value.actionId === input.actionId
      )
      if (!request) return { reason: 'changed' }
      // Auch wenn ein Gerät die Anzeige umgeht: Was es nicht sah, gibt es nicht frei.
      if (input.decision === 'approve' && (await withheld(request)) !== undefined) return { reason: 'unsuited' }
      if (messageVersion(item) !== input.sequence) return { reason: 'changed' }
      const { subject, actionId, requestId } = request
      const target = { sessionId: state.sessionId, runId: state.runId, subject, actionId, requestId }
      const answer = await item.answer(
        input.decision === 'reply'
          ? { ...target, decision: input.decision, text: input.text }
          : { ...target, decision: input.decision },
        current
      )
      return receipt(answer)
    },
    async send(prompt: string, sequence: number): Promise<RemoteReceipt> {
      const state = item.snapshot
      if (!current()) return { reason: 'gone' }
      if (messageVersion(item) !== sequence) return { reason: 'changed' }
      if (!writable()) return { reason: 'unsuited' }
      const options = await optionsFor(item, sessions)
      const valid = () => current() && messageVersion(item) === sequence && writable()
      if (!options) return { reason: 'unsuited' }
      if (!valid()) return { reason: current() ? 'changed' : 'gone' }
      if (state.phase === 'active')
        return receipt(await item.steer({ sessionId: state.sessionId, runId: state.runId, text: prompt }))
      const input = {
        sessionId: state.sessionId,
        commandId: crypto.randomUUID(),
        expectedSequence: sequence,
        options,
        prompt,
        references: []
      }
      return receipt(await startNative(item, input, { gate, current: valid, permission: valid }))
    }
  }
}
