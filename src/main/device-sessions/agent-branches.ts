/**
 * Ein Agent zweigt aus seinem eigenen Chat ab (remote-control/211), auf demselben Weg wie das Handy, aber mit eigener
 * Regel statt dem Recht eines Geräts: Der Mensch stimmt im Ursprung zu, der Zweig bekommt immer einen neuen Worktree,
 * fragt wieder vor jedem Befehl, beginnt selbst keinen weiteren, und je Chat arbeiten höchstens drei zugleich.
 */
import { createHash } from 'node:crypto'
import {
  BRANCH_WAIT_MS,
  MAX_RUNNING_BRANCHES,
  type BranchRefusal
} from '../../shared/agent-api/operations/branch-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { chatName } from '../../shared/sessions/native-name'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { remoteBranches } from './branches'
import { remoteProviders } from './offer'
import { sessionStarter } from './session-start'
import { folderRule } from './visible-sessions'
import type { AgentBranches, BranchOrder, BranchOutcome, NativeItem, RemoteSources } from './sources'

type Active = Extract<NativeSnapshot, { phase: 'active' }>
interface Flow {
  session: SessionId
  settled: boolean
  outcome: Promise<BranchOutcome>
}

/** Dieselbe Aufgabe aus demselben Chat ist derselbe Aufruf, auch nach einem Neustart der App. */
const requestOf = ({ session, task }: BranchOrder): string =>
  'agent-branch-' +
  createHash('sha256')
    .update(JSON.stringify([session, task]))
    .digest('hex')

export function agentBranches(
  sessions: NativeSessions,
  sources: Pick<RemoteSources, 'ownerOf' | 'start' | 'pathPlatform' | 'promptText' | 'log' | 'clock' | 'dataFolder'>,
  gate?: ContextGate
): AgentBranches {
  /** Begonnene Aufrufe; ein beendeter bleibt, bis ein Aufruf sein Ergebnis bekam. */
  const flows = new Map<string, Flow>()
  /** In welchem Auftrag der Mensch ablehnte: Darin fragt derselbe Aufruf nicht noch einmal. */
  const declined = new Map<string, Active['runId']>()

  const entriesIn = (root: AbsolutePath) => {
    const all = sessions.relations(root)
    return 'reason' in all ? [] : all.value
  }
  const found = (root: AbsolutePath, id: SessionId): NativeItem | undefined => {
    const item = sessions.find(root, id)
    return 'value' in item ? item.value : undefined
  }

  /** Wie viele Zweige dieses Chats arbeiten, gefragt oder am Entstehen sind. */
  function busy(root: AbsolutePath, session: SessionId): number {
    const ids = new Set([...flows].flatMap(([id, flow]) => (flow.session === session && !flow.settled ? [id] : [])))
    for (const { branch, conversation } of entriesIn(root)) {
      if (!branch?.agent || branch.from[0]?.sessionId !== session) continue
      const { sessionId } = conversation.snapshot
      if (found(root, sessionId)?.running()) ids.add(conversation.history[0]?.commandId ?? sessionId)
    }
    return ids.size
  }

  async function start(request: string, order: BranchOrder, { providerId, config }: Active): Promise<BranchOutcome> {
    const { environment: root, session, task, name } = order
    const providers = remoteProviders(sessions, () => providerId)
    const offered = await providers.find(root, providerId)
    // Nie „Alles erlauben“: Das gilt nur für den Chat, in dem der Nutzer es wählte (Entscheidung 77).
    const profile = offered?.profiles.find((one) => one === 'ask-first' || one === 'approval')
    if (!profile) return { reason: 'unavailable' }
    const origin = { environment: { path: root }, session: { kind: 'native' as const, id: session } }
    const branched = remoteBranches(sessions, sources.promptText, () => origin)
    // Je Versuch ein eigener: So bleibt kein gescheiterter Start als Ergebnis stehen. Doppelte verhindert `flows`.
    const started = await sessionStarter({
      sessions,
      providers,
      worktrees: sources.start.worktrees,
      platform: sources.pathPlatform,
      ownerOf: sources.ownerOf,
      gate,
      allowed: folderRule(sources),
      promptText: sources.promptText,
      log: sources.log
    }).begin(
      {
        ...{ request, root, provider: providerId, model: config.model, effort: config.effort, profile },
        place: { kind: 'new-worktree' },
        tree: true,
        agent: true,
        prompt: async () => branched([{ session }], root, task)
      },
      () => true
    )
    if ('reason' in started) {
      const place = started.reason === 'worktree' || started.reason === 'setup'
      return { reason: place ? 'no-worktree' : 'unavailable' }
    }
    if (name !== undefined) sessions.overview.rename(root, started.value, chatName(name))
    return { value: named(started.value, name) }
  }
  const named = (chat: SessionId, name?: string) => ({ chat, ...(name !== undefined && { name: chatName(name) }) })

  async function run(request: string, order: BranchOrder, item: NativeItem, active: Active): Promise<BranchOutcome> {
    const { name, task } = order
    const answer = await item.ask('branch', name === undefined ? task : `${chatName(name)}\n\n${task}`)
    if (answer === 'approved') return start(request, order, active)
    if (answer === 'declined') {
      declined.set(request, active.runId)
      return { reason: 'declined' }
    }
    // Der Auftrag endete ohne Antwort: Danach fragt derselbe Aufruf neu.
    flows.delete(request)
    return { reason: 'pending' }
  }

  function begin(request: string, order: BranchOrder): Flow | { reason: BranchRefusal } {
    const { environment: root, session } = order
    const item = found(root, session)
    if (!item) return { reason: 'no-own-chat' }
    if (item.entry.branch?.agent) return { reason: 'is-branch' }
    const { snapshot } = item
    if (snapshot.phase !== 'active') return { reason: 'unavailable' }
    if (snapshot.config.profile === 'read-only') return { reason: 'read-only' }
    if (declined.get(request) === snapshot.runId) return { reason: 'declined' }
    if (busy(root, session) >= MAX_RUNNING_BRANCHES) return { reason: 'too-many-branches' }
    const flow: Flow = { session, settled: false, outcome: Promise.resolve({ reason: 'pending' }) }
    flows.set(request, flow)
    flow.outcome = run(request, order, item, snapshot)
      .catch((error: unknown): BranchOutcome => {
        sources.log.error('remote-control.agent-branch', error)
        return { reason: 'unavailable' }
      })
      .finally(() => (flow.settled = true))
    return flow
  }

  return async (order) => {
    const request = requestOf(order)
    let flow = flows.get(request)
    if (!flow) {
      const before = entriesIn(order.environment).find(({ conversation }) =>
        conversation.history.some(({ commandId }) => commandId === request)
      )
      if (before) return { value: named(before.conversation.snapshot.sessionId, before.title) }
      const begun = begin(request, order)
      if ('reason' in begun) return begun
      flow = begun
    }
    const outcome = await Promise.race([flow.outcome, sources.clock.wait(BRANCH_WAIT_MS)])
    if (!outcome) return { reason: 'pending' }
    if (flows.get(request) === flow) flows.delete(request)
    return outcome
  }
}
