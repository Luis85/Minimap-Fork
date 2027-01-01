/**
 * Verweise auf Tickets und Pull Requests im Verlauf eines Chats (remote-control/275): welche antippbar sind, und der Text
 * eines Tickets, das der Chat nennt. Ein anderes öffnet dieser Weg nicht.
 */
import { linkParts, linksOfTexts, type ReportLink } from '../../shared/interactions/report-links'
import type { RemoteHistory } from '../../shared/remote'
import type { RemoteLinked } from '../../shared/remote/about'
import { chatHistory } from '../../shared/remote/chat-history'
import type { HistoryEntry } from '../../shared/session'
import type { SessionId } from '../../shared/brands'
import type { LinkRef } from '../../shared/sessions/chat-links'
import { inheritedTalks, type NativeSessions } from '../sessions'
import type { ChatLinks } from './chat-links'
import type { Disposable } from '../ports/disposable'
import { readDocument } from './documents'
import { namesPull, NO_PULLS, type KnownPulls, type ProjectReferences } from './references'
import type { NativeItem, RemoteSources } from './sources'
import type { RemoteTarget } from './visible-sessions'

type Project = RemoteTarget['environment']
interface ChatReferenceParts {
  references: ProjectReferences
  links: Pick<ChatLinks, 'of'>
  sessions: Pick<NativeSessions, 'find'>
  sources: Pick<RemoteSources, 'files' | 'links' | 'promptText'>
}

const textsOf = (entries: readonly HistoryEntry[]): string[] =>
  entries.flatMap((entry) => (entry.kind === 'message' ? [entry.text] : []))
/** Ohne das Alter: Nur älter geworden heißt nicht geändert. */
const contentOf = (pulls: KnownPulls): string =>
  JSON.stringify(pulls, (key, value: unknown) => (key === 'quietMs' ? undefined : value))
const isLoose = (link: ReportLink): boolean => !('pull' in link) && link.area === undefined

/** Alles, was in diesem Chat gesagt wurde, auch im geerbten Teil. */
function saidIn(
  { entry }: NativeItem,
  sessions: ChatReferenceParts['sessions'],
  text: RemoteSources['promptText']
): string[] {
  const inherited = inheritedTalks((id) => {
    const found = sessions.find(entry.environment, id)
    return 'value' in found ? found.value.entry : undefined
  }, entry)
  const history = [...inherited.flatMap(({ turns }) => turns), ...entry.conversation.history]
  return textsOf(chatHistory({ entry: { cwd: entry.cwd, conversation: { history } } }, text))
}

export function chatReferences({ references, links, sessions, sources }: ChatReferenceParts) {
  /** Der Bereich, an dem der Chat arbeitet, wenn es genau einer ist: sein Feature oder das seines Tickets. */
  async function areaOf(item: NativeItem): Promise<{ area: string | undefined } | undefined> {
    const linked = await links.of(item)
    if (!linked) return undefined
    const areas = new Set(
      linked.flatMap(({ kind, id, state }) =>
        state !== 'gone' && (kind === 'feature' || kind === 'ticket') ? (id.split('/')[0] ?? []) : []
      )
    )
    return { area: areas.size === 1 ? [...areas][0] : undefined }
  }

  /** Je Chat der Bereich der letzten Antwort; die Verknüpfungen lesen das Board aller Worktrees. */
  const areas = new Map<SessionId, string | undefined>()
  const asking = new Set<SessionId>()
  const listeners = new Set<() => void>()
  /**
   * Der Bereich, soweit bekannt, ohne zu warten: Ein Chat öffnet, auch wenn das Board gerade lange liest
   * (remote-control/373). Ergibt die Antwort einen anderen, erfahren es die Zuhörer und lesen den Verlauf noch einmal.
   */
  function areaNow(item: NativeItem): string | undefined {
    const { sessionId } = item.snapshot
    if (!asking.has(sessionId)) {
      asking.add(sessionId)
      void areaOf(item)
        .then((found) => {
          if (!found || areas.get(sessionId) === found.area) return
          areas.set(sessionId, found.area)
          for (const listener of listeners) listener()
        })
        .finally(() => asking.delete(sessionId))
    }
    return areas.get(sessionId)
  }
  /** Je Projekt die Pull Requests der letzten Antwort. */
  const pulls = new Map<string, KnownPulls>()
  const reading = new Set<string>()
  /**
   * Die Pull Requests, soweit bekannt, ohne zu warten: Ein Chat, der einen nennt, öffnet auch, während ihre Liste
   * Worktrees und Branches durchsieht. Was sich ergibt, erfahren die Zuhörer wie beim Bereich.
   */
  function pullsNow(project: Project): KnownPulls {
    const { path } = project
    if (!reading.has(path)) {
      reading.add(path)
      void references
        .pullsOf(project)
        .then(
          (found) => {
            const before = pulls.get(path) ?? NO_PULLS
            pulls.set(path, found)
            if (contentOf(before) !== contentOf(found)) for (const listener of listeners) listener()
          },
          // Das nächste Öffnen fragt wieder; bis dahin gilt, was bekannt ist.
          () => undefined
        )
        .finally(() => reading.delete(path))
    }
    return pulls.get(path) ?? NO_PULLS
  }
  const foldersOf = ({ entry }: NativeItem, { path }: Project) => new Set([entry.cwd, path])

  return {
    /** Der Bereich eines Chats oder die Pull Requests wurden bekannt oder andere: Danach sind andere Verweise antippbar. */
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => listeners.delete(listener) }
    },
    async linked(history: RemoteHistory, item: NativeItem, project: Project): Promise<RemoteHistory> {
      const named = linksOfTexts(textsOf(history.entries))
      if (!named.size) return history
      const area = [...named.values()].some(isLoose) ? areaNow(item) : undefined
      const known = namesPull(named) ? pullsNow(project) : NO_PULLS
      const found = await references.linksOf(named, project, foldersOf(item, project), { area, known })
      return Object.keys(found).length ? { ...history, links: found } : history
    },
    /** Ein Ticket, das der Chat nennt, und die Sessions, die daran hängen. */
    async ticket(
      item: NativeItem,
      project: Project,
      { kind, id }: LinkRef
    ): Promise<{ read: RemoteLinked; sessions: readonly string[] } | undefined> {
      const [asked] = linkParts(id)
      const wanted = kind === 'ticket' && asked?.text === id ? asked.link : undefined
      if (!wanted || 'pull' in wanted || wanted.area === undefined) return undefined
      const { area, number } = wanted
      const same = [...linksOfTexts(saidIn(item, sessions, sources.promptText)).values()].filter(
        (link) => !('pull' in link) && Number(link.number) === Number(number)
      )
      const isNamed =
        same.some((link) => !('pull' in link) && link.area === area) ||
        (same.some(isLoose) && (await areaOf(item))?.area === area)
      const file = isNamed && (await references.ticketAt(foldersOf(item, project), { area, number }))
      const read = file && (await readDocument(sources.files, file, id))
      if (!read) return undefined
      return { read, sessions: await sources.links.places.ticketSessions(project.path, file.id).catch(() => []) }
    }
  }
}
export type ChatReferences = ReturnType<typeof chatReferences>
