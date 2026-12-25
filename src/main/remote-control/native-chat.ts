/**
 * Ein nativer Chat eines offenen Projekts vom Handy: was es davon sieht, und was der Rechner von ihm annimmt. Jede
 * Eingabe ist an den Stand gebunden, den das Handy zeigte.
 */
import type { RemoteAction, RemoteReceipt, RemoteView } from '../../shared/remote'
import { chatHistory } from '../../shared/remote/chat-history'
import { attachmentsOf, type RemoteAttached } from '../../shared/remote/images'
import { historyPage } from '../../shared/remote/history-page'
import { contextOf, endingOf, messageVersion, runningState } from '../../shared/remote/native-state'
import type { NativeReason } from '../../shared/sessions/native-reason'
import { askingProfile } from '../../shared/sessions/native-provider'
import { allowsAll } from '../../shared/sessions/native-grants'
import { nativeStatus } from '../../shared/sessions/native-session'
import { isUnattended } from '../../shared/sessions/native-values'
import { clearMainChat, startNative, type NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { ideaDraft } from './idea-draft'
import { goesOn } from './main-chat'
import type { IdeaPublisher } from './idea-publisher'
import type { ReadsImages } from './image-models'
import type { NativeItem, RemoteSources } from './sources'

async function optionsFor(item: NativeItem, sessions: NativeSessions) {
  const state = item.snapshot
  const config = state.phase === 'active' ? state.config : state.lastRun?.config
  if (config) {
    if (isUnattended(config.profile)) {
      if (state.phase === 'active') return
      return { model: config.model, effort: config.effort, profile: 'read-only' as const }
    }
    const { model, effort, profile, shell } = config
    return { model, effort, profile, ...(shell && { shell }) }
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
  return { model: model.id, effort: null, ...askingProfile(permitted) }
}

/** Wie lange der laufende Auftrag schon dauert; nach einem Neustart der App ist sein Beginn unbekannt. */
function runningFor({ snapshot, entry }: NativeItem): number | undefined {
  const turn = snapshot.phase === 'active' ? entry.conversation.history.at(-1) : undefined
  const started = turn?.events.find(({ kind }) => kind === 'started')
  const at = started && turn?.observed?.[started.sequence]
  return at === undefined ? undefined : Math.max(0, Date.now() - at)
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
  {
    promptText,
    files,
    publisher,
    readsImages
  }: Pick<RemoteSources, 'promptText' | 'files'> & { publisher: IdeaPublisher; readsImages: ReadsImages },
  gate?: ContextGate
) {
  /** Beendet, aber nur bis zur nächsten Nachricht: der Hauptchat und der Chat einer Idee (remote-control/20). */
  const resting = () => item.snapshot.phase === 'ended' && goesOn(item)
  const status = () => (resting() ? 'free' : nativeStatus(item.snapshot))
  const writable = () =>
    status() === 'free' ||
    (status() === 'running' &&
      item.snapshot.phase === 'active' &&
      !item.snapshot.control &&
      !!sessions.providerFor(item.snapshot.providerId)?.steer)
  return {
    async read(): Promise<RemoteView | undefined> {
      const { idea, cwd } = item.entry
      const draft = idea && (await ideaDraft(files, cwd, idea))
      const before = messageVersion(item)
      const options = await optionsFor(item, sessions)
      const provider = sessions.providerFor(item.snapshot.providerId)
      const images = options && (await readsImages(provider, options.model, item.snapshot.sessionId))
      if (!current()) return
      const ending = endingOf(item.snapshot)
      const runMs = runningFor(item)
      return {
        sequence: before,
        ...runningState(item.snapshot),
        ...(draft && { draft, publication: publisher.stateOf(item) }),
        status: status(),
        history: historyPage(chatHistory(item, promptText)),
        ...(ending && { ending }),
        ...(runMs !== undefined && { runMs }),
        ...contextOf(item.snapshot),
        ...(options?.profile === 'approval' && options.shell && { allowsAll: allowsAll(item.grants()) }),
        ...(images !== undefined && { images }),
        ...(resting() && { restarts: true as const }),
        writable: !!options && writable() && before === messageVersion(item)
      }
    },
    async act(input: RemoteAction): Promise<RemoteReceipt> {
      const state = item.snapshot
      if (input.decision === 'key' || input.decision === 'type') return { reason: 'unsuited' }
      if (!current()) return { reason: 'gone' }
      // Eine Einstellung des Chats, keine Antwort: Sie hängt nicht am gezeigten Stand.
      if (input.decision === 'clear') return receipt(await clearMainChat(sessions, item))
      if (input.decision === 'allow-all') return receipt(item.allowAll(input.on))
      if (state.phase !== 'active' || state.runId !== input.runId) return { reason: 'changed' }
      // Der Lauf genügt als Bindung: Was er inzwischen schrieb, ändert nichts daran, dass er anhalten soll.
      if (input.decision === 'interrupt')
        return receipt(await item.interrupt({ sessionId: state.sessionId, runId: state.runId }))
      if (messageVersion(item) !== input.sequence) return { reason: 'changed' }
      const request = state.pending.find(
        (value) => value.requestId === input.requestId && value.actionId === input.actionId
      )
      if (!request) return { reason: 'changed' }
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
    async send(
      prompt: string,
      sequence: number,
      mayStart = () => true,
      attached?: RemoteAttached
    ): Promise<RemoteReceipt> {
      const state = item.snapshot
      if (!current()) return { reason: 'gone' }
      if (messageVersion(item) !== sequence) return { reason: 'changed' }
      // In einen laufenden Auftrag lässt sich nur Text nachreichen.
      if (!writable() || (resting() && !mayStart()) || (attached && state.phase === 'active'))
        return { reason: 'unsuited' }
      const options = await optionsFor(item, sessions)
      const valid = () => current() && messageVersion(item) === sequence && writable()
      if (!options) return { reason: 'unsuited' }
      if (!valid()) return { reason: current() ? 'changed' : 'gone' }
      if (state.phase === 'active')
        return receipt(await item.steer({ sessionId: state.sessionId, runId: state.runId, text: prompt }))
      const start = async (expectedSequence: number, still: () => boolean): Promise<RemoteReceipt> => {
        const started = await startNative(
          item,
          {
            sessionId: state.sessionId,
            commandId: crypto.randomUUID(),
            expectedSequence,
            options,
            prompt,
            ...attachmentsOf(attached ?? {})
          },
          { gate, current: still, permission: still, promptText }
        )
        // Vor der Übergabe abgelehnt: ein Anhang, das der Anbieter oder das Modell nicht nimmt.
        const refused = 'reason' in started && (started.reason === 'unsupported' || started.reason === 'invalid')
        return attached && refused ? { reason: 'unsuited' } : receipt(started)
      }
      if (!resting()) return start(sequence, valid)
      const resumed = await item.resume()
      if ('reason' in resumed) return receipt(resumed)
      const version = messageVersion(item)
      return start(version, () => current() && mayStart() && messageVersion(item) === version && writable())
    }
  }
}
