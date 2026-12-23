/**
 * Wer in einer Sandbox und ihren Worktrees arbeitet (ADR 0045). Eigenes beendet das Löschen, Fremdes hält es auf. Im
 * Zweifel ist etwas fremd: eine Liste, die sich nicht lesen lässt, eine Session ohne Ordner, eine, deren Start durch
 * diesen Lauf der App nicht belegt ist. Was hier nicht auffällt, steht in docs/sandbox-loeschen.md.
 */
import { isAbsolute } from 'node:path'
import * as v from 'valibot'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { ListedAgent } from '../../shared/claude/claude-cli'
import { cwdMatches, type PathPlatform } from '../../shared/path-containment'
import { untilAborted } from './until-aborted'

/** Ob ein Ordner in der Sandbox oder einem ihrer Worktrees liegt. */
export type Inside = (folder: string) => boolean

type SeenAgent = Pick<ListedAgent, 'sessionId' | 'attachId' | 'cwd' | 'kind' | 'pid' | 'state'>

/** Der Ordner, den ein Programm für seine Session nennt. */
export const folderSchema = v.pipe(v.string(), v.check(isAbsolute), v.brand('AbsolutePath'))

/** `foreign` schlägt `own`; `free`: Dort läuft nichts, was Minimap sieht. */
export type SandboxUse = 'foreign' | 'own' | 'free'

/** Eigenes, das in einer Sandbox läuft, gezählt. Ein offenes Fenster oder ein freier Chat zählt nicht. */
export interface RunningThere {
  sessions: number
  /** Shells, in denen ein Programm läuft. */
  terminals: number
}

export interface WorkerParts {
  platform: PathPlatform
  /** Der Ordner ohne Verweise; `undefined`, wenn es ihn nicht gibt. */
  resolve(folder: AbsolutePath): Promise<AbsolutePath | undefined>
  /** Die laufenden Sessions, je Anbieter eine Abfrage; `undefined` oder eine Ausnahme: nicht lesbar. */
  listings(): readonly (() => Promise<readonly SeenAgent[] | undefined>)[]
  /** Ob eine andere Instanz oder ein Prozess aus einem früheren Lauf dort schreibt. */
  heldElsewhere(folder: AbsolutePath): Promise<boolean>
  own: {
    /** Ob dieser Lauf der App genau diese Session gestartet hat. */
    started(agent: SeenAgent): boolean
    /** Ob dort ein Fenster, ein Start, eine Shell, ein direktes Terminal oder eine native Session offen ist. */
    open(inside: Inside): boolean
    /** Was dort neben den Sessions in `listed` läuft. */
    running(inside: Inside, listed: ReadonlySet<SessionId>): Promise<RunningThere>
    /** Schließt freie Chats darin. Nichts, was arbeitet, hört auf. */
    closeIdle(inside: Inside): Promise<void>
    /** Beendet Shells, direkte Terminals und native Sessions darin. `false`: Etwas davon läuft noch. */
    end(inside: Inside): Promise<boolean>
    /** Beendet eine eigene Session im Hintergrund. */
    stop(sessionId: SessionId): Promise<boolean>
  }
}

