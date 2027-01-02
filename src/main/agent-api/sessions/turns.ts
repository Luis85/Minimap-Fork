/** Native Läufe werden nur über die Session ihrer Umgebung erreicht. Die CLI sendet keine Optionen eines Fensters. */
import { CREDENTIAL_FILE } from '../../../shared/credential-files'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import {
  isOwner,
  hasHolder,
  holderKey,
  holderOf,
  type CallerInEnvironment as Caller
} from '../../../shared/agent-api/caller'
import type {
  sessionsAnswer,
  sessionsInterrupt,
  sessionsSend,
  sessionsSteer,
  sessionsTimeline,
  sessionsTimelineSnapshot
} from '../../../shared/agent-api/operations/native-turns'
import type { SessionId, EntryPath, AbsolutePath } from '../../../shared/brands'
import type { NativeEvent } from '../../../shared/sessions/native-session'
import { MAX_PROMPT } from '../../../shared/contract/values'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'
import { snapshotRows } from '../snapshot-rows'
import { pendingFor, visibleRequest } from './approval'
import type { SessionReaders } from './handlers'

/**
 * Ob `after` mitten in einer Antwort liegt, die beim Speichern zusammengefasst wurde (remote-control/371): Dann fehlt dem
 * Leser ein Teil von ihr, denn der steht unter ihrer ersten Nummer.
 */
function isInsideText(events: readonly NativeEvent[], after: number): boolean {
  const at = events.findLastIndex((event) => event.sequence <= after)
  const [before, next] = [events[at], events[at + 1]]
  return before?.kind === 'text-delta' && next?.kind === 'text-delta' && next.sequence > after + 1
}

export const writerOf = (caller: Caller) =>
  hasHolder(caller) ? holderKey(holderOf(caller)) : caller.kind === 'plugin' ? 'plugin:' + caller.id : 'interactive'
const missing = { reason: 'not-found' } as const
const unsupported = { reason: 'unsupported' } as const
const denied = { reason: 'permission-required' } as const
const busy = { reason: 'session-busy' } as const
const stale = { reason: 'stale' } as const
const unavailable = { reason: 'unavailable' } as const
function refusal(reason: string) {
  switch (reason) {
    case 'busy':
    case 'session-busy':
      return busy
    case 'folder-busy':
    case 'missing-folder':
      return { reason }
    case 'unsupported':
      return unsupported
    case 'permission-required':
      return denied
    case 'wrong-run':
    case 'wrong-request':
    case 'expired':
      return { reason }
    default:
      return unavailable
  }
}
function shown(event: NativeEvent) {
  return {
    sequence: event.sequence,
    kind: event.kind === 'resolved' && event.decision === 'unknown' ? 'expired' : event.kind,
    ...('runId' in event && { runId: event.runId }),
    ...(event.kind === 'tool' && {
      tool: { actionId: event.tool.actionId, action: event.tool.action, status: event.tool.status }
    }),
    ...(event.kind === 'text-delta' && { text: event.text })
  }
}
type Pending = Awaited<ReturnType<typeof pendingFor>>
function describe(event: NativeEvent, requests: Pending) {
  const request =
    event.kind === 'requested'
      ? requests.find((p) => p.requestId === event.request.requestId && p.runId === event.runId)
      : undefined
  return { ...shown(event), ...(request && { request }) }
}

