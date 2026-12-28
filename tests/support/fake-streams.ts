/**
 * Die Ströme des Katalogs für Tests der Oberfläche (workflow-board/71), über dem Fake-Transport: `stream` gibt den Stand
 * einer Operation, `change` meldet jedem Abonnement eine Änderung. Beides prüft wie das Tor das Schema der Operation. Ein
 * Strom ohne Vorgabe beginnt und bleibt still.
 */
import * as v from 'valibot'
import { agentsChanged } from '../../src/shared/agent-api/operations/manage-agents'
import type { AgentStream } from '../../src/shared/agent-api/define-operation'
import { nothingAsked } from '../../src/shared/contract/git-watch'
import { claimStands, type ClaimStream } from '../../src/shared/pull-request-claim'
import { prWatchStateSchema, type PrWatchStream } from '../../src/shared/pull-request-watch'
import {
  boardWatch,
  boardWatchConfig,
  boardWatchMap,
  boardWatchTemplates
} from '../../src/shared/agent-api/operations/watch-the-board'
import { gitWatchRequirement } from '../../src/shared/plugins/git/operations'
import { gitWatchBranch, gitWatchCheckout, gitWatchWorktrees } from '../../src/shared/plugins/git/worktree-operations'
import { operationStreams } from '../../src/shared/contract/operation-streams'
import type { FakeTransport } from './fake-transport'

type StreamShape<Op extends AgentStream> = Pick<Op, 'id' | 'input' | 'snapshot' | 'change'>
// Aus ihren Schemas statt aus der Erweiterung: Diese Datei muss auch ohne sie übersetzen (Probe „Entfernen“).
const pullRequestsWatch = {
  id: 'pull-requests.watch-state',
  input: nothingAsked,
  snapshot: prWatchStateSchema,
  change: prWatchStateSchema
} satisfies StreamShape<PrWatchStream>
const pullRequestsClaims = {
  id: 'pull-requests.watch-claims',
  input: nothingAsked,
  snapshot: claimStands,
  change: claimStands
} satisfies StreamShape<ClaimStream>

const operations = [
  agentsChanged,
  ...[boardWatch, boardWatchConfig, boardWatchTemplates, boardWatchMap],
  ...[gitWatchRequirement, gitWatchBranch, gitWatchCheckout, gitWatchWorktrees],
  ...[pullRequestsWatch, pullRequestsClaims]
] as const
type Streams = (typeof operations)[number]
type StreamId = Streams['id']
type Of<Id extends StreamId> = Extract<Streams, { id: Id }>
type Input<Id extends StreamId> = v.InferOutput<Of<Id>['input']>
type Snapshot<Id extends StreamId> = v.InferInput<Of<Id>['snapshot']>

export interface FakeStreams {
  /** Der Stand, mit dem der Strom beginnt, oder der Grund, warum er es nicht tut. */
  stream<Id extends StreamId>(id: Id, begin: (input: Input<Id>) => Snapshot<Id> | { reason: string }): void
  /** Eine Änderung an alle offenen Abonnements dieses Stroms. */
  change<Id extends StreamId>(id: Id, value: v.InferInput<Of<Id>['change']>): void
  /** Beendet alle offenen Abonnements dieses Stroms mit einem Grund. */
  breakOff(id: StreamId, reason: string): void
  /** Die Eingaben der offenen Abonnements. */
  open(id: StreamId): unknown[]
}

type StreamTransport = Pick<FakeTransport, 'answer' | 'emit'>

const made = new WeakMap<StreamTransport, FakeStreams>()

/** Die Ströme dieses Transports; ein zweiter Aufruf bekommt dieselben. */
export function fakeStreams(fake: StreamTransport): FakeStreams {
  const known = made.get(fake)
  if (known) return known
  const streams = createStreams(fake)
  made.set(fake, streams)
  return streams
}

function createStreams(fake: StreamTransport): FakeStreams {
  const begins = new Map<string, (input: never) => unknown>()
  const running = new Map<string, { id: string; input: unknown }>()
  let seq = 0
  const tell = (subscription: string, element: object) =>
    fake.emit(operationStreams.element, { subscription, element } as never)
  const of = (id: string): AgentStream => operations.find((one) => one.id === id) as unknown as AgentStream
  const each = (id: string) => [...running].filter(([, one]) => one.id === id).map(([subscription]) => subscription)

  fake.answer(operationStreams.subscribe, ({ subscription, operation, input }) => {
    const begin = begins.get(operation)?.(v.parse(of(operation).input, input) as never)
    if (typeof begin === 'object' && begin !== null && 'reason' in begin) return begin as { reason: string }
    running.set(subscription, { id: operation, input })
    if (begin !== undefined) {
      const snapshot = v.parse(of(operation).snapshot, begin)
      queueMicrotask(() => running.has(subscription) && tell(subscription, { seq: ++seq, snapshot }))
    }
    return { ok: true as const }
  })
  fake.answer(operationStreams.taken, () => undefined)
  fake.answer(operationStreams.unsubscribe, ({ subscription }) => void running.delete(subscription))
  return {
    stream: (id, begin) => void begins.set(id, begin as (input: never) => unknown),
    change(id, value) {
      const change = v.parse(of(id).change, value)
      for (const subscription of each(id)) tell(subscription, { seq: ++seq, change })
    },
    breakOff(id, reason) {
      for (const subscription of each(id)) {
        running.delete(subscription)
        tell(subscription, { reason })
      }
    },
    open: (id) => [...running.values()].flatMap((one) => (one.id === id ? [one.input] : []))
  }
}
