/**
 * Ein nativer Chat eines offenen Projekts vom Handy: was es davon sieht, und was der Rechner von ihm annimmt. Jede
 * Eingabe ist an den Stand gebunden, den das Handy zeigte.
 */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { RemoteAction, RemoteHeld, RemoteReceipt, RemoteRequest, RemoteView } from '../../shared/remote'
import { recentTurns } from '../../shared/remote/chat-history'
import { messageVersion, runningState } from '../../shared/remote/native-state'
import type { NativeReason } from '../../shared/sessions/native-reason'
import { nativeStatus } from '../../shared/sessions/native-session'
import { isUnattended } from '../../shared/sessions/native-values'
import type { DeviceOrder } from '../ports/device-orders'
import { ownerOptions, startNative, type NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { requestFiles } from './request-files'
import type { NativeItem } from './sources'

export type { DeviceOrder }

type Pending = Extract<NativeItem['snapshot'], { phase: 'active' }>['pending'][number]

async function optionsFor(item: NativeItem, sessions: NativeSessions) {
  const state = item.snapshot
  const config = state.phase === 'active' ? state.config : ownerOptions(item.entry)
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
  if (reason === 'busy' || reason === 'folder-busy' || reason === 'session-busy') return { reason: 'busy' }
  return { reason: reason === 'wrong-run' || reason === 'wrong-request' ? 'changed' : 'failed' }
}

export function nativeAccess(
  steering: WeakSet<NativeItem>,
  sessions: NativeSessions,
  item: NativeItem,
  current: () => boolean,
  promptText: PromptTextOf,
  /** Enthält die Datei einer Anfrage Zugangsdaten (agenten-zugriff/73)? Ihre Änderung nennte dem Gerät den Inhalt. */
  isCredential: (path: string) => Promise<boolean>,
  gate?: ContextGate,
  order?: DeviceOrder,
  pathsAllowed: () => Promise<boolean> = async () => true
) {
  const status = () => nativeStatus(item.snapshot)
  const canSteer = () => item.snapshot.phase === 'active' && !!sessions.providerFor(item.snapshot.providerId)?.steer
  function refuses(): 'busy' | 'unsuited' | 'changed' | undefined {
    const state = item.snapshot
    const writer = item.writer()
    if (writer && writer !== 'interactive') return 'busy'
    if (state.phase === 'free') return item.running() ? 'changed' : undefined
    if (state.phase !== 'active' || state.control || state.pending.length || isUnattended(state.config.profile))
      return 'unsuited'
    if (!writer) return 'busy'
    if (steering.has(item)) return 'changed'
  }
  const available = () => current() && (!order || order.valid())
  async function steer(
    prompt: string,
    runId: Parameters<typeof item.steer>[0]['runId']
  ): Promise<RemoteReceipt | undefined> {
    const { sessionId } = item.snapshot
    steering.add(item)
    try {
      const answer = await item.steer({ sessionId, runId, text: prompt })
      // Ein Adapter kann Lenken anbieten, obwohl die laufende Version es nicht unterstützt.
      if (!('reason' in answer) || answer.reason !== 'unsupported') return receipt(answer)
    } finally {
      steering.delete(item)
    }
  }

  function stale(sequence: number): RemoteReceipt | undefined {
    if (!available()) return { reason: 'gone' }
    if (messageVersion(item) !== sequence) return { reason: 'changed' }
  }

  async function submit(prompt: string, sequence: number, steerOnly: boolean): Promise<RemoteReceipt> {
    const before = stale(sequence)
    if (before) return before
    const options = await optionsFor(item, sessions)
    if (!(await pathsAllowed()) || !available()) return { reason: 'gone' }
    if (messageVersion(item) !== sequence) return { reason: 'changed' }
    const reason = refuses()
    if (reason) return { reason }
    if (!options || !item.permits(options)) return { reason: 'unsuited' }
    const state = item.snapshot
    const { sessionId } = state
    if (steerOnly && !canSteer()) return { reason: 'unsuited' }
    if (state.phase === 'active' && canSteer()) {
      const result = await steer(prompt, state.runId)
      if (result) return result
      const changed = stale(sequence)
      if (changed) return changed
    }
    return deliver(prompt, sequence, sessionId, options, state.phase === 'active')
  }
  async function deliver(
    prompt: string,
    sequence: number,
    sessionId: NativeItem['snapshot']['sessionId'],
    options: NonNullable<Awaited<ReturnType<typeof optionsFor>>>,
    queued: boolean
  ): Promise<RemoteReceipt> {
    // Die gemeinsame Reservierung des Besitzers hält die Nachricht im Speicher bis zur Übergabe.
    // Nur ein Start aus dem Leerlauf muss noch gegen einen gleichzeitigen Start abgesichert werden.
    const input = {
      sessionId,
      commandId: crypto.randomUUID(),
      options,
      prompt,
      references: [],
      ...(!queued && { expectedSequence: sequence })
    }
    let expired = false
    const expire = () => {
      if (expired) return
      expired = true
      if (queued) order?.expired()
    }
    const stopped = order?.stopped
    const valid = () => {
      if (!order) return current()
      if (stopped?.aborted || !order.valid()) expire()
      return !expired
    }
    // E336: sofort melden, auch wenn der laufende Auftrag noch auf eine Antwort wartet.
    // Ab Übergabe an den Anbieter bleibt der Lauf vom Ausschalten unberührt.
    const detach = () => stopped?.removeEventListener('abort', expire)
    if (stopped?.aborted) expire()
    else stopped?.addEventListener('abort', expire, { once: true })
    // Auch nach einer Vormerkung gilt der Schutz des Datenordners, unabhängig vom Fenster.
    const result = await startNative(item, input, {
      gate,
      profileSource: 'device',
      current: valid,
      permission: valid,
      checkReferences: pathsAllowed,
      onHandover: detach
    }).finally(detach)
    if (expired) return { reason: 'gone' }
    if (!queued && 'reason' in result && result.reason === 'busy' && messageVersion(item) !== sequence)
      return { reason: 'changed' }
    return receipt(result)
  }
  /**
   * Die Namen der Dateien und der Grund, wenn eine davon Zugangsdaten enthält oder sich nicht sagen lässt, welche es
   * sind; sonst `undefined`. Dann bekommt das Gerät keinen Inhalt und gibt die Änderung nicht frei: Das wäre blind.
   */
  async function withheld(request: Pending): Promise<{ subject: string; held: RemoteHeld } | undefined> {
    const asked = requestFiles(request)
    if (!asked) return undefined
    const { names: subject, files } = asked
    if (!files) return { subject, held: { reason: 'unclear-files', files: [] } }
    const listed = await Promise.all(files.map(async ({ paths }) => Promise.all(paths.map(isCredential))))
    const closed = files.filter((_file, index) => listed[index]!.includes(true)).map(({ name }) => name)
    return closed.length > 0 ? { subject, held: { reason: 'credential-file', files: closed } } : undefined
  }
  async function requestsSeen(pending: Pending[], requests: RemoteRequest[]): Promise<RemoteRequest[]> {
    const found = await Promise.all(pending.map(withheld))
    return requests.map((request, index) => {
      const instead = found[index]
      if (!instead) return request
      const { change: _change, ...rest } = request
      return { ...rest, ...instead, canApprove: false }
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
        writable: !!options && !refuses() && item.permits(options) && before === messageVersion(item)
      }
    },
    async act(input: RemoteAction): Promise<RemoteReceipt> {
      if (input.decision === 'key' || input.decision === 'type') return { reason: 'unsuited' }
      if (!(await pathsAllowed()) || !current()) return { reason: 'gone' }
      const state = item.snapshot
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
    canSteer,
    steer: (prompt: string, sequence: number) => submit(prompt, sequence, true),
    send: (prompt: string, sequence: number) => submit(prompt, sequence, false)
  }
}
