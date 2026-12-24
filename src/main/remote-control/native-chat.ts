/**
 * Ein nativer Chat eines offenen Projekts vom Handy: was es davon sieht, und was der Rechner von ihm annimmt. Jede
 * Eingabe ist an den Stand gebunden, den das Handy zeigte.
 */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { RemoteAction, RemoteView } from '../../shared/remote'
import { recentTurns } from '../../shared/remote/chat-history'
import { nativeStatus } from '../../shared/sessions/native-session'
import { isUnattended } from '../../shared/sessions/native-values'
import { startNative, type NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { NativeItem } from './sources'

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

/** Laufende Textausgabe entwertet eine Nachricht nicht. Ein neuer Lauf oder eine Rückfrage schon. */
function messageVersion(item: NativeItem) {
  const state = item.snapshot
  if (state.phase !== 'active') return state.sequence
  const turn = item.entry.conversation.history.at(-1)
  return (
    turn?.events.findLast(
      (event) =>
        event.kind === 'started' || event.kind === 'steered' || event.kind === 'resolved' || event.kind === 'requested'
    )?.sequence ?? state.sequence
  )
}

function pendingRequests(state: Extract<NativeItem['snapshot'], { phase: 'active' }>) {
  return state.pending.map((request) => ({
    ...request,
    runId: state.runId,
    canApprove:
      state.config.profile === 'approval' &&
      (request.kind === 'file' ||
        request.kind === 'tool' ||
        (request.kind === 'command' && state.config.shell === true))
  }))
}

/** Nur ein Lauf, dessen Ende nicht schon verlangt ist. */
function runningId(item: NativeItem) {
  const state = item.snapshot
  return state.phase === 'active' && !state.control ? { runId: state.runId } : {}
}

export function nativeAccess(
  sessions: NativeSessions,
  item: NativeItem,
  current: () => boolean,
  promptText: PromptTextOf,
  gate?: ContextGate
) {
  const status = () => nativeStatus(item.snapshot)
  const writable = () =>
    status() === 'free' ||
    (status() === 'running' &&
      item.snapshot.phase === 'active' &&
      !item.snapshot.control &&
      !!sessions.providerFor(item.snapshot.providerId)?.steer)
  return {
    async read(): Promise<RemoteView | undefined> {
      const before = messageVersion(item)
      const options = await optionsFor(item, sessions)
      if (!current()) return
      return {
        sequence: before,
        ...(item.snapshot.phase === 'active' && !item.snapshot.control && { requests: pendingRequests(item.snapshot) }),
        ...runningId(item),
        status: status(),
        turns: recentTurns(item, promptText),
        writable: !!options && writable() && before === messageVersion(item)
      }
    },
    async act(input: RemoteAction) {
      const state = item.snapshot
      if (input.decision === 'interrupt') {
        // Der Lauf genügt als Bindung: Was er inzwischen schrieb, ändert nichts daran, dass er anhalten soll.
        if (!current() || state.phase !== 'active' || state.runId !== input.runId) return false
        return 'value' in (await item.interrupt({ sessionId: state.sessionId, runId: state.runId }))
      }
      if (
        !('runId' in input) ||
        !current() ||
        state.phase !== 'active' ||
        state.runId !== input.runId ||
        messageVersion(item) !== input.sequence
      )
        return false
      const request = state.pending.find(
        (value) => value.requestId === input.requestId && value.actionId === input.actionId
      )
      if (!request) return false
      const { subject, actionId, requestId } = request
      const target = { sessionId: state.sessionId, runId: state.runId, subject, actionId, requestId }
      const answer = await item.answer(
        input.decision === 'reply'
          ? { ...target, decision: input.decision, text: input.text }
          : { ...target, decision: input.decision },
        current
      )
      return 'value' in answer
    },
    async send(prompt: string, sequence: number) {
      const state = item.snapshot
      if (!current() || !writable() || messageVersion(item) !== sequence) return false
      const options = await optionsFor(item, sessions)
      const valid = () => current() && messageVersion(item) === sequence && writable()
      if (!options || !valid()) return false
      const result =
        state.phase === 'active'
          ? await item.steer({ sessionId: state.sessionId, runId: state.runId, text: prompt })
          : await startNative(
              item,
              {
                sessionId: state.sessionId,
                commandId: crypto.randomUUID(),
                expectedSequence: sequence,
                options,
                prompt,
                references: []
              },
              { gate, current: valid, permission: valid }
            )
      return 'value' in result
    }
  }
}