export function createSandboxWorkers({ platform, resolve, listings, heldElsewhere, own }: WorkerParts) {
  /** Die Ordner, wie sie dastehen und ohne Verweise: Der Ordner der Worktrees kann selbst einer sein. */
  async function reachOf(folders: readonly AbsolutePath[]): Promise<{ existing: AbsolutePath[]; inside: Inside }> {
    const existing = (await Promise.all(folders.map(resolve))).filter((folder) => folder !== undefined)
    const all = [...folders, ...existing]
    return { existing, inside: (folder) => all.some((one) => cwdMatches(one, folder, platform)) }
  }

  /** Eine Session kann ihren Ordner anders schreiben, etwa über einen Verweis; darum zählt auch der aufgelöste Pfad. */
  async function worksIn(agent: SeenAgent, inside: Inside): Promise<boolean> {
    const cwd = v.safeParse(folderSchema, agent.cwd)
    // Ohne vollen Pfad bleibt offen, wo sie arbeitet.
    if (!cwd.success) return true
    if (inside(cwd.output)) return true
    const real = await resolve(cwd.output)
    return real !== undefined && inside(real)
  }

  /** Beendete Einträge ohne Prozess schreiben nicht mehr. */
  const over = ({ pid, state }: SeenAgent) => typeof pid !== 'number' && (state === 'stopped' || state === 'failed')

  /** Die Sessions darin; `undefined`, wenn eine Liste sich nicht lesen ließ. */
  async function agentsIn(inside: Inside): Promise<SeenAgent[] | undefined> {
    const lists = await Promise.all(listings().map((list) => list()))
    const found: SeenAgent[] = []
    for (const agents of lists) {
      if (!agents) return undefined
      for (const agent of agents) if (!over(agent) && (await worksIn(agent, inside))) found.push(agent)
    }
    return found
  }

  /** Die eigenen Sessions darin; `foreign`, sobald dort etwas anderes arbeitet oder es offen bleibt. */
  async function ownAgents(
    folders: readonly AbsolutePath[]
  ): Promise<{ agents: SeenAgent[]; inside: Inside } | 'foreign'> {
    const { existing, inside } = await reachOf(folders)
    const agents = await agentsIn(inside)
    if (!agents || !agents.every((agent) => own.started(agent))) return 'foreign'
    if ((await Promise.all(existing.map(heldElsewhere))).includes(true)) return 'foreign'
    return { agents, inside }
  }

  async function seen(folders: readonly AbsolutePath[]): Promise<SandboxUse> {
    const found = await ownAgents(folders)
    if (found === 'foreign') return found
    return found.agents.length > 0 || own.open(found.inside) ? 'own' : 'free'
  }

  async function counted(folders: readonly AbsolutePath[]): Promise<RunningThere | 'foreign'> {
    const found = await ownAgents(folders)
    if (found === 'foreign') return found
    const listed = new Set(found.agents.map(({ sessionId }) => sessionId))
    const { sessions, terminals } = await own.running(found.inside, listed)
    return { sessions: listed.size + sessions, terminals }
  }

  async function ended(folders: readonly AbsolutePath[]): Promise<boolean> {
    const { inside } = await reachOf(folders)
    const agents = await agentsIn(inside)
    // Zwischen Nachsehen und Beenden kann Fremdes dazugekommen sein: Dann endet nichts.
    if (!agents || !agents.every((agent) => own.started(agent))) return false
    // Direkte Terminals enden mit `end`; `stop` gilt nur für Sessions im Hintergrund.
    const background = agents.filter(({ kind }) => kind === 'background')
    const stopped = await Promise.all([own.end(inside), ...background.map(({ sessionId }) => own.stop(sessionId))])
    return stopped.every(Boolean)
  }

  return {
    /** Ohne Wirkung. Reicht die Zeit nicht, gilt die Sandbox als fremd benutzt. */
    look: (folders: readonly AbsolutePath[], signal: AbortSignal): Promise<SandboxUse> =>
      untilAborted(seen(folders), signal, 'foreign'),
    /** Wie `look`, aber gezählt. Reicht die Zeit nicht, `unknown`. */
    count: (folders: readonly AbsolutePath[], signal: AbortSignal): Promise<RunningThere | 'foreign' | 'unknown'> =>
      untilAborted<RunningThere | 'foreign' | 'unknown'>(counted(folders), signal, 'unknown'),
    /** Schließt freie Chats darin, damit sie ein Löschen ohne Rückfrage nicht aufhalten. */
    closeIdle: async (folders: readonly AbsolutePath[]): Promise<void> =>
      own.closeIdle((await reachOf(folders)).inside),
    /** Beendet nur Eigenes. `false`: Etwas läuft noch, oder die Zeit reichte nicht. */
    end: (folders: readonly AbsolutePath[], signal: AbortSignal): Promise<boolean> =>
      untilAborted(ended(folders), signal, false)
  }
}

export type SandboxWorkers = ReturnType<typeof createSandboxWorkers>