type Answer = Parameters<OperationHandler<typeof sessionsAnswer>['run']>[0]['input']
/** Die Antwort in der Form des Backends; `undefined`: Text und Art der Entscheidung passen nicht zusammen. */
function decisionOf({ decision, text }: Answer) {
  if (decision === 'reply') return text === undefined ? undefined : { decision, text }
  return text === undefined ? { decision } : undefined
}
export function turnHandlers(parts?: SessionReaders) {
  async function find(caller: Caller, session: SessionId) {
    if (!parts?.native) return unavailable
    const native = parts.native()
    native.overview.list(caller.environment)
    const row = parts.register.get(session)
    if (!row || row.place.environment !== caller.environment) return missing
    if (row.kind !== 'native') return unsupported
    const found = native.find(caller.environment, row.backend.handles.at(-1) ?? session)
    if ('reason' in found) return missing
    return { item: found.value, row, native }
  }
  /** Warum `caller` eine dieser Dateien nicht mitschicken darf; `undefined`, wenn er es darf. */
  async function refusedReference(caller: Caller, cwd: AbsolutePath, refs: { path: EntryPath }[]) {
    if (isOwner(caller)) return undefined
    const files = parts?.files
    for (const ref of refs) {
      if (!files?.dataFolder) return denied
      const full = join(cwd, ref.path)
      if (
        (await files.dataFolder.closed(full, caller)) ||
        (await files.dataFolder.closed(full, caller, { follow: false }))
      )
        return denied
      // Wer sie mitschickt, bekäme ihren Inhalt in der Antwort des Empfängers (agenten-zugriff/73).
      if (await files.dataFolder.credentials(full, caller, { projects: [cwd, caller.environment] }))
        return { reason: CREDENTIAL_FILE } as const
    }
    return undefined
  }
  type Found = Extract<Awaited<ReturnType<typeof find>>, { item: unknown }>
  type Send = Parameters<OperationHandler<typeof sessionsSend>['run']>[0]
  async function composer(
    { caller, input, signal }: Send,
    windowTurn: NonNullable<Send['windowTurn']>,
    { item, row }: Found
  ) {
    const { sessionId } = item.snapshot
    const { draft } = windowTurn
    if (
      !isOwner(caller) ||
      draft.sessionId !== sessionId ||
      draft.commandId !== input.commandId ||
      draft.prompt !== input.prompt
    )
      return denied
    const reply = await windowTurn.run(signal)
    windowTurn.reply = reply
    if ('reason' in reply) return refusal(reply.reason)
    return { ok: true as const, value: { session: row.id, sequence: item.snapshot.sequence } }
  }
  async function readOnlyModel(caller: Caller, { item, native }: Found) {
    const { sessionId, providerId } = item.snapshot
    const caps = await native.providerFor(providerId)?.capabilities(sessionId)
    if (!caps || 'reason' in caps) return unavailable
    const options = native.permittedOptions(caller.environment, providerId, caps.value)
    const state = item.snapshot
    const previous = state.phase === 'active' ? state.config.model : state.lastRun?.config.model
    const model = options.models.find(({ id }) => id === previous)?.id ?? options.models[0]?.id
    if (!model || !options.profiles.includes('read-only')) return denied
    return { model }
  }
  const send: OperationHandler<typeof sessionsSend> = {
    scope: callerScope,
    async run(request) {
      const { caller, input, signal, windowTurn } = request
      const result = await find(caller, input.session)
      if ('reason' in result) return result
      const { item, row } = result
      const { sessionId } = item.snapshot
      if (windowTurn) return composer(request, windowTurn, result)
      const refused = await refusedReference(caller, row.place.cwd, input.references)
      if (refused) return refused
      const chosen = await readOnlyModel(caller, result)
      if ('reason' in chosen) return chosen
      const { model } = chosen
      if (signal.aborted) return unavailable
      const reply = await result.native.sendTurn(
        caller.environment,
        {
          sessionId,
          commandId: input.commandId ?? randomUUID(),
          prompt: input.prompt,
          references: input.references.map(({ path }) => ({ kind: 'file' as const, entry: path })),
          options: { model, profile: 'read-only', effort: null },
          ...(input.expectedSequence !== undefined && { expectedSequence: input.expectedSequence })
        },
        {
          current: () => !signal.aborted,
          attended: false,
          by: writerOf(caller),
          // Auch ein generischer Fensteraufruf hat kein Profil gewählt. Den Entwurf nimmt composer oben.
          profileSource: 'preserve',
          checkReferences: async () => !(await refusedReference(caller, row.place.cwd, input.references))
        }
      )
      if ('reason' in reply) {
        if (
          reply.reason === 'busy' &&
          input.expectedSequence !== undefined &&
          input.expectedSequence !== item.snapshot.sequence
        )
          return stale
        return refusal(reply.reason)
      }
      return { ok: true as const, value: { session: row.id, sequence: item.snapshot.sequence } }
    }
  }
  type Control =
    | Parameters<OperationHandler<typeof sessionsInterrupt>['run']>[0]
    | Parameters<OperationHandler<typeof sessionsSteer>['run']>[0]
  async function steeringText(
    caller: Caller,
    message: Parameters<OperationHandler<typeof sessionsSteer>['run']>[0]['input'],
    { item, row, native }: Found
  ) {
    const { sessionId, providerId } = item.snapshot
    const caps = await native.providerFor(providerId)?.capabilities(sessionId)
    if (!caps || 'reason' in caps || caps.value.features.steer !== 'confirmed') return unsupported

    const refused = () => refusedReference(caller, row.place.cwd, message.references)
    const before = await refused()
    if (before) return before
    let text = message.prompt
    for (const ref of message.references) {
      const file = await native.fileContent(row.place.cwd, parts?.files, { kind: 'file', entry: ref.path })
      if ('reason' in file) return denied
      text += '\n\n' + ref.path + '\n' + file.value
      if (text.length > MAX_PROMPT) return unsupported
    }
    return (await refused()) ?? text
  }
  async function control({ caller, input, signal }: Control) {
    const result = await find(caller, input.session)
    if ('reason' in result) return result
    const { item, row } = result
    const state = item.snapshot
    if (state.phase !== 'active' || (input.runId !== undefined && state.runId !== input.runId))
      return { reason: 'wrong-run' } as const
    const by = writerOf(caller)
    const steer = 'prompt' in input
    const owns = () => parts?.register.get(row.id)?.writer?.by === by
    if ((steer || !isOwner(caller)) && !owns()) return busy
    const { sessionId, runId } = state
    const text = steer ? await steeringText(caller, input, result) : ''
    if (typeof text !== 'string') return text
    if (signal.aborted) return unavailable
    if ((steer || !isOwner(caller)) && !owns()) return busy
    const reply = steer ? await item.steer({ sessionId, runId, text }) : await item.interrupt({ sessionId, runId }, by)
    if ('reason' in reply) return refusal(reply.reason)
    return { ok: true as const, value: { session: row.id, sequence: item.snapshot.sequence } }
  }
  const steer: OperationHandler<typeof sessionsSteer> = { scope: callerScope, run: control }
  const interrupt: OperationHandler<typeof sessionsInterrupt> = { scope: callerScope, run: control }
  /** Eine wartende Freigabe beantwortet nur, wer auch sieht, was sie betrifft; ohne wartende entscheidet das Backend. */
  async function mayAnswer(caller: Caller, { item, row }: Found, requestId: string) {
    const state = item.snapshot
    const request = state.phase === 'active' && state.pending.find((p) => p.requestId === requestId)
    return !request || visibleRequest(caller, parts?.files, row.place.cwd, request)
  }
  const answer: OperationHandler<typeof sessionsAnswer> = {
    scope: callerScope,
    async run({ caller, input, signal }) {
      if (!isOwner(caller) && caller.kind !== 'external') return denied
      const result = await find(caller, input.session)
      if ('reason' in result) return result
      const { item, row } = result
      const { runId, requestId, actionId, subject } = input
      const decision = decisionOf(input)
      if (!decision) return { reason: 'wrong-request' }
      if (!(await mayAnswer(caller, result, requestId))) return denied
      const target = { sessionId: item.snapshot.sessionId, runId, requestId, actionId, subject }
      const reply = await item.answer({ ...target, ...decision }, () => !signal.aborted)
      if ('reason' in reply) return refusal(reply.reason)
      return { ok: true, value: { session: row.id, sequence: item.snapshot.sequence } }
    }
  }
  function timelineEvents(replay: ReturnType<Found['item']['replay']>, after: number) {
    if ('events' in replay) return { events: replay.events, missed: false }
    const stored = replay.history.flatMap((turn) => turn.events)
    return { events: stored.filter((event) => event.sequence > after), missed: isInsideText(stored, after) }
  }
  function pending(caller: Caller, { item, native, row }: Found, canControl?: () => boolean) {
    return pendingFor(item.snapshot, native, caller, parts?.files, row.place.cwd, canControl)
  }

  const timelineSnapshot: OperationHandler<typeof sessionsTimelineSnapshot> = {
    scope: callerScope,
    async run({ caller, input: { session, after }, canControl }) {
      const found = await find(caller, session)
      if ('reason' in found) return found
      const { item } = found
      const { sequence, phase } = item.snapshot
      if (after > sequence) return stale
      const { events, missed } = timelineEvents(item.replay(after), after)
      const requests = await pending(caller, found, canControl)
      const eventRows = snapshotRows<ReturnType<typeof describe>>()
      const requestRows = snapshotRows<Pending[number]>()
      function* shownEvents() {
        for (const event of events) yield describe(event, requests)
      }
      const allEvents = eventRows.append(shownEvents())
      const allRequests = requestRows.append(requests)
      return {
        ok: true,
        value: {
          sequence,
          phase,
          events: eventRows.rows,
          pending: requestRows.rows,
          missed,
          truncated: !allEvents || !allRequests
        }
      }
    }
  }
  const timeline: StreamHandler<typeof sessionsTimeline> = {
    scope: callerScope,
    async open({ caller, input, canControl }) {
      const result = await find(caller, input.session)
      if ('reason' in result) return result
      const { item } = result
      const details = input.details && isOwner(caller)
      let serial = item.snapshot.sequence
      if (!details && input.after > item.snapshot.sequence) return stale
      const requestsNow = () => pending(caller, result, canControl)
      return {
        async snapshot() {
          const { sequence, phase } = item.snapshot
          const replay = item.replay(input.after)
          if (details) return { seq: serial, value: { phase, events: [], pending: await requestsNow(), replay } }
          const requests = await requestsNow()
          const { events, missed } = timelineEvents(replay, input.after)
          return {
            seq: sequence,
            ...(missed && { missed: true as const }),
            value: { phase, events: events.map((event) => describe(event, requests)), pending: requests }
          }
        },
        subscribe(listener) {
          if (details)
            return item.subscribe(
              (native) => listener({ seq: ++serial, value: { kind: native.kind, sequence: native.sequence, native } }),
              (reset) => listener({ seq: ++serial, value: { kind: 'reset', sequence: reset.sequence, reset } })
            )
          return item.subscribe((event) => {
            const value = shown(event)
            if (event.kind !== 'requested') return listener({ seq: event.sequence, value })
            const { requestId } = event.request
            listener({
              seq: event.sequence,
              value,
              prepare: async () => {
                const request = (await requestsNow()).find((p) => p.requestId === requestId && p.runId === value.runId)
                return { ...value, ...(request && { request }) }
              }
            })
          })
        }
      }
    }
  }
  return {
    'sessions.send': send,
    'sessions.steer': steer,
    'sessions.interrupt': interrupt,
    'sessions.timeline': timeline,
    'sessions.timeline-snapshot': timelineSnapshot,
    'sessions.answer': answer
  }
}
