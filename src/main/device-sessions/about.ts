/**
 * Die Angaben zu einem Chat für das Blatt hinter dem Kontextknopf (remote-control/221). Sofort kommt, was der Rechner
 * schon weiß; `read` liest das Kontingent vorher über den Zwischenspeicher der App nach. Scheitert das, bleibt der
 * letzte Stand mit seinem Alter.
 */
import { isClaudeInstance } from '../../shared/accounts/instance'
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import type { AbsolutePath } from '../../shared/brands'
import { worktreeName } from '../../shared/git/worktrees'
import type { RemoteAbout, RemoteUsage } from '../../shared/remote/about'
import type { RemotePageRow } from '../../shared/remote/page-row'
import { chatCost } from '../../shared/sessions/native-cost'
import { incomingTokens } from '../../shared/sessions/native-meter'
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { RemoteAbouts } from '../ports/remote-control'
import type { NativeSessions } from '../sessions'
import { agentLinks, type AgentChats } from './agent-links'
import { activityOf } from './chat-activity'
import type { ChatLinks } from './chat-links'
import type { ChatReferences } from './chat-references'
import type { chatWork } from './chat-work'
import type { NativeItem, RemoteSources } from './sources'
import type { RemoteTarget } from './visible-sessions'

interface AboutParts {
  sources: Pick<RemoteSources, 'quota' | 'branchOf'>
  targetOf: (id: string) => RemoteTarget | undefined
  /** Der native Chat dahinter, auch wenn sein Projekt zu ist. */
  chatAt: (target: RemoteTarget) => NativeItem | undefined
  links: Pick<ChatLinks, 'of' | 'ofEach' | 'look'>
  /** Liest ein Ticket, das der Chat nennt (275). */
  named: ChatReferences['ticket']
  /** Wessen Chats zu einem Agenten gehören, für ihre Ziele (536). */
  agents: AgentChats
  /** Was der Agent dieses Chats angelegt hat. */
  pagesOf: (target: RemoteTarget) => Promise<RemotePageRow[]>
  sessions: Pick<NativeSessions, 'relations'>
  workOf: ReturnType<typeof chatWork>
  /** Die Kennungen fürs Handy zu diesen Sessions des Projekts. */
  chatsOf: (root: AbsolutePath, sessions: readonly string[]) => string[]
  current: () => boolean
  now: () => number
}
type Turn = NativeItem['entry']['conversation']['history'][number]
type Usage = Extract<NativeEvent, { kind: 'usage' }>

/** Vom gemeldeten Beginn bis zur letzten Meldung; ein laufender zählt bis jetzt. */
function spanOf(turn: Turn, running: boolean, now: number): number | undefined {
  const { observed } = turn
  const from = observed?.[turn.events.find(({ kind }) => kind === 'started')?.sequence ?? -1]
  const last = observed?.[turn.events.at(-1)?.sequence ?? -1]
  const to = running ? now : last
  return from === undefined || to === undefined ? undefined : Math.max(0, to - from)
}

/** Ohne eine einzige Angabe ist die Summe unbekannt, nicht 0. */
function sum(values: readonly (number | undefined)[]): number | undefined {
  const known = values.filter((value) => value !== undefined)
  return known.length ? known.reduce((all, value) => all + value, 0) : undefined
}

/** Token meldet der Anbieter je Auftrag, die letzte Meldung gilt; wie er Kosten zählt, weiß `native-cost.ts`. */
function usageOf({ snapshot, entry }: NativeItem, now: number): RemoteUsage {
  const { history } = entry.conversation
  const reports = history.flatMap(
    ({ events }) => events.findLast((event): event is Usage => event.kind === 'usage') ?? []
  )
  const inputTokens = sum(reports.map(incomingTokens))
  const cachedTokens = sum(reports.map(({ meter }) => meter?.cached?.read))
  // Claude meldet den Zwischenspeicher immer getrennt; ohne ihn stammt der Auftrag aus der Zeit, als Minimap ihn wegließ.
  const partial = isClaudeInstance(snapshot.providerId) && reports.some(({ meter }) => !meter?.cached)
  const outputTokens = sum(reports.map((report) => report.outputTokens))
  const costUSD = chatCost(snapshot.providerId, history)
  const ms = sum(history.map((turn) => spanOf(turn, snapshot.phase === 'active' && turn === history.at(-1), now)))
  return {
    runs: history.length,
    ...(inputTokens !== undefined && { inputTokens }),
    ...(cachedTokens !== undefined && { cachedTokens }),
    ...(partial && { partial }),
    ...(outputTokens !== undefined && { outputTokens }),
    ...(costUSD !== undefined && { costUSD }),
    ...(ms !== undefined && { ms })
  }
}

/** Womit der laufende oder der letzte Auftrag begann. */
function configOf({ snapshot }: NativeItem): Pick<RemoteAbout, 'model' | 'effort' | 'profile' | 'asksFirst'> {
  const config = snapshot.phase === 'active' ? snapshot.config : snapshot.lastRun?.config
  if (!config) return {}
  const { model, effort, profile, shell } = config
  const asksFirst = profile === 'approval' && shell === true
  return { model, profile, ...(effort && { effort }), ...(asksFirst && { asksFirst }) }
}

function folderOf({ session, environment }: RemoteTarget): Pick<RemoteAbout, 'folder' | 'worktree'> {
  const { worktree, cwd, kind } = session
  if (worktree === undefined && cwd === environment.path) return { folder: 'main' }
  const place = worktree ?? (kind === 'native' ? cwd : undefined)
  return place === undefined ? {} : { folder: 'worktree', worktree: worktreeName(place) }
}

/** Projekt, Branch und Ordner, und womit der Chat zu tun hat; was fehlt, bleibt weg. */
function surroundings(
  target: RemoteTarget,
  { branch, work, links, pages }: Pick<RemoteAbout, 'branch' | 'work' | 'links'> & { pages: RemotePageRow[] }
) {
  return {
    project: target.environment.name,
    ...(!target.open && { closed: true as const }),
    ...(branch && { branch }),
    ...folderOf(target),
    ...(work && { work }),
    ...(links && { links }),
    ...(pages.length && { pages })
  }
}

export function remoteAbouts({
  sources,
  targetOf,
  chatAt,
  links,
  named,
  agents,
  pagesOf,
  sessions,
  workOf,
  chatsOf,
  current,
  now
}: AboutParts): RemoteAbouts {
  /** Das Konto des Chats. Ein nativer von Codex hat eine eigene Anmeldung neben der CLI. */
  function accountOf(target: RemoteTarget) {
    const { session } = target
    const instance = session.account ?? chatAt(target)?.snapshot.providerId ?? session.providerId ?? DEFAULT_PROVIDER_ID
    return { instance, native: session.kind === 'native' }
  }
  async function known(id: string): Promise<RemoteAbout | undefined> {
    const target = targetOf(id)
    if (!target || !current()) return undefined
    const item = chatAt(target)
    const branched = Promise.resolve(sources.branchOf?.(target.session.cwd))
    const [branch, linked, work, pages] = await Promise.all([
      branched,
      item && target.open ? links.of(item) : undefined,
      branched.then((name) => workOf(target, name)).catch(() => undefined),
      item && target.open ? pagesOf(target) : []
    ])
    const { windows, limit } = sources.quota?.known(accountOf(target)) ?? { windows: [] }
    if (!current() || !targetOf(id)) return undefined
    return {
      quota: windows,
      ...(limit && { limit }),
      ...(item && { usage: usageOf(item, now()), activity: activityOf(item, sessions), ...configOf(item) }),
      ...surroundings(target, { branch, work, links: linked, pages })
    }
  }
  return {
    ofAgent: agentLinks(agents, { chatAt, links }),
    readAtOnce: known,
    async read(id) {
      const target = targetOf(id)
      if (target && current()) await sources.quota?.renew(accountOf(target))
      return known(id)
    },
    async linked(id, link) {
      const target = targetOf(id)
      const item = target?.open && current() ? chatAt(target) : undefined
      const found = target && item && ((await links.look(item, link)) ?? (await named(item, target.environment, link)))
      // Das Projekt kann inzwischen zugegangen sein.
      if (!target || !found || !current() || !targetOf(id)?.open) return undefined
      return { ...found.read, sessions: [...new Set([id, ...chatsOf(target.environment.path, found.sessions)])] }
    }
  }
}
